import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  Lock,
  MessageSquareText,
  Phone,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  WifiOff,
} from "lucide-react";
import { ugx } from "@/lib/edbridge/data";
import {
  QUICK_AMOUNT_PRESETS,
  SUGGESTED_TIP_UGX,
  VERIFIED_SUPPORTER_THRESHOLD_UGX,
  buildDemoPrn,
  buildUssdCode,
  detectUgCarrier,
  extractStudentCode,
  fetchPawaPaySandboxDepositStatus,
  isValidUgMobileNumber,
  maskUgPhone,
  normalizeUgPhone,
  startPawaPaySandboxDeposit,
} from "@/lib/edbridge/payments";
import { useEdBridge } from "@/lib/edbridge/store";
import type { SupportRequest } from "@/lib/edbridge/types";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { VerifiedSupporterTick } from "./VerifiedSupporterTick";

type Step = "form" | "polling" | "receipt" | "failed" | "offline-saved";

const MIN_UGX = 500;
const MAX_UGX = 5_000_000;
const MAX_POLL_ATTEMPTS = 10;
const POLL_INTERVAL_MS = 2000;
const TERMINAL_SUCCESS = new Set(["COMPLETED"]);
const TERMINAL_FAILURE = new Set(["FAILED", "REJECTED"]);

interface SandboxReceiptState {
  depositId: string;
  provider: "MTN_MOMO_UGA" | "AIRTEL_OAPI_UGA";
  status: string;
  amountWholeUGX: number;
  contributionUGX: number;
  tipUGX: number;
  maskedPhone: string;
  prn: string;
  providerTransactionId?: string;
  otpReceipt: string;
  timestamp: string;
}

function generateIdempotentUuid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function extractFailureLabel(errMsg?: string | null, status?: string): string {
  if (errMsg?.trim()) return errMsg.trim();
  if (status === "REJECTED") return "PawaPay Sandbox rejected the deposit request.";
  if (status === "FAILED") return "The sandbox payment failed (e.g., cancelled or declined).";
  return "Could not complete the sandbox deposit request.";
}

