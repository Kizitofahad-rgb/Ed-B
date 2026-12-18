import { useEffect, useState } from "react";
import {
  Award,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Lock,
  Share2,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { renderCertificateDataUrl } from "@/lib/edbridge/canvasStudio";
import { useEdBridge } from "@/lib/edbridge/store";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export function AllyCertificateModal({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { user, allyCertificate, impact, broadcastShares } = useEdBridge();
  const [previewUrl, setPreviewUrl] = useState<string>("");
  const [certBlob, setCertBlob] = useState<Blob | null>(null);
  const [rendering, setRendering] = useState(false);

  const recipientName = user?.name ?? "Kizito Fahad";
  const recipientHeadline = user?.headline ?? "Makerere University · Verified Ed-Bridge Member";

  useEffect(() => {
    if (!open) return;
    let active = true;
    setRendering(true);
    renderCertificateDataUrl({
      recipientName,
      recipientHeadline,
      certificate: allyCertificate,
      impactCount: impact.length,
    })
      .then((res) => {
        if (!active) return;
        setPreviewUrl(res.dataUrl);
        setCertBlob(res.blob);
      })
      .finally(() => {
        if (active) setRendering(false);
      });
    return () => {
      active = false;
    };
  }, [open, recipientName, recipientHeadline, allyCertificate, impact.length]);

  const pct = Math.min(
    100,
    Math.round((allyCertificate.totalShares / allyCertificate.requiredForCert) * 100),
  );

  const issueDate = new Date(allyCertificate.issuedDate || Date.now());
  const issueYear = Number.isNaN(issueDate.getTime()) ? 2026 : issueDate.getFullYear();
  const issueMonth = Number.isNaN(issueDate.getTime()) ? 12 : issueDate.getMonth() + 1;

  const verifyUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/impact`
      : "https://edbridge.mak/impact";

  const linkedInAddCertUrl = `https://www.linkedin.com/profile/add?startTask=CERTIFICATION_NAME&name=${encodeURIComponent(
    `Ed-Bridge ${allyCertificate.tierTitle}`,
  )}&organizationName=${encodeURIComponent("Ed-Bridge")}&issueYear=${issueYear}&issueMonth=${issueMonth}&certId=${encodeURIComponent(
    allyCertificate.credentialId,
  )}&certUrl=${encodeURIComponent(verifyUrl)}`;

  const linkedInPostText = `Honored to earn my Verified Campus Impact & Peer-Support Ally credential from Ed-Bridge (${allyCertificate.credentialId}).\n\nOver ${allyCertificate.totalShares} verified broadcasts across WhatsApp, Instagram, Facebook & TikTok helped Makerere students access verified tuition support with identity shielded—and boosted student-owned small businesses hiring peers.\n\nWe rise by lifting others. #Makerere #EdBridge #SocialImpact #EducationAccess #PeerSupport`;

  const handleDownloadPng = () => {
    if (!allyCertificate.unlocked || !previewUrl) return;
    const link = document.createElement("a");
    link.href = previewUrl;
    link.download = `edbridge-ally-certificate-${allyCertificate.credentialId}.png`;
    link.click();
    toast.success("High-res Certificate PNG downloaded!");
  };

  const handleCopyLinkedInCaption = async () => {
    try {
      await navigator.clipboard.writeText(linkedInPostText);
      toast.success("LinkedIn post caption copied!");
    } catch {
      toast.success("Caption ready to paste on LinkedIn");
    }
  };

  const handleNativeShareCert = async () => {
    if (!allyCertificate.unlocked || !certBlob) return;
    try {
      const file = new File(
        [certBlob],
        `edbridge-certificate-${allyCertificate.credentialId}.png`,
        { type: "image/png" },
      );
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: "Ed-Bridge Verified Campus Impact Certificate",
          text: linkedInPostText,
          files: [file],
        });
        toast.success("Certificate shared!");
        return;
      }
    } catch {
      /* fallback below */
    }
    handleDownloadPng();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] max-w-2xl overflow-y-auto bg-card">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Award className="h-5 w-5 text-[#C9A227]" />
            {allyCertificate.unlocked
              ? "Official Verified Campus Ally Certificate"
              : "Earn Your LinkedIn-Ready Impact Certificate"}
          </DialogTitle>
          <DialogDescription>
            {allyCertificate.unlocked
              ? `Credential ID ${allyCertificate.credentialId} · Verified for LinkedIn Licenses & Certifications or portfolio posts.`
              : `Completed ${allyCertificate.totalShares} of ${allyCertificate.requiredForCert} verified shares — ${allyCertificate.remainingSteps} more step${allyCertificate.remainingSteps === 1 ? "" : "s"} left to unlock.`}
          </DialogDescription>
        </DialogHeader>

        {/* Step Milestone Progress Bar */}
        <div className="rounded-2xl border border-border bg-secondary/45 p-3.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-bold text-foreground">
              {allyCertificate.unlocked ? (
                <span className="inline-flex items-center gap-1.5 text-[#018749] dark:text-[#CEF8A6]">
                  <CheckCircle2 className="h-4 w-4" /> Credential Unlocked (
                  {allyCertificate.totalShares} verified broadcasts)
                </span>
              ) : (
                <span>
                  {allyCertificate.totalShares} / {allyCertificate.requiredForCert} Broadcast Steps
                  ·{" "}
                  <strong className="text-primary">
                    {allyCertificate.remainingSteps} more left
                  </strong>
                </span>
              )}
            </span>
            <span className="font-bold text-primary tabular-nums">{pct}%</span>
          </div>

          <div className="mt-2.5 grid grid-cols-10 gap-1">
            {Array.from({ length: allyCertificate.requiredForCert }).map((_, i) => (
              <div
                key={i}
                className={cn(
                  "h-2 rounded-full transition-colors",
                  i < allyCertificate.totalShares ? "bg-primary" : "bg-border dark:bg-white/10",
                )}
              />
            ))}
          </div>

          <p className="mt-2 text-[11px] text-muted-foreground">
            {allyCertificate.unlocked
              ? "Verified across your Impact Passport. Download the high-res PNG or add directly to LinkedIn Certifications."
              : "Broadcast verified shielded aid cards or student small businesses to WhatsApp, Instagram, Facebook, or TikTok to earn steps."}
          </p>
        </div>

        {/* Certificate Specimen / Live Canvas Render */}
        <div className="relative overflow-hidden rounded-2xl border border-border bg-[#FAFBF8] shadow-sm">
          {rendering || !previewUrl ? (
            <div className="flex aspect-[1600/1130] w-full items-center justify-center text-xs text-muted-foreground">
              Rendering high-resolution credential…
            </div>
          ) : (
            <img
              src={previewUrl}
              alt="Ed-Bridge Verified Campus Impact Certificate"
              className="block w-full object-contain"
            />
          )}
          {!allyCertificate.unlocked ? (
            <div className="flex items-center justify-between gap-2 border-t border-border bg-[#132B1F] px-4 py-2.5 text-xs text-[#CEF8A6]">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <Lock className="h-3.5 w-3.5" />
                {allyCertificate.remainingSteps} more broadcast step
                {allyCertificate.remainingSteps === 1 ? "" : "s"} to remove specimen watermark &amp;
                export
              </span>
              <span className="text-[11px] opacity-85">{broadcastShares.length}/10</span>
            </div>
          ) : null}
        </div>

        {/* LinkedIn & Export Actions */}
        {allyCertificate.unlocked ? (
          <div className="space-y-2.5">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <Button onClick={handleDownloadPng} className="h-11 rounded-xl font-bold">
                <Download className="h-4 w-4" /> Download PNG (1600×1130)
              </Button>
              <Button
                variant="outline"
                onClick={() => window.open(linkedInAddCertUrl, "_blank", "noopener,noreferrer")}
                className="h-11 rounded-xl font-bold border-[#0A66C2]/40 text-[#0A66C2] hover:bg-[#0A66C2]/10 dark:text-[#70B5F9]"
              >
                <ExternalLink className="h-4 w-4" /> Add to LinkedIn Profile
              </Button>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <Button
                variant="secondary"
                onClick={handleCopyLinkedInCaption}
                className="h-10 rounded-xl text-xs"
              >
                <Copy className="h-3.5 w-3.5" /> Copy LinkedIn Post Caption
              </Button>
              <Button
                variant="secondary"
                onClick={handleNativeShareCert}
                className="h-10 rounded-xl text-xs"
              >
                <Share2 className="h-3.5 w-3.5" /> Share Credential Image
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2 rounded-xl bg-accent/60 p-3 text-xs text-foreground">
            <Sparkles className="h-4 w-4 shrink-0 text-primary" />
            <span>
              Open any verified request or student small business and tap{" "}
              <strong>Broadcast Card</strong> to complete your remaining{" "}
              <strong>{allyCertificate.remainingSteps}</strong> steps.
            </span>
          </div>
        )}

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
