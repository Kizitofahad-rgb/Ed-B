import type { GiftChannel, SupportRequest } from "./types";

export type MobileMoneyProviderKey =
  | "sandbox"
  | "pawapay"
  | "pesapal"
  | "yo-uganda"
  | "dpo"
  | "relworx"
  | "mtn-open-api"
  | "airtel-open-api";

export interface UgCarrierInfo {
  channel: "MTN MoMo" | "Airtel Money";
  prefix: string;
  label: string;
  shortLabel: string;
  ussdHint: string;
}

export interface StkPushRequest {
  requestId: string;
  studentRef: string;
  phoneNumber: string;
  channel: "MTN MoMo" | "Airtel Money";
  amountUGX: number;
  platformTipUGX: number;
  prn: string;
}

export interface StkPushResult {
  provider: MobileMoneyProviderKey;
  simulated: true;
  transactionId: string;
  otpReceipt: string;
  maskedPhone: string;
  prn: string;
  totalChargedUGX: number;
  timestamp: string;
  smsMessage: string;
}

/**
 * Provider-agnostic adapter contract so Ed-Bridge can swap from the local demo
 * sandbox to a Uganda-friendly production gateway (PawaPay, Pesapal Uganda,
 * Yo! Uganda, DPO Pay, Relworx, or direct MTN MoMo / Airtel Money Open API)
 * without changing any UI checkout code.
 */
export interface MobileMoneyPaymentAdapter {
  readonly provider: MobileMoneyProviderKey;
  readonly isSandbox: boolean;
  initiateStkPush: (payload: StkPushRequest) => Promise<StkPushResult>;
}

const MTN_PREFIXES = ["077", "078", "076", "039"];
const AIRTEL_PREFIXES = ["075", "070", "074", "020"];

export function normalizeUgPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("256") && digits.length === 12) {
    return `0${digits.slice(3)}`;
  }
  if (digits.length === 9 && (digits.startsWith("7") || digits.startsWith("3"))) {
    return `0${digits}`;
  }
  return digits.slice(0, 10);
}

export function isValidUgMobileNumber(raw: string): boolean {
  const normalized = normalizeUgPhone(raw);
  if (normalized.length !== 10 || !normalized.startsWith("0")) return false;
  const prefix = normalized.slice(0, 3);
  return MTN_PREFIXES.includes(prefix) || AIRTEL_PREFIXES.includes(prefix);
}

export function detectUgCarrier(raw: string): UgCarrierInfo | null {
  const normalized = normalizeUgPhone(raw);
  const prefix = normalized.slice(0, 3);
  if (MTN_PREFIXES.includes(prefix)) {
    return {
      channel: "MTN MoMo",
      prefix,
      label: "MTN Mobile Money (UGX)",
      shortLabel: "MTN MoMo",
      ussdHint: "*165#",
    };
  }
  if (AIRTEL_PREFIXES.includes(prefix)) {
    return {
      channel: "Airtel Money",
      prefix,
      label: "Airtel Money (UGX)",
      shortLabel: "Airtel Money",
      ussdHint: "*185#",
    };
  }
  return null;
}

export function maskUgPhone(raw: string): string {
  const normalized = normalizeUgPhone(raw);
  if (normalized.length < 7) return "07** *** ***";
  return `${normalized.slice(0, 4)} *** ${normalized.slice(-3)}`;
}

export function formatUgPhoneDisplay(raw: string): string {
  const normalized = normalizeUgPhone(raw);
  if (normalized.length <= 4) return normalized;
  if (normalized.length <= 7) return `${normalized.slice(0, 4)} ${normalized.slice(4)}`;
  return `${normalized.slice(0, 4)} ${normalized.slice(4, 7)} ${normalized.slice(7, 10)}`;
}

