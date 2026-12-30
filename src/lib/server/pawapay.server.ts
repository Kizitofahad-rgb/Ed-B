/**
 * Server-side PawaPay API v2 client for Ed-Bridge MVP.
 *
 * Security invariants:
 * - Lives in a `*.server.ts` module so secrets never enter the client bundle.
 * - Reads `PawaPay_API` first (matching app secrets), with fallback to `PAWAPAY_API_TOKEN`.
 * - Strictly allowlists PawaPay Sandbox and Production base URLs to prevent SSRF.
 * - Never logs the Bearer token or raw customer PII.
 * - Validated inputs + idempotent UUIDv4 `depositId`s + bounded status polling for callback-free MVP.
 */

const SANDBOX_BASE_URL = "https://api.sandbox.pawapay.io";
const PRODUCTION_BASE_URL = "https://api.pawapay.io";

const ALLOWED_BASE_URLS = new Set<string>([SANDBOX_BASE_URL, PRODUCTION_BASE_URL]);

const UUID_V4_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const MTN_UG_PREFIXES = new Set(["77", "78", "76", "39"]);
const AIRTEL_UG_PREFIXES = new Set(["75", "70", "74", "20"]);

export type PawaPayEnvironment = "sandbox" | "production";
export type PawaPayUgProvider = "MTN_MOMO_UGA" | "AIRTEL_OAPI_UGA";

export type PawaPayDepositStatus =
  | "ACCEPTED"
  | "SUBMITTED"
  | "PROCESSING"
  | "COMPLETED"
  | "FAILED"
  | "REJECTED"
  | "NOT_FOUND"
  | "UNKNOWN";

export interface PawaPayConfigSummary {
  configured: boolean;
  secretSource: "PawaPay_API" | "PAWAPAY_API_TOKEN" | null;
  baseUrl: string;
  environment: PawaPayEnvironment;
  callbacksEnabled: boolean;
}

export interface PawaPayDepositInput {
  depositId?: string;
  amountUGX: number;
  phoneNumber: string;
  provider?: PawaPayUgProvider;
  customerMessage?: string;
  clientReferenceId?: string;
  requestId?: string;
  payerLabel?: string;
}

export interface PawaPayApiResult<T> {
  ok: boolean;
  status: number;
  environment: PawaPayEnvironment;
  data?: T;
  errorCode?: string;
  errorMessage?: string;
}

function readRawToken(): { token: string | null; source: PawaPayConfigSummary["secretSource"] } {
  const primary = process.env.PawaPay_API?.trim();
  if (primary) {
    return { token: primary, source: "PawaPay_API" };
  }
  const fallback = process.env.PAWAPAY_API_TOKEN?.trim();
  if (fallback) {
    return { token: fallback, source: "PAWAPAY_API_TOKEN" };
  }
  return { token: null, source: null };
}

function resolveBaseUrl(): { baseUrl: string; environment: PawaPayEnvironment } {
  const configured = process.env.PAWAPAY_BASE_URL?.trim().replace(/\/+$/, "");
  if (configured && ALLOWED_BASE_URLS.has(configured)) {
    return {
      baseUrl: configured,
      environment: configured === PRODUCTION_BASE_URL ? "production" : "sandbox",
    };
  }
  return { baseUrl: SANDBOX_BASE_URL, environment: "sandbox" };
}

export function getPawaPayConfigSummary(): PawaPayConfigSummary {
  const { token, source } = readRawToken();
  const { baseUrl, environment } = resolveBaseUrl();
  return {
    configured: Boolean(token),
    secretSource: source,
    baseUrl,
    environment,
    callbacksEnabled: false,
  };
}

export function isValidUuidV4(value: string): boolean {
  return UUID_V4_REGEX.test(value.trim());
}

/**
 * Normalizes a Ugandan phone number into PawaPay v2 MSISDN format:
 * digits only with country code `256` and no leading `+` (e.g., `256771234567`).
 */
export function normalizeUgMsisdn(raw: string): string | null {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("256") && digits.length === 12) return digits;
  if (digits.startsWith("0") && digits.length === 10) return `256${digits.slice(1)}`;
  if (digits.length === 9 && (digits.startsWith("7") || digits.startsWith("3"))) {
    return `256${digits}`;
  }
  return null;
}

export function detectUgPawaPayProvider(msisdn: string): PawaPayUgProvider | null {
  if (!msisdn.startsWith("256") || msisdn.length !== 12) return null;
  const two = msisdn.slice(3, 5);
  if (MTN_UG_PREFIXES.has(two)) return "MTN_MOMO_UGA";
  if (AIRTEL_UG_PREFIXES.has(two)) return "AIRTEL_OAPI_UGA";
  return null;
}

