import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { CheckCircle2, Clock, Handshake, ShieldCheck, Smartphone, X } from "lucide-react";
import { displayMatchingSponsor, ugx } from "@/lib/edbridge/data";
import type { SupportRequest } from "@/lib/edbridge/types";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

type StoryGroup = {
  id: "urgent" | "match" | "cleared";
  label: string;
  shortLabel: string;
  subtitle: string;
  ringClass: string;
  accentText: string;
  items: SupportRequest[];
};

export function StoriesStrip({
  requests,
  onSupportRequest,
}: {
  requests: SupportRequest[];
  onSupportRequest: (req: SupportRequest) => void;
}) {
  const [activeStoryId, setActiveStoryId] = useState<StoryGroup["id"] | null>(null);
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);

  const stories = useMemo<StoryGroup[]>(() => {
    const tuition = requests.filter((r) => r.category === "Tuition" && r.status === "verified");
    const urgent = tuition.filter((r) => r.fundingStatus === "open" && r.deadlineDays <= 3);
    const match = tuition.filter((r) => Boolean(r.matchingSponsor));
    const cleared = tuition.filter(
      (r) => r.fundingStatus === "goal_reached" || r.fundingStatus === "settled",
    );

    return [
      {
        id: "urgent",
        label: "Urgent <48h",
        shortLabel: "Exam Deadlines",
        subtitle: "Verified exam permits closing in under 48 hours",
        ringClass: "story-ring-urgent",
        accentText: "text-[#B45309]",
        items: urgent.length > 0 ? urgent : tuition.slice(0, 1),
      },
      {
        id: "match",
        label: "1:1 Match",
        shortLabel: "Alumni Pools",
        subtitle: "Alumni pools matching eligible gifts 1:1 (demo)",
        ringClass: "story-ring-match",
        accentText: "text-[#C84B10]",
        items: match.length > 0 ? match : tuition.slice(0, 1),
      },
      {
        id: "cleared",
        label: "Cleared",
        shortLabel: "Goal Reached",
        subtitle: "Recently cleared tuition appeals & milestone updates",
        ringClass: "story-ring-cleared",
        accentText: "text-[#0284C7]",
        items: cleared.length > 0 ? cleared : tuition.slice(-1),
      },
    ];
  }, [requests]);

  const activeGroup = stories.find((s) => s.id === activeStoryId) ?? null;
  const activeItem = activeGroup?.items[activeSlideIndex] ?? activeGroup?.items[0] ?? null;

  const openStory = (id: StoryGroup["id"]) => {
    setActiveStoryId(id);
    setActiveSlideIndex(0);
  };

  return (
    <>
      <section
        aria-label="Campus tuition highlights"
        className="rounded-2xl border border-border bg-card px-4 py-4 shadow-[var(--shadow-card)] sm:px-5"
      >
        <div className="mb-3.5 flex items-center justify-between">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            Campus Highlights
          </p>
          <span className="text-[11px] text-muted-foreground">Tap to preview</span>
        </div>

        <div className="flex items-start gap-5 overflow-x-auto pb-1.5 sm:gap-7">
          {stories.map((story) => {
            const first = story.items[0];
            const thumb = first?.displayPhotoUrl;
            const icon =
              story.id === "urgent" ? (
                <Clock className="h-6 w-6 text-[#D97706]" />
              ) : story.id === "match" ? (
                <Handshake className="h-6 w-6 text-primary" />
              ) : (
                <CheckCircle2 className="h-6 w-6 text-[#0284C7]" />
              );

            return (
              <button
                key={story.id}
                type="button"
                onClick={() => openStory(story.id)}
                className="group flex min-w-[78px] shrink-0 flex-col items-center gap-1.5 text-center focus:outline-none cursor-pointer"
              >
                <span
                  className={`relative flex h-16 w-16 items-center justify-center rounded-full p-[3px] transition-transform duration-150 group-hover:scale-[1.03] group-active:scale-95 ${story.ringClass}`}
                >
                  <span className="flex h-full w-full items-center justify-center overflow-hidden rounded-full border-2 border-card bg-secondary">
                    {thumb ? (
                      <img
                        src={thumb}
                        alt={story.shortLabel}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover object-top"
                      />
                    ) : (
                      icon
                    )}
                  </span>
                  <span
                    className="absolute -bottom-0.5 -right-0.5 flex h-5 min-w-[20px] items-center justify-center rounded-full border border-card bg-primary px-1 text-[10px] font-extrabold text-primary-foreground tabular-nums"
                    aria-hidden="true"
                  >
                    {story.items.length}
                  </span>
                </span>
                <span className={`text-xs font-semibold leading-tight ${story.accentText}`}>
                  {story.label}
                </span>
                <span className="text-[11px] leading-tight text-muted-foreground">
                  {story.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <Dialog
        open={Boolean(activeGroup && activeItem)}
        onOpenChange={(o) => !o && setActiveStoryId(null)}
      >
        <DialogContent className="max-w-md overflow-hidden rounded-3xl border-border bg-card p-0">
          {activeGroup && activeItem && (
            <div>
              {/* Top progress bars */}
              <div className="border-b border-border bg-gradient-to-br from-[#FFF7F1] via-[#FFFFFF] to-[#FCECE2] px-4 pb-3 pt-3 text-foreground">
                <div className="mb-3 flex gap-1.5">
                  {activeGroup.items.map((item, idx) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveSlideIndex(idx)}
                      aria-label={`View slide ${idx + 1}`}
                      className="h-1 flex-1 overflow-hidden rounded-full bg-[#1A1715]/12 cursor-pointer"
                    >
                      <span
                        className={`block h-full rounded-full bg-primary transition-all ${
                          idx <= activeSlideIndex ? "w-full" : "w-0"
                        }`}
                      />
                    </button>
                  ))}
                </div>
                <DialogHeader className="flex flex-row items-center justify-between space-y-0 text-left">
                  <div>
                    <DialogTitle className="text-sm font-semibold text-[#1A1715]">
                      {activeGroup.shortLabel}
                    </DialogTitle>
                    <p className="text-[11px] text-[#6B625A]">{activeGroup.subtitle}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveStoryId(null)}
                    aria-label="Close highlight"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#1A1715]/8 text-[#1A1715] hover:bg-[#1A1715]/14 cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </DialogHeader>
              </div>

              {/* Story Body */}
              <div className="space-y-4 p-5">
                {activeItem.displayPhotoUrl ? (
                  <div className="relative h-52 overflow-hidden rounded-2xl border border-border bg-muted">
                    <img
                      src={activeItem.displayPhotoUrl}
                      alt={`Opt-in photo shared by ${activeItem.aliasLabel}`}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover object-top"
                    />
                    <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 rounded-full border border-white/30 bg-white/92 px-2.5 py-1 text-[11px] font-semibold text-[#1A1715] shadow-xs backdrop-blur-sm">
                      <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                      Verified Fee Slip
                    </span>
                  </div>
                ) : (
                  <div className="flex items-center gap-3 rounded-2xl border border-border bg-secondary p-4">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                      <ShieldCheck className="h-6 w-6" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-foreground">
                        {activeItem.aliasLabel}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Identity protected · Fee slip verified privately by Ed-Bridge
                      </p>
                    </div>
                  </div>
                )}

                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                    <span className="font-semibold text-foreground">{activeItem.aliasLabel}</span>
                    <span className="tabular-nums">
                      {activeItem.deadlineDays <= 2
                        ? "Under 48h left"
                        : `${activeItem.deadlineDays}d left`}
                    </span>
                  </div>
                  <h3 className="mt-1.5 font-display text-lg font-bold leading-snug text-foreground">
                    {activeItem.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                    {activeItem.need}
                  </p>
                  {activeItem.matchingSponsor && (
                    <p className="mt-2.5 rounded-xl bg-accent px-3 py-2 text-xs font-medium text-foreground">
                      1:1 Match Pool: {displayMatchingSponsor(activeItem)}
                    </p>
                  )}
                </div>

                {/* Progress summary */}
                {(() => {
                  const goal = activeItem.goalUGX ?? activeItem.amountNeeded ?? 0;
                  const raised = activeItem.raisedUGX ?? activeItem.amountRaised ?? 0;
                  const pct = goal > 0 ? Math.min(100, Math.round((raised * 100) / goal)) : 0;
                  const remaining = Math.max(0, goal - raised);
                  return (
                    <div className="rounded-xl border border-border bg-secondary p-3">
                      <div className="flex items-baseline justify-between gap-2 text-xs tabular-nums">
                        <span className="font-bold text-foreground">{ugx(raised)} raised</span>
                        <span className="text-muted-foreground">Goal {ugx(goal)}</span>
                      </div>
                      <div className="mt-2 h-2 overflow-hidden rounded-full bg-secondary">
                        <div
                          className="h-full rounded-full bg-brand transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <p className="mt-1.5 text-[11px] text-muted-foreground">
                        {remaining === 0
                          ? "Goal reached — extra funds follow our disclosed surplus policy."
                          : `${ugx(remaining)} remaining · ${activeItem.supporters} supporters`}
                      </p>
                    </div>
                  );
                })()}

                <p className="text-[11px] text-muted-foreground">
                  Demo preview: aid is never guaranteed and payments are simulated.
                </p>

                <div className="flex gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      const target = activeItem;
                      setActiveStoryId(null);
                      onSupportRequest(target);
                    }}
                    className="btn-glow-green inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold cursor-pointer"
                  >
                    <Smartphone className="h-4 w-4" />
                    Support via MoMo
                  </button>
                  <Link
                    to="/support/$id"
                    params={{ id: activeItem.id }}
                    onClick={() => setActiveStoryId(null)}
                    className="inline-flex min-h-[46px] items-center justify-center rounded-xl border border-border px-4 text-sm font-semibold text-foreground transition-colors hover:bg-secondary"
                  >
                    Details
                  </Link>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