export function extractStudentCode(request: Pick<SupportRequest, "id" | "aliasLabel">): string {
  const match = request.aliasLabel.match(/#?EB-?(\d{2,6})/i);
  if (match?.[1]) return match[1];
  const digits = request.id.replace(/\D/g, "");
  return digits.slice(-3) || "402";
}

export function buildDemoPrn(request: Pick<SupportRequest, "id" | "aliasLabel">): string {
  const code = extractStudentCode(request);
  return `209${code.padStart(3, "4").slice(-3)}`;
}

export function buildUssdCode(
  requestOrCode: Pick<SupportRequest, "id" | "aliasLabel"> | string,
  amountUGX?: number,
): string {
  const code =
    typeof requestOrCode === "string"
      ? requestOrCode.replace(/\D/g, "") || "402"
      : extractStudentCode(requestOrCode);
  if (amountUGX && amountUGX >= 500) {
    return `*384*8821*${code}*${Math.round(amountUGX)}#`;
  }
  return `*384*8821*${code}#`;
}

export function generateOtpReceipt(): string {
  return String(Math.floor(100000 + Math.random() * 899999));
}

export function formatDemoSms(params: {
  amountUGX: number;
  platformTipUGX?: number;
  prn: string;
  otpReceipt: string;
  channel: GiftChannel;
}): string {
  const total = params.amountUGX + (params.platformTipUGX ?? 0);
  const tipPart =
    params.platformTipUGX && params.platformTipUGX > 0
      ? ` (incl. UGX ${params.platformTipUGX.toLocaleString("en-US")} verification tip)`
      : "";
  return `SMS (Demo): Recorded UGX ${total.toLocaleString("en-US")}${tipPart} via ${params.channel} toward Makerere PRN #${params.prn}. OTP Receipt: ${params.otpReceipt}. Demo payment: no real money moved.`;
}

export const simulatedMobileMoneyAdapter: MobileMoneyPaymentAdapter = {
  provider: "sandbox",
  isSandbox: true,
  async initiateStkPush(payload) {
    // Realistic brief pause representing gateway USSD handoff
    await new Promise((resolve) => setTimeout(resolve, 650));
    const otpReceipt = generateOtpReceipt();
    const maskedPhone = maskUgPhone(payload.phoneNumber);
    const totalChargedUGX = payload.amountUGX + payload.platformTipUGX;
    const timestamp = new Date().toISOString().slice(0, 16).replace("T", " ");
    const transactionId = `EB-DEMO-${otpReceipt.slice(0, 4)}-${payload.studentRef}`;
    return {
      provider: "sandbox",
      simulated: true,
      transactionId,
      otpReceipt,
      maskedPhone,
      prn: payload.prn,
      totalChargedUGX,
      timestamp,
      smsMessage: formatDemoSms({
        amountUGX: payload.amountUGX,
        platformTipUGX: payload.platformTipUGX,
        prn: payload.prn,
        otpReceipt,
        channel: payload.channel,
      }),
    };
  },
};

export const VERIFIED_SUPPORTER_THRESHOLD_UGX = 1000;
export const SUGGESTED_TIP_UGX = 500;
export const QUICK_AMOUNT_PRESETS = [1000, 5000, 10000] as const;

export const UG_GATEWAY_OPTIONS = [
  {
    name: "PawaPay (MVP Active Target)",
    fit: "Single API for MTN MoMo & Airtel Money in Uganda — Sandbox active via /api/pawapay/* server routes",
  },
  {
    name: "Relworx / Direct MTN / Direct Airtel (Deferred)",
    fit: "Optional future fallbacks; disabled for MVP to ship faster",
  },
] as const;

export interface PawaPayProxyResponse<T = unknown> {
  ok: boolean;
  environment?: "sandbox" | "production";
  simulated?: boolean;
  callbacksEnabled?: boolean;
  data?: T | null;
  errorCode?: string | null;
  errorMessage?: string | null;
  message?: string | null;
}

/**
 * Browser-safe helper to verify PawaPay Sandbox token via server-only proxy route.
 * Never accesses or exposes `PawaPay_API` in client code.
 */
export async function checkPawaPayActiveConf(
  country = "UGA",
  operationType: "DEPOSIT" | "PAYOUT" | "REFUND" = "DEPOSIT",
): Promise<PawaPayProxyResponse<Record<string, unknown>>> {
  const res = await fetch(
    `/api/pawapay/active-conf?country=${encodeURIComponent(country)}&operationType=${encodeURIComponent(operationType)}`,
    { headers: { Accept: "application/json" } },
  );
  return (await res.json()) as PawaPayProxyResponse<Record<string, unknown>>;
}

export async function startPawaPaySandboxDeposit(input: {
  depositId?: string;
  amountUGX: number;
  phoneNumber: string;
  requestId?: string;
  customerMessage?: string;
  clientReferenceId?: string;
}): Promise<
  PawaPayProxyResponse<{
    depositId: string;
    status: string;
    provider: "MTN_MOMO_UGA" | "AIRTEL_OAPI_UGA";
  }>
> {
  const res = await fetch("/api/pawapay/deposits", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(input),
  });
  return (await res.json()) as PawaPayProxyResponse<{
    depositId: string;
    status: string;
    provider: "MTN_MOMO_UGA" | "AIRTEL_OAPI_UGA";
  }>;
}

export async function fetchPawaPaySandboxDepositStatus(depositId: string): Promise<
  PawaPayProxyResponse<{
    depositId: string;
    status: string;
    amount?: string;
    currency?: string;
    provider?: string;
    providerTransactionId?: string;
  }>
> {
  const res = await fetch(`/api/pawapay/deposits/${encodeURIComponent(depositId)}`, {
    headers: { Accept: "application/json" },
  });
  return (await res.json()) as PawaPayProxyResponse<{
    depositId: string;
    status: string;
    amount?: string;
    currency?: string;
    provider?: string;
    providerTransactionId?: string;
  }>;
}
