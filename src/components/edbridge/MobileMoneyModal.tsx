import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  Lock,
  MessageSquareText,
  Phone,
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
  isValidUgMobileNumber,
  maskUgPhone,
  normalizeUgPhone,
  simulatedMobileMoneyAdapter,
  type StkPushResult,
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

type Step = "form" | "stk-push" | "receipt" | "offline-saved";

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

  const [channel, setChannel] = useState<"MTN MoMo" | "Airtel Money">("MTN MoMo");
  const [selectedPreset, setSelectedPreset] = useState<number | "custom">(5000);
  const [customAmount, setCustomAmount] = useState("2000");
  const [includeTip, setIncludeTip] = useState(true);
  const [phoneInput, setPhoneInput] = useState("0772 123 456");
  const [note, setNote] = useState("");
  const [keepPrivate, setKeepPrivate] = useState(false);
  const [step, setStep] = useState<Step>("form");
  const [pinInput, setPinInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [receipt, setReceipt] = useState<StkPushResult | null>(null);
  const [copiedUssd, setCopiedUssd] = useState(false);
  const [earnedTickNow, setEarnedTickNow] = useState(false);

  useEffect(() => {
    if (open) {
      setStep("form");
      setPinInput("");
      setReceipt(null);
      setIsSending(false);
      setCopiedUssd(false);
      setEarnedTickNow(false);
      if (QUICK_AMOUNT_PRESETS.includes(initialAmount as 1000 | 5000 | 10000)) {
        setSelectedPreset(initialAmount);
      } else {
        setSelectedPreset("custom");
        setCustomAmount(String(initialAmount));
      }
    }
  }, [open, initialAmount]);

  const detectedCarrier = useMemo(() => detectUgCarrier(phoneInput), [phoneInput]);

  useEffect(() => {
    if (detectedCarrier && detectedCarrier.channel !== channel) {
      setChannel(detectedCarrier.channel);
    }
  }, [detectedCarrier, channel]);

  if (!request) return null;

  const amountUGX =
    selectedPreset === "custom"
      ? Math.max(0, Number(customAmount.replace(/\D/g, "")) || 0)
      : selectedPreset;
  const tipUGX = includeTip ? SUGGESTED_TIP_UGX : 0;
  const totalChargeUGX = amountUGX + tipUGX;
  const prn = buildDemoPrn(request);
  const studentCode = extractStudentCode(request);
  const ussdString = buildUssdCode(studentCode, amountUGX >= 500 ? amountUGX : undefined);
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

  const handleInitiatePayment = () => {
    if (amountUGX < 500) {
      toast.error("Please enter at least UGX 500 for this demo checkout.");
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

    setStep("stk-push");
  };

  const handleConfirmStkPin = async () => {
    if (pinInput.length < 4) {
      toast.error("Enter any 4-digit demo PIN (no real PIN is used).");
      return;
    }
    setIsSending(true);
    try {
      const res = await simulatedMobileMoneyAdapter.initiateStkPush({
        requestId: request.id,
        studentRef: studentCode,
        phoneNumber: normalizeUgPhone(phoneInput),
        channel,
        amountUGX,
        platformTipUGX: tipUGX,
        prn,
      });

      const wasVerified = verifiedSupporterTick;
      supportFinancially(
        request.id,
        amountUGX,
        keepPrivate ? "private" : "recognized",
        channel,
        note,
        {
          maskedPhone: res.maskedPhone,
          otpReceipt: res.otpReceipt,
          platformTipUGX: tipUGX,
          prn: res.prn,
        },
      );
      setReceipt(res);
      setEarnedTickNow(
        !wasVerified && amountUGX + totalDonatedUGX >= VERIFIED_SUPPORTER_THRESHOLD_UGX,
      );
      setStep("receipt");

      // Step 2: Realistic SMS Notification toast with 6-digit OTP receipt
      toast.message("SMS Notification (Demo)", {
        description: res.smsMessage,
        duration: 9000,
      });
    } finally {
      setIsSending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] max-w-md overflow-y-auto rounded-3xl border-border bg-card p-0">
        {/* Top Demo Honesty Banner */}
        <div className="border-b border-[#f5c97b]/25 bg-[#f5c97b]/10 px-5 py-2.5">
          <p className="flex items-center gap-2 text-xs font-semibold text-[#f5c97b]">
            <Lock className="h-3.5 w-3.5 shrink-0" />
            Demo payment: no real money moved · Sandboxed UGX adapter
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
                <div className="mt-3 rounded-2xl border border-[#f5c97b]/30 bg-[#f5c97b]/10 p-3 text-xs text-[#f5c97b]">
                  <div className="flex items-start gap-2">
                    <WifiOff className="mt-0.5 h-4 w-4 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">You are in Offline Mode</p>
                      <p className="mt-0.5 leading-relaxed text-[#f5c97b]/90">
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
                    {(["MTN MoMo", "Airtel Money"] as const).map((net) => {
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
                              setPhoneInput("0754 123 456");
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
                    <label className="text-xs font-semibold text-foreground">Amount (UGX)</label>
                    {qualifiesForTick && !verifiedSupporterTick && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#38bdf8]">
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
                        placeholder="Enter UGX amount (min 500)"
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
                    className="mt-1 h-4 w-4 accent-[#00e599]"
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
                      {detectedCarrier ? detectedCarrier.label : "077/078 MTN · 075/070 Airtel"}
                    </span>
                  </div>
                  <div className="relative mt-1.5">
                    <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <input
                      id="momo-phone"
                      type="tel"
                      value={phoneInput}
                      onChange={(e) => setPhoneInput(e.target.value)}
                      placeholder="0772 123 456"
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
                    className="h-4 w-4 accent-[#00e599]"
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
                    <span>Demo Total ({channel})</span>
                    <span>{ugx(totalChargeUGX)}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleInitiatePayment}
                  className="btn-glow-green flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold cursor-pointer"
                >
                  {isOffline ? (
                    <>
                      <WifiOff className="h-4 w-4" />
                      Queue Demo Donation Offline
                    </>
                  ) : (
                    <>
                      <Smartphone className="h-4 w-4" />
                      Send Demo STK Push ({ugx(totalChargeUGX)})
                    </>
                  )}
                </button>
              </div>
            </>
          )}

          {step === "stk-push" && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-primary/25 bg-[#070b0d] p-5 text-foreground">
                <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                  <span className="font-semibold uppercase tracking-wider text-primary">
                    Simulated USSD STK Push
                  </span>
                  <span>{channel}</span>
                </div>
                <div className="mt-4 rounded-xl border border-border bg-secondary/70 p-4 font-mono text-xs leading-relaxed">
                  <p className="font-semibold text-primary">Ed-Bridge Demo · PRN #{prn}</p>
                  <p className="mt-2 text-foreground">
                    Approve {ugx(totalChargeUGX)} to Makerere PRN #{prn} for {request.aliasLabel}?
                  </p>
                  <p className="mt-1 text-muted-foreground">Phone: {maskUgPhone(phoneInput)}</p>
                  <p className="mt-2 text-[11px] text-[#f5c97b]">
                    Check your phone and enter Mobile Money PIN (use any 4 demo digits — e.g. 1234).
                  </p>
                </div>

                <div className="mt-4">
                  <label htmlFor="demo-pin" className="text-xs font-medium text-foreground/85">
                    Enter 4-digit Demo PIN
                  </label>
                  <input
                    id="demo-pin"
                    type="password"
                    inputMode="numeric"
                    maxLength={5}
                    value={pinInput}
                    onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ""))}
                    placeholder="• • • •"
                    className="mt-1.5 min-h-[48px] w-full rounded-xl border border-border bg-secondary px-4 text-center text-lg font-bold tracking-[0.4em] text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex gap-2.5">
                <button
                  type="button"
                  disabled={isSending}
                  onClick={() => setStep("form")}
                  className="inline-flex min-h-[46px] items-center justify-center rounded-xl border border-border px-4 text-sm font-semibold text-foreground hover:bg-secondary cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isSending}
                  onClick={handleConfirmStkPin}
                  className="btn-glow-green inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold cursor-pointer disabled:opacity-70"
                >
                  {isSending ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Waiting for SMS OTP...
                    </>
                  ) : (
                    <>
                      <Check className="h-4 w-4" />
                      Confirm Demo PIN
                    </>
                  )}
                </button>
              </div>
              <p className="text-center text-[11px] text-muted-foreground">
                Demo payment: no real money moved. Never enter your real Mobile Money PIN.
              </p>
            </div>
          )}

          {step === "receipt" && receipt && (
            <div className="space-y-4">
              <div className="text-center">
                <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-accent text-primary">
                  <CheckCircle2 className="h-6 w-6" />
                </span>
                <h3 className="mt-3 font-display text-lg font-bold text-foreground">
                  Demo payment recorded (no real money moved)
                </h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  Campaign wallet ledger updated immediately with OTP receipt code.
                </p>
              </div>

              {earnedTickNow && (
                <div className="flex items-center gap-3 rounded-2xl border border-[#38bdf8]/35 bg-[#38bdf8]/10 p-3.5 text-left">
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
                  <span className="font-semibold">Simulated SMS Receipt</span>
                </div>
                <dl className="mt-2.5 space-y-1.5">
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">OTP Receipt Code</dt>
                    <dd className="font-mono font-bold text-primary">{receipt.otpReceipt}</dd>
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
                    <dt className="text-muted-foreground">Network</dt>
                    <dd className="font-medium text-foreground">{channel}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">Contribution</dt>
                    <dd className="font-bold text-foreground">{ugx(amountUGX)}</dd>
                  </div>
                  {tipUGX > 0 && (
                    <div className="flex justify-between">
                      <dt className="text-muted-foreground">Optional verification tip</dt>
                      <dd className="font-medium text-foreground">{ugx(tipUGX)}</dd>
                    </div>
                  )}
                </dl>
                <p className="mt-3 rounded-lg bg-card p-2.5 text-[11px] leading-relaxed text-muted-foreground">
                  Planned payout: subject to agreement with the institution. Demo receipt saved in
                  your session ledger.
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
              <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#f5c97b]/14 text-[#f5c97b]">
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
