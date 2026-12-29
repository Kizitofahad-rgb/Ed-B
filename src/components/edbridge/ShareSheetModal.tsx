import { useState } from "react";
import { toast } from "sonner";
import { Check, Copy, MessageCircle, ShieldCheck, Smartphone } from "lucide-react";
import { ugx } from "@/lib/edbridge/data";
import { buildUssdCode } from "@/lib/edbridge/payments";
import { useEdBridge } from "@/lib/edbridge/store";
import type { SupportRequest } from "@/lib/edbridge/types";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function ShareSheetModal({
  request,
  open,
  onOpenChange,
}: {
  request: SupportRequest | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { recordBroadcastShare } = useEdBridge();
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedWa, setCopiedWa] = useState(false);
  const [copiedUssd, setCopiedUssd] = useState(false);

  if (!request) return null;

  const goal = request.goalUGX ?? request.amountNeeded ?? 0;
  const raised = request.raisedUGX ?? request.amountRaised ?? 0;
  const remaining = Math.max(0, goal - raised);
  const ussd = buildUssdCode(request);
  const shareUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/support/${request.id}`
      : `https://ed-b.vercel.app/support/${request.id}`;

  const whatsappText = [
    `Verified Makerere tuition appeal on Ed-Bridge (demo):`,
    `${request.aliasLabel} — ${request.title}`,
    remaining > 0
      ? `Remaining: ${ugx(remaining)}`
      : `Goal reached — extra follows disclosed surplus policy`,
    `No data? Dial ${ussd} (demo USSD preview).`,
    shareUrl,
  ].join("\n");

  const handleCopy = async (text: string, kind: "link" | "wa" | "ussd") => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      /* fallback toast */
    }
    recordBroadcastShare({
      targetId: request.id,
      targetKind: "support-request",
      targetTitle: request.title,
      platform: kind === "wa" ? "whatsapp" : "copy-link",
      disclosureMode: request.disclosureLevel,
      cardFormat: "square-1x1",
    });

    if (kind === "link") {
      setCopiedLink(true);
      toast.success("Link copied to share safely");
      setTimeout(() => setCopiedLink(false), 1800);
    } else if (kind === "wa") {
      setCopiedWa(true);
      toast.success("WhatsApp message copied — paste into your circle group");
      setTimeout(() => setCopiedWa(false), 1800);
    } else {
      setCopiedUssd(true);
      toast.success(`USSD code ${ussd} copied`);
      setTimeout(() => setCopiedUssd(false), 1800);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md rounded-3xl border-border bg-card p-5">
        <DialogHeader className="text-left">
          <DialogTitle className="font-display text-lg font-bold text-foreground">
            Share Verified Appeal
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Dignity-safe summary for{" "}
            <strong className="text-foreground">{request.aliasLabel}</strong>. Fee slips and private
            phone numbers are never included.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="rounded-2xl border border-border bg-secondary p-3.5 text-xs leading-relaxed text-foreground/90 whitespace-pre-line">
            {whatsappText}
          </div>

          <button
            type="button"
            onClick={() => handleCopy(whatsappText, "wa")}
            className="btn-glow-green flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold cursor-pointer"
          >
            {copiedWa ? <Check className="h-4 w-4" /> : <MessageCircle className="h-4 w-4" />}
            {copiedWa ? "WhatsApp text copied" : "Copy WhatsApp Share Message"}
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleCopy(shareUrl, "link")}
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-border bg-card px-3 text-xs font-semibold text-foreground hover:bg-secondary cursor-pointer"
            >
              {copiedLink ? (
                <Check className="h-3.5 w-3.5 text-primary" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              {copiedLink ? "Copied link" : "Copy Link"}
            </button>
            <button
              type="button"
              onClick={() => handleCopy(ussd, "ussd")}
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-border bg-card px-3 text-xs font-semibold text-foreground hover:bg-secondary cursor-pointer"
            >
              {copiedUssd ? (
                <Check className="h-3.5 w-3.5 text-primary" />
              ) : (
                <Smartphone className="h-3.5 w-3.5" />
              )}
              {copiedUssd ? "Copied USSD" : ussd}
            </button>
          </div>

          <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-primary" />
            Respects the student&apos;s chosen privacy level (
            {request.disclosureLevel === "shielded-alias"
              ? "Private by default"
              : "Verified network"}
            ).
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
