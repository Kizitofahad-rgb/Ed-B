import { useEffect, useMemo, useState } from "react";
import {
  Award,
  Check,
  Copy,
  Download,
  EyeOff,
  Globe,
  Lock,
  Megaphone,
  Share2,
  Sparkles,
  Store,
  Users,
} from "lucide-react";
import { AllyCertificateModal } from "@/components/edbridge/AllyCertificateModal";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { renderBroadcastCardDataUrl, type CardStudioTarget } from "@/lib/edbridge/canvasStudio";
import { DISBURSEMENT_META, peopleById, ugx } from "@/lib/edbridge/data";
import { useEdBridge } from "@/lib/edbridge/store";
import type { BroadcastCardFormat, BroadcastPlatform, DisclosureLevel } from "@/lib/edbridge/types";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export function ShieldedBroadcastStudioDialog({
  open,
  onOpenChange,
  target,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  target: CardStudioTarget | null;
}) {
  const { allyCertificate, recordBroadcastShare } = useEdBridge();
  const [format, setFormat] = useState<BroadcastCardFormat>("story-9x16");
  const [previewUrl, setPreviewUrl] = useState<string>("");
  const [cardBlob, setCardBlob] = useState<Blob | null>(null);
  const [rendering, setRendering] = useState(false);
  const [sharedPlatforms, setSharedPlatforms] = useState<Record<string, boolean>>({});
  const [showCertModal, setShowCertModal] = useState(false);

  const targetMeta = useMemo(() => {
    if (!target) return null;
    if (target.kind === "support-request") {
      const req = target.request;
      const person = peopleById[req.personId];
      const disclosure: DisclosureLevel = req.disclosureLevel;
      const isShielded = disclosure === "shielded-alias";
      const displayName = isShielded ? req.aliasLabel : (person?.name ?? req.aliasLabel);
      const origin =
        typeof window !== "undefined" ? window.location.origin : "https://edbridge.mak";
      const shareUrl = `${origin}/support/${req.id}`;
      const caption = isShielded
        ? `Verified Makerere student (${req.aliasLabel}) needs ${req.category.toLowerCase()} support: "${req.title}". Planned recipient: ${DISBURSEMENT_META[req.disbursementMode].badge} — identity shielded from classmates. Help directly here: ${shareUrl} #EdBridge #Makerere`
        : `${displayName} is verified on Ed-Bridge for ${req.category.toLowerCase()}: "${req.title}". Planned recipient: ${DISBURSEMENT_META[req.disbursementMode].badge}. Verify & support here: ${shareUrl} #EdBridge #Makerere`;

      return {
        id: req.id,
        kind: "support-request" as const,
        title: req.title,
        disclosureMode: disclosure,
        shareUrl,
        caption,
        fileSlug: `edbridge-${req.id}-${format}.png`,
      };
    }

    const biz = target.business;
    const origin = typeof window !== "undefined" ? window.location.origin : "https://edbridge.mak";
    const shareUrl = `${origin}/opportunities`;
    const caption = `Support a Makerere student business: ${biz.title} (${biz.compensation} · ${biz.location})${
      biz.hiringStudents ? " — actively hiring peers!" : ""
    }. Order or boost on Ed-Bridge: ${shareUrl} #EdBridge #MakerereFounders`;

    return {
      id: biz.id,
      kind: "student-business" as const,
      title: biz.title,
      disclosureMode: "business-spotlight" as const,
      shareUrl,
      caption,
      fileSlug: `edbridge-venture-${biz.id}-${format}.png`,
    };
  }, [target, format]);

  useEffect(() => {
    if (!open || !target) return;
    let active = true;
    setRendering(true);
    renderBroadcastCardDataUrl(target, format)
      .then((res) => {
        if (!active) return;
        setPreviewUrl(res.dataUrl);
        setCardBlob(res.blob);
      })
      .finally(() => {
        if (active) setRendering(false);
      });
    return () => {
      active = false;
    };
  }, [open, target, format]);

  useEffect(() => {
    if (!open) setSharedPlatforms({});
  }, [open]);

  if (!target || !targetMeta) return null;

  const downloadImage = () => {
    if (!previewUrl) return;
    const link = document.createElement("a");
    link.href = previewUrl;
    link.download = targetMeta.fileSlug;
    link.click();
  };

  const triggerBroadcast = async (platform: BroadcastPlatform) => {
    // Copy caption to clipboard cleanly
    try {
      await navigator.clipboard.writeText(targetMeta.caption);
    } catch {
      /* ignore clipboard denial */
    }

    // Platform dispatch (demo-safe: no external wa.me navigation)
    if (platform === "whatsapp") {
      downloadImage();
      toast.info(
        "Demo: card PNG & caption copied. In production this shares directly to WhatsApp.",
      );
    } else if (platform === "facebook") {
      downloadImage();
      const fbUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
        targetMeta.shareUrl,
      )}&quote=${encodeURIComponent(targetMeta.caption)}`;
      window.open(fbUrl, "_blank", "noopener,noreferrer");
    } else if (platform === "instagram" || platform === "tiktok" || platform === "native") {
      let sharedViaOs = false;
      if (cardBlob && navigator.share) {
        try {
          const file = new File([cardBlob], targetMeta.fileSlug, { type: "image/png" });
          if (navigator.canShare && navigator.canShare({ files: [file] })) {
            await navigator.share({
              title: targetMeta.title,
              text: targetMeta.caption,
              files: [file],
            });
            sharedViaOs = true;
          }
        } catch {
          sharedViaOs = false;
        }
      }
      if (!sharedViaOs) {
        downloadImage();
      }
    }

    // Credit share step once per platform inside this studio session (or always on fresh platform)
    const key = `${targetMeta.id}:${platform}`;
    if (!sharedPlatforms[key]) {
      const res = recordBroadcastShare({
        targetId: targetMeta.id,
        targetKind: targetMeta.kind,
        targetTitle: targetMeta.title,
        platform,
        disclosureMode: targetMeta.disclosureMode,
        cardFormat: format,
      });
      setSharedPlatforms((prev) => ({ ...prev, [key]: true }));

      if (res.newlyUnlocked) {
        toast.success("10/10 Verified Broadcasts complete! Your LinkedIn Certificate is unlocked!");
      } else if (res.remainingSteps > 0) {
        toast.success(
          `Broadcast credited (${res.totalShares}/10) — ${res.remainingSteps} more step${
            res.remainingSteps === 1 ? "" : "s"
          } to your LinkedIn Certificate!`,
        );
      } else {
        toast.success(`Broadcast credited (${res.totalShares} total impact shares)`);
      }
    } else {
      toast.success("Card downloaded & caption copied again");
    }
  };

  const disclosureMode = targetMeta.disclosureMode;

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-h-[92vh] max-w-2xl overflow-y-auto bg-card">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Megaphone className="h-5 w-5 text-primary" />
              Shielded Broadcast Studio
            </DialogTitle>
            <DialogDescription>
              Turn WhatsApp, Instagram, Facebook &amp; TikTok into verified distribution — while
              honoring the student’s exact identity choice.
            </DialogDescription>
          </DialogHeader>

          {/* Privacy Mode Indicator (Honoring Student Choice) */}
          {disclosureMode === "shielded-alias" ? (
            <div className="flex items-start gap-2.5 rounded-2xl border border-[#02A95C]/30 bg-[#132B1F] p-3 text-xs text-white">
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#CEF8A6]" />
              <div>
                <p className="font-bold text-[#CEF8A6]">
                  Shielded Alias Active — Face &amp; Name Protected
                </p>
                <p className="mt-0.5 text-[11px] text-white/80">
                  This student requested full campus privacy. The generated card removes their photo
                  and name so you can post safely on WhatsApp Status, Instagram, or TikTok.
                </p>
              </div>
            </div>
          ) : disclosureMode === "circle-trusted" ? (
            <div className="flex items-start gap-2.5 rounded-2xl border border-[#F59E0B]/35 bg-[#FEF3C7]/60 p-3 text-xs text-[#78350F] dark:bg-[#78350F]/30 dark:text-[#FCD34D]">
              <Users className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="font-bold">
                  Circle Trusted Mode — Share Inside Alumni &amp; Circle Groups
                </p>
                <p className="mt-0.5 text-[11px] opacity-90">
                  Student consented to share their name within verified alumni/hall circles rather
                  than public feeds.
                </p>
              </div>
            </div>
          ) : disclosureMode === "public-verified" ? (
            <div className="flex items-start gap-2.5 rounded-2xl border border-primary/30 bg-[#E8F8EE] p-3 text-xs text-[#132B1F] dark:bg-[#183628] dark:text-[#CEF8A6]">
              <Globe className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <div>
                <p className="font-bold">Public Verified Mode — Student Opted to Be Identified</p>
                <p className="mt-0.5 text-[11px] opacity-90">
                  Includes verified student portrait, name, and verified request link for open
                  sharing.
                </p>
              </div>
            </div>
          ) : (
            <div className="flex items-start gap-2.5 rounded-2xl border border-primary/30 bg-[#E8F8EE] p-3 text-xs text-[#132B1F] dark:bg-[#183628] dark:text-[#CEF8A6]">
              <Store className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <div>
                <p className="font-bold">Student Small Business Spotlight</p>
                <p className="mt-0.5 text-[11px] opacity-90">
                  Designed for WhatsApp Status, IG Stories &amp; TikTok to bring campus orders and
                  peer-hiring connections directly to this founder.
                </p>
              </div>
            </div>
          )}

          {/* Ally Certificate Progress Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-secondary/45 px-3.5 py-2.5 text-xs">
            <div className="flex items-center gap-2">
              <Award className="h-4.5 w-4.5 shrink-0 text-[#C9A227]" />
              <div>
                <p className="font-bold text-foreground">
                  {allyCertificate.unlocked
                    ? `LinkedIn Certificate Unlocked (${allyCertificate.totalShares} verified shares)`
                    : `${allyCertificate.totalShares} of ${allyCertificate.requiredForCert} shares · ${allyCertificate.remainingSteps} more steps to LinkedIn Certificate`}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowCertModal(true)}
              className="font-bold text-primary hover:underline"
            >
              {allyCertificate.unlocked ? "Open Certificate →" : "Preview Certificate →"}
            </button>
          </div>

          {/* Main 2-column Preview + Broadcast Controls */}
          <div className="grid gap-4 sm:grid-cols-[0.92fr_1.08fr]">
            {/* Visual Card Preview */}
            <div className="flex flex-col items-center gap-2.5">
              <div className="inline-flex rounded-full border border-border bg-secondary p-1 text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => setFormat("story-9x16")}
                  className={cn(
                    "rounded-full px-3 py-1 transition-colors",
                    format === "story-9x16"
                      ? "bg-card text-foreground shadow-xs"
                      : "text-muted-foreground",
                  )}
                >
                  9:16 Story / TikTok
                </button>
                <button
                  type="button"
                  onClick={() => setFormat("square-1x1")}
                  className={cn(
                    "rounded-full px-3 py-1 transition-colors",
                    format === "square-1x1"
                      ? "bg-card text-foreground shadow-xs"
                      : "text-muted-foreground",
                  )}
                >
                  1:1 Group / Feed
                </button>
              </div>

              <div
                className={cn(
                  "relative w-full overflow-hidden rounded-2xl border border-border bg-[#0E2017] shadow-[var(--shadow-card)]",
                  format === "story-9x16"
                    ? "max-w-[230px] aspect-[9/16]"
                    : "max-w-[280px] aspect-square",
                )}
              >
                {rendering || !previewUrl ? (
                  <div className="flex h-full w-full items-center justify-center text-xs text-[#CEF8A6]">
                    Generating verified card…
                  </div>
                ) : (
                  <img
                    src={previewUrl}
                    alt="Generated Ed-Bridge shareable card"
                    className="h-full w-full object-cover"
                  />
                )}
              </div>
            </div>

            {/* 1-Tap Channel Dispatch Buttons */}
            <div className="flex flex-col justify-between gap-3">
              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Broadcast &amp; Earn Certificate Steps
                </p>

                <div className="grid grid-cols-1 gap-2">
                  <Button
                    onClick={() => triggerBroadcast("whatsapp")}
                    className="h-11 justify-between rounded-xl bg-[#02A95C] px-4 text-xs font-bold text-white hover:bg-[#018749]"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Share2 className="h-4 w-4" />
                      Share to WhatsApp / Status
                    </span>
                    {sharedPlatforms[`${targetMeta.id}:whatsapp`] ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      <span className="text-[10px] opacity-90">+1 Step</span>
                    )}
                  </Button>

                  <Button
                    variant="outline"
                    onClick={() => triggerBroadcast("instagram")}
                    className="h-11 justify-between rounded-xl px-4 text-xs font-semibold"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-[#E1306C]" />
                      Post to Instagram Story
                    </span>
                    {sharedPlatforms[`${targetMeta.id}:instagram`] ? (
                      <Check className="h-4 w-4 text-primary" />
                    ) : (
                      <span className="text-[10px] text-muted-foreground">+1 Step</span>
                    )}
                  </Button>

                  <Button
                    variant="outline"
                    onClick={() => triggerBroadcast("tiktok")}
                    className="h-11 justify-between rounded-xl px-4 text-xs font-semibold"
                  >
                    <span className="inline-flex items-center gap-2">
                      <EyeOff className="h-4 w-4 text-foreground" />
                      Export for TikTok Video / Bio
                    </span>
                    {sharedPlatforms[`${targetMeta.id}:tiktok`] ? (
                      <Check className="h-4 w-4 text-primary" />
                    ) : (
                      <span className="text-[10px] text-muted-foreground">+1 Step</span>
                    )}
                  </Button>

                  <Button
                    variant="outline"
                    onClick={() => triggerBroadcast("facebook")}
                    className="h-11 justify-between rounded-xl px-4 text-xs font-semibold"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Globe className="h-4 w-4 text-[#1877F2]" />
                      Share to Facebook Alumni Group
                    </span>
                    {sharedPlatforms[`${targetMeta.id}:facebook`] ? (
                      <Check className="h-4 w-4 text-primary" />
                    ) : (
                      <span className="text-[10px] text-muted-foreground">+1 Step</span>
                    )}
                  </Button>
                </div>
              </div>

              {/* Ready-to-Paste Caption & Raw Download */}
              <div className="space-y-2 rounded-2xl border border-border bg-secondary/40 p-3">
                <p className="text-[11px] font-bold text-foreground">Verified Caption Preview</p>
                <p className="line-clamp-3 text-[11px] leading-relaxed text-muted-foreground">
                  {targetMeta.caption}
                </p>
                <div className="flex gap-2 pt-1">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => triggerBroadcast("copy-link")}
                    className="h-9 flex-1 rounded-xl text-[11px]"
                  >
                    <Copy className="h-3.5 w-3.5" /> Copy Caption &amp; Link
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      downloadImage();
                      toast.success("Card PNG downloaded!");
                    }}
                    className="h-9 rounded-xl text-[11px]"
                  >
                    <Download className="h-3.5 w-3.5" /> PNG
                  </Button>
                </div>
              </div>
            </div>
          </div>

          <DialogFooter className="flex-wrap justify-between gap-2 sm:justify-between">
            <span className="text-[11px] text-muted-foreground">
              {target.kind === "support-request" && target.request.amountNeeded
                ? `Target: ${ugx(target.request.amountNeeded)} · ${DISBURSEMENT_META[target.request.disbursementMode].badge}`
                : "Verified on Ed-Bridge · Makerere University"}
            </span>
            <Button variant="ghost" onClick={() => onOpenChange(false)}>
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AllyCertificateModal open={showCertModal} onOpenChange={setShowCertModal} />
    </>
  );
}