function sanitizeCustomerMessage(msg?: string): string {
  // PawaPay recommends short ASCII alphanumeric messages (4-22 chars on most MMOs).
  const cleaned = (msg ?? "EdBridge Tuition")
    .replace(/[^a-zA-Z0-9 .#]/g, "")
    .trim()
    .slice(0, 22);
  return cleaned.length >= 4 ? cleaned : "EdBridge Support";
}

function sanitizeRef(raw?: string): string | undefined {
  if (!raw) return undefined;
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64);
  return cleaned || undefined;
}

export function buildPawaPayDepositPayload(input: PawaPayDepositInput): {
  depositId: string;
  provider: PawaPayUgProvider;
  msisdn: string;
  payload: Record<string, unknown>;
} {
  const msisdn = normalizeUgMsisdn(input.phoneNumber);
  if (!msisdn) {
    throw new Error("Enter a valid Ugandan mobile money number (e.g., 077..., 075..., or 256...).");
  }
  const provider = input.provider ?? detectUgPawaPayProvider(msisdn);
  if (!provider) {
    throw new Error("Could not detect MTN or Airtel Uganda provider from phone prefix.");
  }

  const depositId = input.depositId?.trim() || crypto.randomUUID();
  if (!isValidUuidV4(depositId)) {
    throw new Error("depositId must be a valid UUIDv4.");
  }

  const roundedAmount = Math.round(input.amountUGX);
  if (!Number.isFinite(roundedAmount) || roundedAmount < 500 || roundedAmount > 5_000_000) {
    throw new Error("Amount must be a whole number between UGX 500 and UGX 5,000,000.");
  }

  // PawaPay API v2 requires metadata as an array of single-property objects.
  const metadata: Record<string, string | boolean>[] = [{ source: "ed-bridge-mvp" }];
  if (input.requestId) {
    metadata.push({ requestId: sanitizeRef(input.requestId) ?? "appeal" });
  }
  if (input.payerLabel) {
    metadata.push({ payerLabel: input.payerLabel.slice(0, 60), isPII: true });
  }

  const payload: Record<string, unknown> = {
    depositId,
    amount: String(roundedAmount),
    currency: "UGX",
    payer: {
      type: "MMO",
      accountDetails: {
        phoneNumber: msisdn,
        provider,
      },
    },
    customerMessage: sanitizeCustomerMessage(input.customerMessage),
    metadata,
  };

  const clientRef = sanitizeRef(input.clientReferenceId);
  if (clientRef) {
    payload.clientReferenceId = clientRef;
  }

  return { depositId, provider, msisdn, payload };
}

async function pawaPayRequest<T>(
  path: string,
  init: { method: "GET" | "POST"; body?: Record<string, unknown>; timeoutMs?: number },
): Promise<PawaPayApiResult<T>> {
  const { token } = readRawToken();
  const { baseUrl, environment } = resolveBaseUrl();

  if (!token) {
    return {
      ok: false,
      status: 503,
      environment,
      errorCode: "MISSING_PAWAPAY_TOKEN",
      errorMessage:
        "PawaPay_API secret is not configured in the server environment (or mapped to PAWAPAY_API_TOKEN).",
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), init.timeoutMs ?? 12_000);

  try {
    const response = await fetch(`${baseUrl}${path}`, {
      method: init.method,
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
        ...(init.body ? { "Content-Type": "application/json" } : {}),
      },
      ...(init.body ? { body: JSON.stringify(init.body) } : {}),
      signal: controller.signal,
    });

    const text = await response.text();
    let parsed: unknown = undefined;
    if (text) {
      try {
        parsed = JSON.parse(text);
      } catch {
        parsed = { raw: text.slice(0, 300) };
      }
    }

    if (!response.ok) {
      const errObj =
        parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : undefined;
      return {
        ok: false,
        status: response.status,
        environment,
        errorCode:
          typeof errObj?.failureReason === "string"
            ? errObj.failureReason
            : `HTTP_${response.status}`,
        errorMessage:
          typeof errObj?.message === "string"
            ? errObj.message
            : `PawaPay responded with HTTP ${response.status}.`,
        data: parsed as T,
      };
    }

    return {
      ok: true,
      status: response.status,
      environment,
      data: parsed as T,
    };
  } catch (err) {
    const isAbort = err instanceof Error && err.name === "AbortError";
    return {
      ok: false,
      status: isAbort ? 504 : 502,
      environment,
      errorCode: isAbort ? "PAWAPAY_TIMEOUT" : "PAWAPAY_NETWORK_ERROR",
      errorMessage: isAbort
        ? "Timed out waiting for PawaPay API response."
        : "Could not reach PawaPay API.",
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchPawaPayActiveConf(options?: {
  country?: string;
  operationType?: "DEPOSIT" | "PAYOUT" | "REFUND";
}): Promise<PawaPayApiResult<Record<string, unknown>>> {
  const params = new URLSearchParams();
  if (options?.country) {
    const c = options.country
      .replace(/[^A-Z]/gi, "")
      .toUpperCase()
      .slice(0, 3);
    if (c) params.set("country", c);
  }
  if (options?.operationType) {
    params.set("operationType", options.operationType);
  }
  const qs = params.toString();
  return pawaPayRequest<Record<string, unknown>>(`/v2/active-conf${qs ? `?${qs}` : ""}`, {
    method: "GET",
  });
}

export async function initiatePawaPayDeposit(input: PawaPayDepositInput): Promise<
  PawaPayApiResult<{
    depositId: string;
    status: PawaPayDepositStatus;
    provider: PawaPayUgProvider;
    raw: Record<string, unknown>;
  }>
> {
  const { depositId, provider, payload } = buildPawaPayDepositPayload(input);
  const result = await pawaPayRequest<Record<string, unknown>>("/v2/deposits", {
    method: "POST",
    body: payload,
  });

  if (!result.ok) {
    return {
      ...result,
      data: undefined,
    };
  }

  const raw = result.data ?? {};
  const status = (
    typeof raw.status === "string" ? raw.status.toUpperCase() : "ACCEPTED"
  ) as PawaPayDepositStatus;

  return {
    ok: true,
    status: result.status,
    environment: result.environment,
    data: {
      depositId: typeof raw.depositId === "string" ? raw.depositId : depositId,
      status,
      provider,
      raw,
    },
  };
}

export async function getPawaPayDepositStatus(depositId: string): Promise<
  PawaPayApiResult<{
    depositId: string;
    status: PawaPayDepositStatus;
    amount?: string;
    currency?: string;
    provider?: string;
    providerTransactionId?: string;
    failureReason?: unknown;
    raw: Record<string, unknown>;
  }>
> {
  const cleanId = depositId.trim();
  if (!isValidUuidV4(cleanId)) {
    const { environment } = resolveBaseUrl();
    return {
      ok: false,
      status: 400,
      environment,
      errorCode: "INVALID_DEPOSIT_ID",
      errorMessage: "depositId must be a valid UUIDv4.",
    };
  }

  const result = await pawaPayRequest<Record<string, unknown>>(`/v2/deposits/${cleanId}`, {
    method: "GET",
  });

  if (!result.ok) {
    return {
      ...result,
      data: undefined,
    };
  }

  // v2 returns either a deposit object or `{ status: "FOUND", data: { ... } }` depending on endpoint revision.
  const body = result.data ?? {};
  const nested =
    body.data && typeof body.data === "object" ? (body.data as Record<string, unknown>) : body;
  const payerDetails =
    nested.payer &&
    typeof nested.payer === "object" &&
    (nested.payer as Record<string, unknown>).accountDetails &&
    typeof (nested.payer as Record<string, unknown>).accountDetails === "object"
      ? ((nested.payer as Record<string, unknown>).accountDetails as Record<string, unknown>)
      : undefined;

  const statusRaw =
    typeof nested.status === "string"
      ? nested.status.toUpperCase()
      : body.status === "NOT_FOUND"
        ? "NOT_FOUND"
        : "UNKNOWN";

  return {
    ok: true,
    status: result.status,
    environment: result.environment,
    data: {
      depositId: typeof nested.depositId === "string" ? nested.depositId : cleanId,
      status: statusRaw as PawaPayDepositStatus,
      amount: typeof nested.amount === "string" ? nested.amount : undefined,
      currency: typeof nested.currency === "string" ? nested.currency : undefined,
      provider: typeof payerDetails?.provider === "string" ? payerDetails.provider : undefined,
      providerTransactionId:
        typeof nested.providerTransactionId === "string" ? nested.providerTransactionId : undefined,
      failureReason: nested.failureReason,
      raw: body,
    },
  };
}

export async function pollPawaPayDeposit(
  depositId: string,
  options?: { maxAttempts?: number; intervalMs?: number },
): Promise<
  PawaPayApiResult<{ depositId: string; status: PawaPayDepositStatus; attempts: number }>
> {
  const maxAttempts = Math.min(Math.max(options?.maxAttempts ?? 6, 1), 15);
  const intervalMs = Math.min(Math.max(options?.intervalMs ?? 2_000, 500), 10_000);
  const terminal = new Set<PawaPayDepositStatus>(["COMPLETED", "FAILED", "REJECTED"]);

  let lastStatus: PawaPayDepositStatus = "UNKNOWN";
  let lastResult: PawaPayApiResult<unknown> | null = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const res = await getPawaPayDepositStatus(depositId);
    lastResult = res;
    if (!res.ok || !res.data) {
      return {
        ok: false,
        status: res.status,
        environment: res.environment,
        errorCode: res.errorCode,
        errorMessage: res.errorMessage,
      };
    }
    lastStatus = res.data.status;
    if (terminal.has(lastStatus)) {
      return {
        ok: true,
        status: 200,
        environment: res.environment,
        data: { depositId, status: lastStatus, attempts: attempt },
      };
    }
    if (attempt < maxAttempts) {
      await new Promise((resolve) => setTimeout(resolve, intervalMs));
    }
  }

  return {
    ok: true,
    status: 200,
    environment: lastResult?.environment ?? resolveBaseUrl().environment,
    data: { depositId, status: lastStatus, attempts: maxAttempts },
  };
}

/**
 * Webhook verification seam for Phase 2 (when callbacks are enabled in PawaPay Dashboard).
 * Currently disabled while Sandbox callbacks are turned off.
 */
export function isPawaPayCallbackVerificationEnabled(): boolean {
  return false;
}