export function MobileMoneyModal({
  request,
  open,
  onOpenChange,
  initialAmount = 5000,
  onViewLedger,
}: {
  request: SupportRequest | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialAmount?: number;
  onViewLedger?: (request: SupportRequest) => void;
}) {
  const {
    isOffline,
    verifiedSupporterTick,
    totalDonatedUGX,
    supportFinancially,
    queueOfflineDonation,
  } = useEdBridge();

  const [channel, setChannel] = useState<"MTN MoMo" | "Airtel Money">("Airtel Money");
  const [selectedPreset, setSelectedPreset] = useState<number | "custom">(5000);
  const [customAmount, setCustomAmount] = useState("2000");
  const [includeTip, setIncludeTip] = useState(true);
  const [phoneInput, setPhoneInput] = useState("0753 456 789");
  const [note, setNote] = useState("");
  const [keepPrivate, setKeepPrivate] = useState(false);
  const [step, setStep] = useState<Step>("form");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeDepositId, setActiveDepositId] = useState<string | null>(null);
  const [liveStatus, setLiveStatus] = useState<string>("PENDING");
  const [pollAttempt, setPollAttempt] = useState<number>(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<SandboxReceiptState | null>(null);
  const [copiedUssd, setCopiedUssd] = useState(false);
  const [earnedTickNow, setEarnedTickNow] = useState(false);

  const pollRunRef = useRef<number>(0);

  useEffect(() => {
    if (open) {
      pollRunRef.current += 1;
      setStep("form");
      setIsSubmitting(false);
      setActiveDepositId(null);
      setLiveStatus("PENDING");
      setPollAttempt(0);
      setErrorMessage(null);
      setReceipt(null);
      setCopiedUssd(false);
      setEarnedTickNow(false);
      const wholeInitial = Math.round(initialAmount);
      if (QUICK_AMOUNT_PRESETS.includes(wholeInitial as 1000 | 5000 | 10000)) {
        setSelectedPreset(wholeInitial);
      } else {
        setSelectedPreset("custom");
        setCustomAmount(String(Math.max(MIN_UGX, wholeInitial)));
      }
    } else {
      // Cancel any active polling loop when modal closes.
      pollRunRef.current += 1;
    }
  }, [open, initialAmount]);

  useEffect(() => {
    return () => {
      pollRunRef.current += 1;
    };
  }, []);

  const detectedCarrier = useMemo(() => detectUgCarrier(phoneInput), [phoneInput]);

  useEffect(() => {
    if (detectedCarrier && detectedCarrier.channel !== channel) {
      setChannel(detectedCarrier.channel);
    }
  }, [detectedCarrier, channel]);

  if (!request) return null;

  // Format strictly as whole UGX numbers (Airtel requires decimalsInAmount: "NONE").
  const amountUGX =
    selectedPreset === "custom"
      ? Math.max(0, Math.round(Number(customAmount.replace(/\D/g, "")) || 0))
      : Math.round(selectedPreset);
  const tipUGX = includeTip ? Math.round(SUGGESTED_TIP_UGX) : 0;
  const totalChargeUGX = Math.round(amountUGX + tipUGX);
  const prn = buildDemoPrn(request);
  const studentCode = extractStudentCode(request);
  const ussdString = buildUssdCode(studentCode, amountUGX >= MIN_UGX ? amountUGX : undefined);
  const phoneValid = isValidUgMobileNumber(phoneInput);
  const qualifiesForTick = totalDonatedUGX + amountUGX >= VERIFIED_SUPPORTER_THRESHOLD_UGX;

  const handleCopyUssd = async () => {
    try {
      await navigator.clipboard.writeText(ussdString);
      setCopiedUssd(true);
      toast.success(`Copied ${ussdString}`);
      setTimeout(() => setCopiedUssd(false), 1800);
    } catch {
      toast.message(`Dial ${ussdString} on any phone without data.`);
    }
  };

  const finalizeCompletedDeposit = (params: {
    depositId: string;
    provider: "MTN_MOMO_UGA" | "AIRTEL_OAPI_UGA";
    status: string;
    providerTransactionId?: string;
    maskedPhone: string;
  }) => {
    const otpReceipt = params.depositId.replace(/\D/g, "").slice(0, 6).padEnd(6, "0");
    const timestamp = new Date().toISOString().slice(0, 16).replace("T", " ");
    const wasVerified = verifiedSupporterTick;

    supportFinancially(
      request.id,
      amountUGX,
      keepPrivate ? "private" : "recognized",
      channel,
      note,
      {
        maskedPhone: params.maskedPhone,
        otpReceipt,
        platformTipUGX: tipUGX,
        prn,
      },
    );

    setReceipt({
      depositId: params.depositId,
      provider: params.provider,
      status: params.status,
      amountWholeUGX: totalChargeUGX,
      contributionUGX: amountUGX,
      tipUGX,
      maskedPhone: params.maskedPhone,
      prn,
      providerTransactionId: params.providerTransactionId,
      otpReceipt,
      timestamp,
    });
    setEarnedTickNow(
      !wasVerified && amountUGX + totalDonatedUGX >= VERIFIED_SUPPORTER_THRESHOLD_UGX,
    );
    setStep("receipt");

    toast.message("PawaPay Sandbox payment completed", {
      description: `UGX ${totalChargeUGX.toLocaleString("en-US")} (${params.provider}) recorded for Makerere PRN #${prn}. Ref: ${params.providerTransactionId ?? params.depositId.slice(0, 8)}. Sandbox: no real money moved.`,
      duration: 9000,
    });
  };

  const pollDepositUntilDone = async (
    depositId: string,
    provider: "MTN_MOMO_UGA" | "AIRTEL_OAPI_UGA",
    maskedPhone: string,
    runToken: number,
  ) => {
    for (let attempt = 1; attempt <= MAX_POLL_ATTEMPTS; attempt++) {
      if (pollRunRef.current !== runToken) return;
      setPollAttempt(attempt);

      try {
        const res = await fetchPawaPaySandboxDepositStatus(depositId);
        if (pollRunRef.current !== runToken) return;

        if (!res.ok) {
          setErrorMessage(
            res.errorMessage ?? res.errorCode ?? "Could not check payment status from server.",
          );
          setLiveStatus("FAILED");
          setStep("failed");
          return;
        }

        const st = (res.data?.status ?? "PROCESSING").toUpperCase();
        setLiveStatus(st);

        if (TERMINAL_SUCCESS.has(st)) {
          finalizeCompletedDeposit({
            depositId,
            provider:
              res.data?.provider === "MTN_MOMO_UGA" || res.data?.provider === "AIRTEL_OAPI_UGA"
                ? res.data.provider
                : provider,
            status: st,
            providerTransactionId: res.data?.providerTransactionId,
            maskedPhone,
          });
          return;
        }

        if (TERMINAL_FAILURE.has(st)) {
          setErrorMessage(extractFailureLabel(res.errorMessage, st));
          setStep("failed");
          return;
        }
      } catch {
        if (pollRunRef.current !== runToken) return;
        setErrorMessage("Network error while polling PawaPay Sandbox status.");
        setLiveStatus("FAILED");
        setStep("failed");
        return;
      }

      if (attempt < MAX_POLL_ATTEMPTS) {
        await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
      }
    }

    if (pollRunRef.current === runToken) {
      setErrorMessage(
        "Still waiting for final status from PawaPay Sandbox. Tap Check status again.",
      );
    }
  };

  const handlePayNow = async () => {
    if (amountUGX < MIN_UGX) {
      toast.error(`Please enter at least UGX ${MIN_UGX.toLocaleString("en-US")}.`);
      return;
    }
    if (totalChargeUGX > MAX_UGX) {
      toast.error(
        `Maximum PawaPay Uganda sandbox deposit is UGX ${MAX_UGX.toLocaleString("en-US")}.`,
      );
      return;
    }
    if (!phoneValid) {
      toast.error("Enter a valid Ugandan number (e.g. 077/078 for MTN or 075/070 for Airtel).");
      return;
    }

    if (isOffline) {
      queueOfflineDonation({
        requestId: request.id,
        aliasLabel: request.aliasLabel,
        amountUGX,
        platformTipUGX: tipUGX,
        channel,
        maskedPhone: maskUgPhone(phoneInput),
        prn,
        ussdCode: ussdString,
        encouragementNote: note,
      });
      setStep("offline-saved");
      toast.message("Queued offline (Demo)", {
        description: `Saved locally. Will sync when online, or dial ${ussdString}.`,
      });
      return;
    }

    const depositId = generateIdempotentUuid();
    const maskedPhone = maskUgPhone(phoneInput);
    const runToken = ++pollRunRef.current;

    setIsSubmitting(true);
    setErrorMessage(null);
    setActiveDepositId(depositId);
    setLiveStatus("SUBMITTING");
    setPollAttempt(0);
    setStep("polling");

    try {
      const startRes = await startPawaPaySandboxDeposit({
        depositId,
        amountUGX: totalChargeUGX,
        phoneNumber: normalizeUgPhone(phoneInput),
        requestId: request.id,
        customerMessage: "EdBridge Tuition",
        clientReferenceId: `EB-${prn}`,
      });

      if (pollRunRef.current !== runToken) return;

      if (!startRes.ok || !startRes.data) {
        setLiveStatus("FAILED");
        setErrorMessage(
          extractFailureLabel(
            startRes.errorMessage ?? startRes.message,
            startRes.errorCode ?? undefined,
          ),
        );
        setStep("failed");
        return;
      }

      const returnedId = startRes.data.depositId || depositId;
      const provider = startRes.data.provider;
      const initialStatus = (startRes.data.status || "ACCEPTED").toUpperCase();
      setActiveDepositId(returnedId);
      setLiveStatus(initialStatus);

      if (TERMINAL_SUCCESS.has(initialStatus)) {
        finalizeCompletedDeposit({
          depositId: returnedId,
          provider,
          status: initialStatus,
          maskedPhone,
        });
        return;
      }
      if (TERMINAL_FAILURE.has(initialStatus)) {
        setErrorMessage(extractFailureLabel(startRes.errorMessage, initialStatus));
        setStep("failed");
        return;
      }

      await new Promise((resolve) => setTimeout(resolve, 1200));
      await pollDepositUntilDone(returnedId, provider, maskedPhone, runToken);
    } catch {
      if (pollRunRef.current !== runToken) return;
      setLiveStatus("FAILED");
      setErrorMessage("Could not reach /api/pawapay/deposits. Check server connection.");
      setStep("failed");
    } finally {
      if (pollRunRef.current === runToken) {
        setIsSubmitting(false);
      }
    }
  };

  const handleManualRecheck = async () => {
    if (!activeDepositId) return;
    const runToken = ++pollRunRef.current;
    const provider: "MTN_MOMO_UGA" | "AIRTEL_OAPI_UGA" =
      channel === "MTN MoMo" ? "MTN_MOMO_UGA" : "AIRTEL_OAPI_UGA";
    setIsSubmitting(true);
    setErrorMessage(null);
    setStep("polling");
    try {
      await pollDepositUntilDone(activeDepositId, provider, maskUgPhone(phoneInput), runToken);
    } finally {
      if (pollRunRef.current === runToken) {
        setIsSubmitting(false);
      }
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] max-w-md overflow-y-auto rounded-3xl border-border bg-card p-0">
        {/* Top Sandbox Honesty Banner */}
        <div className="border-b border-amber-500/30 bg-amber-500/12 px-5 py-2.5">
          <p className="flex items-center gap-2 text-xs font-semibold text-[#B45309]">
            <Lock className="h-3.5 w-3.5 shrink-0" />
            PawaPay Sandbox: no real money moved · Whole UGX amounts
          </p>
        </div>

        <div className="p-5">
          {step === "form" && (
            <>
              <DialogHeader className="text-left">
                <DialogTitle className="font-display text-lg font-bold text-foreground">
                  {isOffline ? "Offline Contribution & USSD" : "Mobile Money Checkout"}
                </DialogTitle>
                <DialogDescription className="text-xs leading-relaxed text-muted-foreground">
                  Supporting <strong className="text-foreground">{request.aliasLabel}</strong> ·{" "}
                  Makerere PRN #{prn} (planned: subject to agreement with the institution)
                </DialogDescription>
              </DialogHeader>

              {isOffline && (
                <div className="mt-3 rounded-2xl border border-amber-500/30 bg-amber-500/12 p-3 text-xs text-[#B45309]">
                  <div className="flex items-start gap-2">
                    <WifiOff className="mt-0.5 h-4 w-4 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">You are in Offline Mode</p>
                      <p className="mt-0.5 leading-relaxed text-[#B45309]">
                        Queue this demo gift on your device to sync later, or dial the offline USSD
                        string with zero data bundle:
                      </p>
                      <div className="mt-2 flex items-center gap-2">
                        <code className="flex-1 rounded-lg border border-border bg-secondary px-2.5 py-1.5 font-mono text-xs font-bold text-foreground">
                          {ussdString}
                        </code>
                        <button
                          type="button"
                          onClick={handleCopyUssd}
                          className="inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-lg bg-primary px-3 text-xs font-bold text-primary-foreground cursor-pointer"
                        >
                          {copiedUssd ? (
                            <Check className="h-3.5 w-3.5" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                          {copiedUssd ? "Copied" : "Copy"}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div className="mt-4 space-y-4">
                {/* Network Selection */}
                <div>
                  <label className="text-xs font-semibold text-foreground">
                    Mobile Money Network
                  </label>
                  <div className="mt-1.5 grid grid-cols-2 gap-2">
                    {(["Airtel Money", "MTN MoMo"] as const).map((net) => {
                      const active = channel === net;
                      const isMtn = net === "MTN MoMo";
                      return (
                        <button
                          key={net}
                          type="button"
                          onClick={() => {
                            setChannel(net);
                            if (
                              isMtn &&
                              !phoneInput.startsWith("077") &&
                              !phoneInput.startsWith("078")
                            ) {
                              setPhoneInput("0772 123 456");
                            } else if (
                              !isMtn &&
                              !phoneInput.startsWith("075") &&
                              !phoneInput.startsWith("070")
                            ) {
                              setPhoneInput("0753 456 789");
                            }
                          }}
                          className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl border px-3 text-sm font-semibold transition-all cursor-pointer ${
                            active
                              ? isMtn
                                ? "border-[#f5c518]/70 bg-[#f5c518]/12 text-[#fde68a] ring-1 ring-[#f5c518]/40"
                                : "border-[#fb7185]/70 bg-[#fb7185]/12 text-[#fecdd3] ring-1 ring-[#fb7185]/40"
                              : "border-border bg-secondary/70 text-muted-foreground hover:bg-secondary hover:text-foreground"
                          }`}
                        >
                          <span
                            className={`h-2.5 w-2.5 rounded-full ${
                              isMtn ? "bg-[#f5b800]" : "bg-[#e11d48]"
                            }`}
                          />
                          {net}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Quick Amount Pills */}
                <div>
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-foreground">
                      Amount (UGX · whole numbers)
                    </label>
                    {qualifiesForTick && !verifiedSupporterTick && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0284C7]">
                        <VerifiedSupporterTick size="xs" />
                        Unlocks Blue Tick
                      </span>
                    )}
                  </div>
                  <div className="mt-1.5 grid grid-cols-4 gap-1.5">
                    {QUICK_AMOUNT_PRESETS.map((preset) => {
                      const active = selectedPreset === preset;
                      return (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setSelectedPreset(preset)}
                          className={`min-h-[44px] rounded-xl border text-xs font-bold tabular-nums transition-colors cursor-pointer ${
                            active
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-border bg-card text-foreground hover:bg-secondary/70"
                          }`}
                        >
                          {preset.toLocaleString("en-US")}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => setSelectedPreset("custom")}
                      className={`min-h-[44px] rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                        selectedPreset === "custom"
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-card text-foreground hover:bg-secondary/70"
                      }`}
                    >
                      Custom
                    </button>
                  </div>

                  {selectedPreset === "custom" && (
                    <div className="mt-2">
                      <input
                        type="text"
                        inputMode="numeric"
                        value={customAmount}
                        onChange={(e) => setCustomAmount(e.target.value.replace(/\D/g, ""))}
                        placeholder="Whole UGX amount (500 - 5,000,000)"
                        className="min-h-[44px] w-full rounded-xl border border-input bg-card px-3 text-sm font-semibold tabular-nums text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                      />
                    </div>
                  )}
                </div>

                {/* Optional Platform Tip Toggle */}
                <label className="flex min-h-[48px] cursor-pointer items-start gap-3 rounded-xl border border-border bg-secondary px-3.5 py-2.5">
                  <input
                    type="checkbox"
                    checked={includeTip}
                    onChange={(e) => setIncludeTip(e.target.checked)}
                    className="mt-1 h-4 w-4 accent-[#EB6424]"
                  />
                  <div className="min-w-0 flex-1 text-xs leading-snug">
                    <p className="font-semibold text-foreground">
                      Optional tip: + UGX {SUGGESTED_TIP_UGX.toLocaleString("en-US")} to help verify
                      more Makerere students
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      Optional sustainability tip (disclosed separately in the ledger).
                    </p>
                  </div>
                </label>

                {/* Phone Number Input */}
                <div>
                  <div className="flex items-center justify-between">
                    <label htmlFor="momo-phone" className="text-xs font-semibold text-foreground">
                      Mobile Money Number
                    </label>
                    <span className="text-[11px] text-muted-foreground">
                      {detectedCarrier ? detectedCarrier.label : "075/070 Airtel · 077/078 MTN"}
                    </span>
                  </div>
                  <div className="relative mt-1.5">
                    <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <input
                      id="momo-phone"
                      type="tel"
                      value={phoneInput}
                      onChange={(e) => setPhoneInput(e.target.value)}
                      placeholder="0753 456 789"
                      className="min-h-[46px] w-full rounded-xl border border-input bg-card pl-9 pr-3 text-sm font-medium tabular-nums text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                    />
                  </div>
                </div>

                {/* Encouragement Note */}
                <div>
                  <label htmlFor="momo-note" className="text-xs font-semibold text-foreground">
                    Encouraging note{" "}
                    <span className="font-normal text-muted-foreground">(optional)</span>
                  </label>
                  <input
                    id="momo-note"
                    type="text"
                    maxLength={140}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="e.g. Wishing you the best in finals!"
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-input bg-card px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>

                {/* Privacy Toggle */}
                <label className="flex cursor-pointer items-center gap-2.5 text-xs text-muted-foreground">
                  <input
                    type="checkbox"
                    checked={keepPrivate}
                    onChange={(e) => setKeepPrivate(e.target.checked)}
                    className="h-4 w-4 accent-[#EB6424]"
                  />
                  Show me as <strong className="text-foreground">Private Supporter</strong> in the
                  activity drawer
                </label>

                {/* Total Breakdown */}
                <div className="rounded-xl border border-border bg-secondary p-3 text-xs tabular-nums">
                  <div className="flex justify-between text-muted-foreground">
                    <span>Student tuition contribution</span>
                    <span className="font-semibold text-foreground">{ugx(amountUGX)}</span>
                  </div>
                  <div className="mt-1 flex justify-between text-muted-foreground">
                    <span>Optional verification tip</span>
                    <span className="font-semibold text-foreground">{ugx(tipUGX)}</span>
                  </div>
                  <div className="mt-2 flex justify-between border-t border-border pt-2 text-sm font-bold text-foreground">
                    <span>Sandbox Total ({channel})</span>
                    <span>{ugx(totalChargeUGX)}</span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handlePayNow}
                  className="btn-glow-green flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold cursor-pointer disabled:opacity-70"
                >
                  {isOffline ? (
                    <>
                      <WifiOff className="h-4 w-4" />
                      Queue Demo Donation Offline
                    </>
                  ) : (
                    <>
                      <Smartphone className="h-4 w-4" />
                      Pay {ugx(totalChargeUGX)} (Sandbox)
                    </>
                  )}
                </button>
              </div>
            </>
          )}

          {step === "polling" && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-primary/25 bg-[#FFF8F3] p-5 text-center text-[#1A1715]">
                <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-accent text-primary">
                  <Loader2 className="h-6 w-6 animate-spin" />
                </span>
                <p className="mt-3 text-[11px] font-bold uppercase tracking-wider text-[#C84B10]">
                  Live PawaPay Sandbox Status
                </p>
                <h3 className="mt-1 font-display text-lg font-bold text-[#1A1715]">
                  {liveStatus === "SUBMITTING"
                    ? "Sending deposit request..."
                    : liveStatus === "ACCEPTED" || liveStatus === "SUBMITTED"
                      ? "Pending confirmation..."
                      : `Status: ${liveStatus}`}
                </h3>
                <p className="mt-1.5 text-xs text-[#5C534B]">
                  Polling <code className="text-[#1A1715]">/api/pawapay/deposits</code> (attempt{" "}
                  {Math.max(1, pollAttempt)}/{MAX_POLL_ATTEMPTS}) · {channel}
                </p>
                <div className="mt-4 rounded-xl border border-[#E8E1D9] bg-white p-3 text-left font-mono text-[11px] leading-relaxed text-[#5C534B]">
                  <div className="flex justify-between gap-2">
                    <span>Amount</span>
                    <span className="font-bold text-[#1A1715]">{ugx(totalChargeUGX)}</span>
                  </div>
                  <div className="mt-1 flex justify-between gap-2">
                    <span>Phone</span>
                    <span className="text-[#1A1715]">{maskUgPhone(phoneInput)}</span>
                  </div>
                  {activeDepositId && (
                    <div className="mt-1 flex justify-between gap-2">
                      <span>Deposit ID</span>
                      <span className="truncate text-[#C84B10]">
                        {activeDepositId.slice(0, 18)}…
                      </span>
                    </div>
                  )}
                </div>
                {errorMessage && (
                  <p className="mt-3 rounded-xl border border-amber-500/30 bg-amber-500/12 p-2.5 text-xs text-[#B45309]">
                    {errorMessage}
                  </p>
                )}
              </div>

              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    pollRunRef.current += 1;
                    setIsSubmitting(false);
                    setStep("form");
                  }}
                  className="inline-flex min-h-[46px] flex-1 items-center justify-center rounded-xl border border-border px-4 text-sm font-semibold text-foreground hover:bg-secondary cursor-pointer"
                >
                  Close / Back
                </button>
                {errorMessage && activeDepositId && (
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={handleManualRecheck}
                    className="btn-glow-green inline-flex min-h-[46px] flex-1 items-center justify-center gap-1.5 rounded-xl px-4 text-sm font-bold cursor-pointer disabled:opacity-70"
                  >
                    <RefreshCw className="h-4 w-4" />
                    Check status
                  </button>
                )}
              </div>
              <p className="text-center text-[11px] text-muted-foreground">
                Sandbox mode: callbacks disabled, polling live API directly. No real money moved.
              </p>
            </div>
          )}

          {step === "failed" && (
            <div className="space-y-4 text-center">
              <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-destructive/15 text-destructive">
                <AlertCircle className="h-6 w-6" />
              </span>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-destructive">
                  Status: {liveStatus}
                </p>
                <h3 className="mt-1 font-display text-lg font-bold text-foreground">
                  Sandbox payment did not complete
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                  {errorMessage ??
                    "The deposit was not completed. No funds or ledger entries were recorded."}
                </p>
              </div>
              {activeDepositId && (
                <p className="rounded-xl border border-border bg-secondary px-3 py-2 font-mono text-[11px] text-muted-foreground">
                  Deposit ID: {activeDepositId}
                </p>
              )}
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setStep("form")}
                  className="btn-glow-green inline-flex min-h-[46px] flex-1 items-center justify-center rounded-xl px-4 text-sm font-bold cursor-pointer"
                >
                  Try again
                </button>
                <button
                  type="button"
                  onClick={() => onOpenChange(false)}
                  className="inline-flex min-h-[46px] flex-1 items-center justify-center rounded-xl border border-border px-4 text-sm font-semibold text-foreground hover:bg-secondary cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          )}

          {step === "receipt" && receipt && (
            <div className="space-y-4">
              <div className="text-center">
                <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-accent text-primary">
                  <CheckCircle2 className="h-6 w-6" />
                </span>
                <p className="mt-2 text-[11px] font-bold uppercase tracking-wider text-primary">
                  Status: {receipt.status} (PawaPay Sandbox)
                </p>
                <h3 className="mt-1 font-display text-lg font-bold text-foreground">
                  Sandbox payment completed (no real money moved)
                </h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  Campaign wallet ledger updated after live PawaPay Sandbox confirmation.
                </p>
              </div>

              {earnedTickNow && (
                <div className="flex items-center gap-3 rounded-2xl border border-sky-500/30 bg-sky-500/12 p-3.5 text-left">
                  <VerifiedSupporterTick size="md" />
                  <div className="text-xs">
                    <p className="font-bold text-foreground">
                      You earned the Ed-Bridge Verified Supporter Tick!
                    </p>
                    <p className="mt-0.5 text-[#7dd3fc]">
                      Your glowing blue tick now appears beside your name across comments, boosts,
                      and your Me profile.
                    </p>
                  </div>
                </div>
              )}

              <div className="rounded-2xl border border-border bg-secondary p-4 text-xs tabular-nums">
                <div className="flex items-center gap-2 border-b border-border pb-2.5 text-foreground">
                  <MessageSquareText className="h-4 w-4 text-primary" />
                  <span className="font-semibold">PawaPay Sandbox Receipt</span>
                </div>
                <dl className="mt-2.5 space-y-1.5">
                  <div className="flex justify-between gap-2">
                    <dt className="text-muted-foreground">Provider</dt>
                    <dd className="font-mono font-semibold text-foreground">{receipt.provider}</dd>
                  </div>
                  {receipt.providerTransactionId && (
                    <div className="flex justify-between gap-2">
                      <dt className="text-muted-foreground">Provider Ref</dt>
                      <dd className="truncate font-mono text-[11px] font-semibold text-primary">
                        {receipt.providerTransactionId}
                      </dd>
                    </div>
                  )}
                  <div className="flex justify-between gap-2">
                    <dt className="text-muted-foreground">Deposit ID</dt>
                    <dd className="truncate font-mono text-[11px] text-foreground">
                      {receipt.depositId.slice(0, 18)}…
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">Destination</dt>
                    <dd className="font-semibold text-foreground">PRN #{receipt.prn}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">Phone</dt>
                    <dd className="font-medium text-foreground">{receipt.maskedPhone}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">Contribution</dt>
                    <dd className="font-bold text-foreground">{ugx(receipt.contributionUGX)}</dd>
                  </div>
                  {receipt.tipUGX > 0 && (
                    <div className="flex justify-between">
                      <dt className="text-muted-foreground">Optional verification tip</dt>
                      <dd className="font-medium text-foreground">{ugx(receipt.tipUGX)}</dd>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-border pt-1.5 font-bold text-foreground">
                    <dt>Sandbox Total</dt>
                    <dd>{ugx(receipt.amountWholeUGX)}</dd>
                  </div>
                </dl>
                <p className="mt-3 rounded-lg bg-card p-2.5 text-[11px] leading-relaxed text-muted-foreground">
                  Planned payout: subject to agreement with the institution. Confirmed via PawaPay
                  Sandbox API polling (no real money moved).
                </p>
              </div>

              <div className="flex gap-2.5">
                {onViewLedger && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenChange(false);
                      onViewLedger(request);
                    }}
                    className="inline-flex min-h-[46px] flex-1 items-center justify-center rounded-xl border border-border px-4 text-sm font-semibold text-foreground hover:bg-secondary cursor-pointer"
                  >
                    View Live Ledger
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onOpenChange(false)}
                  className="btn-glow-green inline-flex min-h-[46px] flex-1 items-center justify-center rounded-xl px-4 text-sm font-bold cursor-pointer"
                >
                  Back to Feed
                </button>
              </div>
            </div>
          )}

          {step === "offline-saved" && (
            <div className="space-y-4 text-center">
              <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-amber-500/12 text-[#B45309]">
                <ShieldCheck className="h-6 w-6" />
              </span>
              <div>
                <h3 className="font-display text-lg font-bold text-foreground">
                  Demo donation queued offline
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  Saved {ugx(amountUGX)} for{" "}
                  <strong className="text-foreground">{request.aliasLabel}</strong>. It will sync
                  once you switch back online, or dial this USSD code with no data:
                </p>
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-border bg-secondary p-3">
                <code className="flex-1 font-mono text-sm font-bold text-foreground">
                  {ussdString}
                </code>
                <button
                  type="button"
                  onClick={handleCopyUssd}
                  className="inline-flex min-h-[40px] items-center gap-1 rounded-lg bg-primary px-3 text-xs font-bold text-primary-foreground cursor-pointer"
                >
                  {copiedUssd ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copiedUssd ? "Copied" : "Copy"}
                </button>
              </div>
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                className="btn-glow-green min-h-[46px] w-full rounded-xl text-sm font-bold cursor-pointer"
              >
                Done
              </button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
