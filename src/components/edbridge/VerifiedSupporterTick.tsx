import { BadgeCheck, Sparkles } from "lucide-react";
import { ugx } from "@/lib/edbridge/data";

export function VerifiedSupporterTick({
  size = "sm",
  title = "Ed-Bridge Verified Supporter",
}: {
  size?: "xs" | "sm" | "md";
  title?: string;
}) {
  const cls = size === "xs" ? "h-3.5 w-3.5" : size === "md" ? "h-5 w-5" : "h-4 w-4";

  return (
    <span
      className="inline-flex shrink-0 items-center align-middle"
      title={title}
      aria-label={title}
    >
      <BadgeCheck className={`${cls} verified-tick-glow fill-[#38bdf8]/18`} strokeWidth={2.25} />
    </span>
  );
}

export function VerifiedSupporterBanner({
  verified,
  totalDonatedUGX,
  onStartMicroDonation,
}: {
  verified: boolean;
  totalDonatedUGX: number;
  onStartMicroDonation?: () => void;
}) {
  if (verified) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#38bdf8]/30 bg-card px-4 py-3 shadow-[var(--shadow-card)]">
        <div className="flex min-w-0 items-center gap-2.5">
          <VerifiedSupporterTick size="md" />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-foreground">Verified Supporter Tick active</p>
            <p className="text-xs text-muted-foreground">
              {ugx(totalDonatedUGX)} recorded (demo) — your blue tick shows on comments, boosts, and
              your Me profile.
            </p>
          </div>
        </div>
        <span className="shrink-0 text-[11px] font-semibold text-[#38bdf8]">
          Verified demo badge
        </span>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-gradient-to-r from-[#38bdf8]/8 via-card to-primary/8 px-4 py-3 shadow-[var(--shadow-card)]">
      <div className="flex min-w-0 flex-1 items-start gap-2.5 sm:items-center">
        <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#38bdf8]/14 sm:mt-0">
          <VerifiedSupporterTick size="md" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold leading-snug text-foreground">
            Contribute from UGX 1,000 to earn your Ed-Bridge Verified Supporter Tick.
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Shows next to your name across comments, boosts, and your profile (demo payment: no real
            money moved).
          </p>
        </div>
      </div>
      {onStartMicroDonation && (
        <button
          type="button"
          onClick={onStartMicroDonation}
          className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full border border-primary/40 bg-accent px-4 text-xs font-bold text-primary transition-colors hover:bg-primary/20 cursor-pointer"
        >
          <Sparkles className="h-3.5 w-3.5" />
          Try UGX 1,000
        </button>
      )}
    </div>
  );
}
