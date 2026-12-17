import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Award,
  BadgeCheck,
  Briefcase,
  Clock,
  EyeOff,
  GraduationCap,
  Heart,
  Landmark,
  Laptop,
  Lock,
  Megaphone,
  Share2,
} from "lucide-react";
import { AllyCertificateModal } from "@/components/edbridge/AllyCertificateModal";
import { AppShell } from "@/components/edbridge/AppShell";
import { ContributionHeatmap } from "@/components/ContributionHeatmap";
import { TrustScoreRing } from "@/components/TrustScoreRing";
import { SectionHeader } from "@/components/edbridge/pieces";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ugx } from "@/lib/edbridge/data";
import { useEdBridge } from "@/lib/edbridge/store";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export const Route = createFileRoute("/impact")({
  head: () => ({
    meta: [{ title: "Verified Impact Passport — Ed-Bridge" }],
  }),
  component: ImpactPassportScreen,
});

function ImpactPassportScreen() {
  const {
    impact,
    proofItems,
    supporterStreakMonths,
    broadcastShares,
    allyCertificate,
    addProofItem,
  } = useEdBridge();
  const [hidePublicIdentity, setHidePublicIdentity] = useState(true);
  const [showUploadDialog, setShowUploadDialog] = useState(false);
  const [showCertModal, setShowCertModal] = useState(false);

  const [title, setTitle] = useState("");
  const [fileLabel, setFileLabel] = useState("Makerere_Bursar_Receipt.pdf");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  const trustScore = Math.min(99, 82 + impact.length * 2);

  return (
    <AppShell>
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-4 px-4 py-4 sm:px-6 sm:py-6">
        {/* Verified Impact Passport Header */}
        <section className="rounded-[20px] border border-border bg-card p-4 shadow-[var(--shadow-card)] sm:p-5">
          <div className="flex items-center gap-4">
            <TrustScoreRing score={trustScore} size={112} />
            <div className="min-w-0 flex-1">
              <span className="inline-flex rounded-full bg-[#D1FAE5] px-2.5 py-0.5 text-[10px] font-bold text-[#064E3B] dark:bg-[#064E3B]/60 dark:text-[#6EE7B7]">
                VERIFIED IMPACT PASSPORT
              </span>
              <h1 className="mt-1.5 text-base font-extrabold text-foreground sm:text-lg">
                {impact.length} Verified Actions
              </h1>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                {supporterStreakMonths}-month consistency streak · Includes financial, mentorship,
                resource &amp; referral entries.
              </p>
            </div>
          </div>

          <div
            className="mt-3.5 flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5"
            style={{ backgroundColor: "var(--shield-bg)", color: "var(--shield-fg)" }}
          >
            <div className="flex items-center gap-2.5">
              <EyeOff className="h-4 w-4 shrink-0" />
              <div>
                <p className="text-xs font-bold">Private Public-Ledger Mode</p>
                <p className="text-[11px] opacity-80">
                  Show impact counts without exposing your full name publicly
                </p>
              </div>
            </div>
            <input
              type="checkbox"
              checked={hidePublicIdentity}
              onChange={(e) => setHidePublicIdentity(e.target.checked)}
              aria-label="Private Public-Ledger Mode"
              className="h-4.5 w-4.5 shrink-0 accent-primary"
            />
          </div>
        </section>

        {/* LinkedIn-Ready Verified Ally Certificate & Broadcast Tracker */}
        <section className="relative overflow-hidden rounded-3xl border border-[#C9A227]/35 bg-gradient-to-br from-[#132B1F] via-[#173526] to-[#0E2017] p-5 text-white shadow-[var(--shadow-elegant)]">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#CEF8A6] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#132B1F]">
                <Award className="h-3 w-3" /> LinkedIn Impact Credential
              </span>
              <h2 className="font-display mt-2 text-lg font-extrabold text-white sm:text-xl">
                {allyCertificate.unlocked
                  ? "Verified Campus Ally Certificate Unlocked"
                  : `${allyCertificate.totalShares} of ${allyCertificate.requiredForCert} Verified Broadcasts`}
              </h2>
              <p className="mt-1 text-xs text-[#D1E3D8]">
                {allyCertificate.unlocked
                  ? `Credential ID ${allyCertificate.credentialId} — Download PNG or add directly to your LinkedIn Certifications.`
                  : `You are ${allyCertificate.remainingSteps} step${allyCertificate.remainingSteps === 1 ? "" : "s"} away from earning your verified LinkedIn certificate.`}
              </p>
            </div>
            <Button
              onClick={() => setShowCertModal(true)}
              className="shrink-0 rounded-full bg-[#CEF8A6] font-bold text-[#132B1F] hover:bg-white"
            >
              <Award className="h-4 w-4" />
              {allyCertificate.unlocked ? "Open & Post to LinkedIn" : "Preview Certificate"}
            </Button>
          </div>

          <div className="mt-4 grid grid-cols-10 gap-1.5">
            {Array.from({ length: allyCertificate.requiredForCert }).map((_, idx) => (
              <div
                key={idx}
                className={cn(
                  "h-2 rounded-full transition-all",
                  idx < allyCertificate.totalShares ? "bg-[#CEF8A6]" : "bg-white/15",
                )}
              />
            ))}
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#A8F0C4]">
            <span>
              Share verified requests or student businesses to WhatsApp, Instagram, Facebook &amp;
              TikTok
            </span>
            <Link
              to="/explore-support"
              className="inline-flex items-center gap-1 font-bold underline"
            >
              <Share2 className="h-3 w-3" /> Broadcast a cause now
            </Link>
          </div>

          {broadcastShares.length > 0 ? (
            <div className="mt-3.5 space-y-1.5 border-t border-white/15 pt-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#CEF8A6]/80">
                Recent Credited Broadcasts ({broadcastShares.length})
              </p>
              {broadcastShares.slice(0, 3).map((b) => (
                <div
                  key={b.id}
                  className="flex items-center justify-between gap-2 rounded-xl bg-white/8 px-3 py-2 text-xs"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    {b.disclosureMode === "shielded-alias" ? (
                      <Lock className="h-3.5 w-3.5 shrink-0 text-[#CEF8A6]" />
                    ) : (
                      <Megaphone className="h-3.5 w-3.5 shrink-0 text-[#CEF8A6]" />
                    )}
                    <span className="truncate font-medium text-white">{b.targetTitle}</span>
                  </div>
                  <span className="shrink-0 rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-semibold capitalize text-[#CEF8A6]">
                    {b.platform}
                  </span>
                </div>
              ))}
            </div>
          ) : null}
        </section>

        {/* 18-Week Consistency Heatmap */}
        <ContributionHeatmap eventCount={impact.length} />

        {/* Proof of Impact Receipts */}
        <SectionHeader
          title="Proof of Impact Receipts"
          subtitle="Direct bursar & hostel receipts verifying funds reached their goal"
          actionLabel="Upload"
          onActionClick={() => {
            setError(null);
            setShowUploadDialog(true);
          }}
        />

        <div className="space-y-2.5">
          {proofItems.map((proof) => (
            <div
              key={proof.id}
              className="flex items-center gap-3 rounded-[14px] border border-border bg-card p-3.5 shadow-[var(--shadow-card)]"
            >
              <span
                className={cn(
                  "flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px]",
                  proof.verified
                    ? "bg-[#D1FAE5] text-[#064E3B] dark:bg-[#064E3B]/55 dark:text-[#6EE7B7]"
                    : "bg-[#FEF3C7] text-[#78350F] dark:bg-[#78350F]/45 dark:text-[#FCD34D]",
                )}
              >
                {proof.verified ? (
                  <BadgeCheck className="h-4.5 w-4.5" />
                ) : (
                  <Clock className="h-4.5 w-4.5" />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-foreground">{proof.title}</p>
                <p className="text-[11px] text-muted-foreground">
                  {proof.studentName} · {proof.fileLabel}
                </p>
                {proof.amountVerified ? (
                  <p className="text-[11px] font-bold text-primary">
                    Settled: {ugx(proof.amountVerified)}
                  </p>
                ) : null}
                {proof.note ? (
                  <p className="text-[11px] text-muted-foreground">{proof.note}</p>
                ) : null}
              </div>
            </div>
          ))}
        </div>

        {/* Chronological Impact Ledger */}
        <SectionHeader
          title="Impact Activity Ledger"
          subtitle="Chronological log across your circles"
        />

        <div className="space-y-2.5">
          {impact.map((event) => {
            const Icon =
              event.type === "financial"
                ? Landmark
                : event.type === "mentorship"
                  ? GraduationCap
                  : event.type === "resource"
                    ? Laptop
                    : event.type === "opportunity"
                      ? Briefcase
                      : Heart;
            return (
              <div
                key={event.id}
                className="flex items-center gap-3 rounded-[14px] border border-border bg-card p-3.5 shadow-[var(--shadow-card)]"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-primary/15 text-primary">
                  <Icon className="h-4.5 w-4.5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-foreground">{event.label}</p>
                  <p className="text-xs text-muted-foreground">
                    {hidePublicIdentity && event.privacy === "public"
                      ? `${event.detail} · Identity Shielded`
                      : event.detail}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-[10px] text-muted-foreground">{event.date}</p>
                  <p className="text-[10px] font-semibold capitalize text-primary">
                    {event.privacy}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Upload Proof Dialog */}
      <Dialog open={showUploadDialog} onOpenChange={setShowUploadDialog}>
        <DialogContent className="max-w-md bg-card">
          <DialogHeader>
            <DialogTitle>Upload Proof of Impact</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <input
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setError(null);
              }}
              placeholder="Receipt or Milestone Title (e.g., Semester 2 Exam Permit Cleared)"
              className="h-10 w-full rounded-xl border border-border bg-background px-3 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
            />
            <input
              type="text"
              value={fileLabel}
              onChange={(e) => setFileLabel(e.target.value)}
              placeholder="Document Filename"
              className="h-10 w-full rounded-xl border border-border bg-background px-3 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
            />
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Note for Supporters (optional)"
              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
            />
            {error ? <p className="text-xs font-semibold text-destructive">{error}</p> : null}
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setShowUploadDialog(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                if (title.trim().length < 4) {
                  setError("Enter a descriptive title.");
                  return;
                }
                addProofItem(
                  "fee_receipt",
                  title.trim(),
                  fileLabel.trim() || "Receipt.pdf",
                  note.trim() || undefined,
                );
                setTitle("");
                setNote("");
                setShowUploadDialog(false);
                toast.success("Proof uploaded and queued for verification");
              }}
            >
              Submit Proof
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <AllyCertificateModal open={showCertModal} onOpenChange={setShowCertModal} />
    </AppShell>
  );
}
