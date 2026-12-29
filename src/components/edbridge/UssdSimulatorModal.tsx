import { useState } from "react";
import { toast } from "sonner";
import { PhoneCall, RotateCcw } from "lucide-react";
import { ugx } from "@/lib/edbridge/data";
import {
  buildDemoPrn,
  extractStudentCode,
  formatDemoSms,
  generateOtpReceipt,
} from "@/lib/edbridge/payments";
import { useEdBridge } from "@/lib/edbridge/store";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type UssdScreen = "menu" | "select-appeal" | "enter-code" | "amount" | "pin" | "done";

export function UssdSimulatorModal({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { requests, supportFinancially } = useEdBridge();
  const tuitionAppeals = requests.filter(
    (r) => r.category === "Tuition" && r.status === "verified",
  );

  const [screen, setScreen] = useState<UssdScreen>("menu");
  const [reply, setReply] = useState("");
  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(null);
  const [selectedAmount, setSelectedAmount] = useState<number>(1000);
  const [receiptSms, setReceiptSms] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const reset = () => {
    setScreen("menu");
    setReply("");
    setSelectedRequestId(null);
    setSelectedAmount(1000);
    setReceiptSms("");
    setErrorMsg("");
  };

  const selectedRequest =
    tuitionAppeals.find((r) => r.id === selectedRequestId) ?? tuitionAppeals[0] ?? null;

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    const input = reply.trim();
    setErrorMsg("");

    if (screen === "menu") {
      if (input === "1") {
        setScreen("select-appeal");
        setReply("");
      } else if (input === "2") {
        setScreen("enter-code");
        setReply("");
      } else {
        setErrorMsg("Invalid option. Reply 1 or 2.");
      }
      return;
    }

    if (screen === "select-appeal") {
      const idx = Number(input) - 1;
      if (!Number.isInteger(idx) || idx < 0 || idx >= tuitionAppeals.length) {
        setErrorMsg(`Reply 1 to ${tuitionAppeals.length}.`);
        return;
      }
      setSelectedRequestId(tuitionAppeals[idx].id);
      setScreen("amount");
      setReply("");
      return;
    }

    if (screen === "enter-code") {
      const cleaned = input.replace(/\D/g, "");
      const match = tuitionAppeals.find((r) => extractStudentCode(r) === cleaned);
      if (!match) {
        setErrorMsg(
          `Try code ${extractStudentCode(tuitionAppeals[0])} or ${extractStudentCode(tuitionAppeals[1] ?? tuitionAppeals[0])}.`,
        );
        return;
      }
      setSelectedRequestId(match.id);
      setScreen("amount");
      setReply("");
      return;
    }

    if (screen === "amount") {
      const presetMap: Record<string, number> = { "1": 1000, "2": 5000, "3": 10000 };
      const chosen = presetMap[input];
      if (!chosen) {
        setErrorMsg("Reply 1 (1,000), 2 (5,000), or 3 (10,000).");
        return;
      }
      setSelectedAmount(chosen);
      setScreen("pin");
      setReply("");
      return;
    }

    if (screen === "pin") {
      if (input.length < 4 || !/^\d+$/.test(input)) {
        setErrorMsg("Enter any 4 demo digits (e.g. 1234).");
        return;
      }
      if (!selectedRequest) return;
      const otp = generateOtpReceipt();
      const prn = buildDemoPrn(selectedRequest);
      const sms = formatDemoSms({
        amountUGX: selectedAmount,
        prn,
        otpReceipt: otp,
        channel: "MTN MoMo",
      });
      supportFinancially(
        selectedRequest.id,
        selectedAmount,
        "recognized",
        "MTN MoMo",
        "Supported via offline USSD *384*8821# (demo).",
        {
          maskedPhone: "077* *** 000",
          otpReceipt: otp,
          prn,
          donorName: "Kizito Fahad (USSD)",
        },
      );
      setReceiptSms(sms);
      setScreen("done");
      setReply("");
      toast.message("USSD SMS Receipt (Demo)", { description: sms, duration: 8000 });
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) reset();
        onOpenChange(next);
      }}
    >
      <DialogContent className="max-w-sm rounded-3xl border-border bg-card p-5">
        <DialogHeader className="text-left">
          <DialogTitle className="flex items-center gap-2 font-display text-base font-bold text-foreground">
            <PhoneCall className="h-4 w-4 text-primary" />
            USSD Simulator (*384*8821#)
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Test how anyone on a basic phone with zero internet data can contribute.{" "}
            <strong>Demo payment: no real money moved.</strong>
          </DialogDescription>
        </DialogHeader>

        {/* Feature-phone bezel */}
        <div className="rounded-3xl border border-border bg-[#06090a] p-4 text-foreground shadow-inner">
          <div className="mb-2 flex items-center justify-between border-b border-border pb-1.5 font-mono text-[10px] text-primary">
            <span>MTN UG · 2G</span>
            <span>*384*8821#</span>
          </div>

          <div className="min-h-[168px] font-mono text-xs leading-relaxed">
            {screen === "menu" && (
              <>
                <p className="font-bold text-white">Ed-Bridge Makerere (DEMO)</p>
                <p className="mt-2">1. Urgent Exam Tuition</p>
                <p>2. Enter Student Code</p>
                <p className="mt-3 text-[10px] text-primary">No real money moved.</p>
              </>
            )}

            {screen === "select-appeal" && (
              <>
                <p className="font-bold text-white">Select verified appeal:</p>
                <div className="mt-2 space-y-1">
                  {tuitionAppeals.slice(0, 4).map((req, idx) => (
                    <p key={req.id}>
                      {idx + 1}. #{extractStudentCode(req)} ·{" "}
                      {ugx(Math.max(0, (req.goalUGX ?? 0) - (req.raisedUGX ?? 0)))} left
                    </p>
                  ))}
                </div>
              </>
            )}

            {screen === "enter-code" && (
              <>
                <p className="font-bold text-white">Enter 3-digit student code:</p>
                <p className="mt-2 text-[11px] text-white/75">
                  Examples:{" "}
                  {tuitionAppeals
                    .slice(0, 3)
                    .map((r) => extractStudentCode(r))
                    .join(", ")}
                </p>
              </>
            )}

            {screen === "amount" && selectedRequest && (
              <>
                <p className="font-bold text-white">{selectedRequest.aliasLabel}</p>
                <p className="mt-2">1. UGX 1,000 (Blue Tick)</p>
                <p>2. UGX 5,000</p>
                <p>3. UGX 10,000</p>
              </>
            )}

            {screen === "pin" && selectedRequest && (
              <>
                <p className="font-bold text-white">Confirm Demo Gift</p>
                <p className="mt-1.5">
                  {ugx(selectedAmount)} to PRN #{buildDemoPrn(selectedRequest)}
                </p>
                <p className="mt-2 text-[#fde68a]">Enter any 4-digit DEMO PIN:</p>
              </>
            )}

            {screen === "done" && (
              <>
                <p className="font-bold text-primary">SMS Sent (Demo):</p>
                <p className="mt-2 text-[11px] leading-relaxed text-foreground">{receiptSms}</p>
              </>
            )}
          </div>

          {errorMsg && <p className="mt-2 font-mono text-[11px] text-[#fca5a5]">{errorMsg}</p>}

          {screen !== "done" ? (
            <form onSubmit={handleSend} className="mt-3 flex gap-2 border-t border-border pt-3">
              <input
                type="text"
                inputMode="numeric"
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                placeholder="Reply..."
                aria-label="USSD reply input"
                className="min-h-[42px] flex-1 rounded-lg border border-border bg-secondary px-3 font-mono text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
              />
              <button
                type="submit"
                className="min-h-[42px] rounded-lg bg-primary px-4 font-mono text-xs font-bold text-primary-foreground hover:bg-[#26f7ae] cursor-pointer"
              >
                Send
              </button>
            </form>
          ) : (
            <div className="mt-3 flex gap-2 border-t border-border pt-3">
              <button
                type="button"
                onClick={reset}
                className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-secondary font-mono text-xs font-semibold text-foreground hover:bg-secondary/80 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Dial again
              </button>
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                className="min-h-[42px] flex-1 rounded-lg bg-primary font-mono text-xs font-bold text-primary-foreground hover:bg-[#26f7ae] cursor-pointer"
              >
                Close
              </button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
