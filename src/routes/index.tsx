import { useMemo, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, PlusCircle, Store } from "lucide-react";
import { AppShell } from "@/components/edbridge/AppShell";
import {
  BusinessSpotlightPost,
  ScholarshipPost,
  TuitionAppealPost,
} from "@/components/edbridge/FeedPostCards";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { daysUntil } from "@/lib/dates";
import { useEdBridge } from "@/lib/edbridge/store";
import type { Opportunity, SupportRequest } from "@/lib/edbridge/types";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Ed-Bridge — Campus Trust Feed" },
      {
        name: "description",
        content:
          "Verified Makerere tuition appeals, student businesses, and scholarships in one private campus feed.",
      },
    ],
  }),
  component: CampusFeedHome,
});

type FeedFilter = "for-you" | "tuition" | "businesses" | "scholarships";

const FEED_TABS: { id: FeedFilter; label: string }[] = [
  { id: "for-you", label: "For you" },
  { id: "tuition", label: "Tuition" },
  { id: "businesses", label: "Businesses" },
  { id: "scholarships", label: "Scholarships" },
];

type FeedItem =
  | { kind: "request"; id: string; data: SupportRequest }
  | { kind: "business"; id: string; data: Opportunity }
  | { kind: "scholarship"; id: string; data: Opportunity };

function resolveDaysLeft(item: Opportunity): number {
  if (item.deadlineDate) {
    const computed = daysUntil(item.deadlineDate);
    if (Number.isFinite(computed)) return Math.max(0, computed);
  }
  return Math.max(0, item.closesInDays);
}

function CampusFeedHome() {
  const navigate = useNavigate();
  const { requests, opportunities, appliedOpportunities, applyOpportunity } = useEdBridge();

  const [filter, setFilter] = useState<FeedFilter>("for-you");
  const [boostedIds, setBoostedIds] = useState<string[]>([]);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [followedBizIds, setFollowedBizIds] = useState<string[]>([]);
  const [activeStoryId, setActiveStoryId] = useState<string | null>(null);
  const [contactDemoBiz, setContactDemoBiz] = useState<Opportunity | null>(null);

  const verifiedRequests = useMemo(
    () => requests.filter((r) => r.status === "verified" && r.category === "Tuition"),
    [requests],
  );
  const businessPosts = useMemo(
    () => opportunities.filter((o) => o.kind === "Student Business"),
    [opportunities],
  );
  const scholarshipPosts = useMemo(
    () =>
      opportunities
        .filter((o) => o.kind === "Scholarship")
        .slice()
        .sort((a, b) => resolveDaysLeft(a) - resolveDaysLeft(b)),
    [opportunities],
  );

  // Lead with peer-backed Tuition appeals, then weave in Student Businesses and Scholarships
  const feedStream = useMemo<FeedItem[]>(() => {
    if (filter === "tuition") {
      return verifiedRequests.map((r) => ({ kind: "request", id: r.id, data: r }));
    }
    if (filter === "businesses") {
      return businessPosts.map((b) => ({ kind: "business", id: b.id, data: b }));
    }
    if (filter === "scholarships") {
      return scholarshipPosts.map((s) => ({ kind: "scholarship", id: s.id, data: s }));
    }

    const combined: FeedItem[] = [];
    // Open with the first two verified tuition appeals so the pitch narrative lands immediately
    let rIdx = 0;
    while (rIdx < Math.min(2, verifiedRequests.length)) {
      const req = verifiedRequests[rIdx];
      combined.push({ kind: "request", id: req.id, data: req });
      rIdx += 1;
    }

    let bIdx = 0;
    let sIdx = 0;
    while (
      rIdx < verifiedRequests.length ||
      bIdx < businessPosts.length ||
      sIdx < scholarshipPosts.length
    ) {
      if (bIdx < businessPosts.length) {
        const biz = businessPosts[bIdx++];
        combined.push({ kind: "business", id: biz.id, data: biz });
      }
      if (rIdx < verifiedRequests.length) {
        const req = verifiedRequests[rIdx++];
        combined.push({ kind: "request", id: req.id, data: req });
      }
      if (sIdx < scholarshipPosts.length) {
        const sch = scholarshipPosts[sIdx++];
        combined.push({ kind: "scholarship", id: sch.id, data: sch });
      }
    }
    return combined;
  }, [filter, verifiedRequests, businessPosts, scholarshipPosts]);

  const activeStory = useMemo(
    () => businessPosts.find((b) => b.id === activeStoryId) ?? null,
    [businessPosts, activeStoryId],
  );

  const toggleBoost = (id: string, label: string) => {
    setBoostedIds((prev) => {
      const exists = prev.includes(id);
      toast.success(
        exists ? `Removed boost from ${label}` : `Boosted ${label} to your circles (demo)`,
      );
      return exists ? prev.filter((x) => x !== id) : [...prev, id];
    });
  };

  const toggleSave = (id: string) => {
    setSavedIds((prev) => {
      const exists = prev.includes(id);
      toast.info(exists ? "Removed from saved posts" : "Saved to your list");
      return exists ? prev.filter((x) => x !== id) : [...prev, id];
    });
  };

  const toggleFollow = (id: string, title: string) => {
    setFollowedBizIds((prev) => {
      const exists = prev.includes(id);
      toast.success(exists ? `Unfollowed ${title}` : `Following ${title} (demo)`);
      return exists ? prev.filter((x) => x !== id) : [...prev, id];
    });
  };

  return (
    <AppShell>
      <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 lg:py-8">
        {/* Focused editorial masthead aligned to the 3 core priorities */}
        <section className="mb-6 border-b border-border pb-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="max-w-xl">
              <p className="text-xs font-semibold text-[#0B6E4F]">
                Makerere University <span aria-hidden="true">·</span> Peer Student Network
              </p>
              <h1 className="font-display mt-1.5 text-3xl font-extrabold leading-[1.06] tracking-tight text-foreground sm:text-4xl">
                To rise by lifting others.
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
                Students backing fellow students through verified tuition appeals, campus
                businesses, and scholarships.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Button
                onClick={() => navigate({ to: "/student", search: { ask: "1" } })}
                className="min-h-11 px-5 text-xs font-bold"
              >
                <PlusCircle className="h-4 w-4" aria-hidden="true" />
                Post a tuition appeal
              </Button>
              <Button
                variant="outline"
                onClick={() => navigate({ to: "/onboarding" })}
                className="min-h-11 px-5 text-xs font-semibold"
              >
                Join circles
              </Button>
            </div>
          </div>

          {/* Crisp 3-priority summary strip — doubles as quick tab navigation */}
          <div className="mt-6 grid grid-cols-3 divide-x divide-border border-t border-border pt-4">
            {[
              {
                id: "tuition" as const,
                count: verifiedRequests.length,
                label: "Tuition appeals",
                note: "Verified & private",
              },
              {
                id: "businesses" as const,
                count: businessPosts.length,
                label: "Businesses",
                note: "Student-owned",
              },
              {
                id: "scholarships" as const,
                count: scholarshipPosts.length,
                label: "Scholarships",
                note: "Open deadlines",
              },
            ].map((stat) => {
              const active = filter === stat.id;
              return (
                <button
                  key={stat.id}
                  type="button"
                  onClick={() => setFilter(active ? "for-you" : stat.id)}
                  className={cn(
                    "group px-2 text-left transition-colors first:pl-0 last:pr-0 sm:px-5",
                    active ? "text-primary" : "text-foreground",
                  )}
                >
                  <p className="font-display text-xl font-extrabold tabular-nums sm:text-2xl">
                    {stat.count}
                  </p>
                  <p className="text-xs font-semibold group-hover:text-primary">{stat.label}</p>
                  <p className="hidden text-[11px] text-muted-foreground sm:block">{stat.note}</p>
                </button>
              );
            })}
          </div>
        </section>

        {/* Centered, uncluttered Campus Broadcast Feed */}
        <div className="min-w-0 space-y-5">
          {/* Instagram-style campus stories strip */}
          <section
            aria-label="Campus business spotlights"
            className="rounded-2xl border border-border bg-card p-4 shadow-[var(--shadow-card)]"
          >
            <div className="flex items-center justify-between gap-2 pb-3">
              <p className="text-xs font-bold text-foreground">Campus spotlight stories</p>
              <Link
                to="/businesses"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B6E4F] hover:underline"
              >
                All businesses <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            </div>

            <div className="flex gap-4 overflow-x-auto pb-1">
              {businessPosts.map((biz) => {
                const selected = activeStoryId === biz.id;
                return (
                  <button
                    key={biz.id}
                    type="button"
                    onClick={() => setActiveStoryId(selected ? null : biz.id)}
                    className="flex min-w-18 shrink-0 flex-col items-center gap-1.5 text-center"
                  >
                    <span
                      className={cn(
                        "flex h-16 w-16 items-center justify-center rounded-full p-0.5 transition-transform",
                        selected
                          ? "scale-105 bg-gradient-to-tr from-[#132A22] via-[#0B6E4F] to-[#B88B4A]"
                          : "bg-gradient-to-tr from-[#0B6E4F] to-[#C8A97E]",
                      )}
                    >
                      {biz.imageUrl ? (
                        <img
                          src={biz.imageUrl}
                          alt={biz.title}
                          referrerPolicy="no-referrer"
                          className="h-full w-full rounded-full border-2 border-card object-cover"
                        />
                      ) : (
                        <span className="flex h-full w-full items-center justify-center rounded-full border-2 border-card bg-secondary text-[#0B6E4F]">
                          <Store className="h-5 w-5" aria-hidden="true" />
                        </span>
                      )}
                    </span>
                    <span className="max-w-18 truncate text-[11px] font-semibold text-foreground">
                      {biz.title.split(" ")[0]}
                    </span>
                  </button>
                );
              })}
            </div>

            {activeStory ? (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-semibold text-[#0B6E4F]">
                    {activeStory.businessCategory ?? "Student business"} · {activeStory.location}
                  </p>
                  <p className="truncate text-sm font-bold text-foreground">{activeStory.title}</p>
                  <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                    {activeStory.summary}
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setContactDemoBiz(activeStory)}
                  className="min-h-11 shrink-0 text-xs"
                >
                  Message (demo)
                </Button>
              </div>
            ) : null}
          </section>

          {/* Clean interactive feed filter tabs */}
          <div
            role="tablist"
            aria-label="Filter campus feed"
            className="flex items-center gap-1 overflow-x-auto border-b border-border"
          >
            {FEED_TABS.map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => setFilter(tab.id)}
                  className={cn(
                    "relative -mb-px min-h-11 shrink-0 whitespace-nowrap border-b-2 px-4 text-sm font-semibold transition-colors",
                    active
                      ? "border-[#132A22] text-foreground"
                      : "border-transparent text-muted-foreground hover:text-foreground",
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Broadcast Feed Stream */}
          <div className="space-y-5">
            {feedStream.map((entry) => {
              if (entry.kind === "request") {
                return (
                  <TuitionAppealPost
                    key={`req-${entry.id}`}
                    request={entry.data}
                    boosted={boostedIds.includes(entry.id)}
                    saved={savedIds.includes(entry.id)}
                    onBoost={() => toggleBoost(entry.id, entry.data.aliasLabel)}
                    onSave={() => toggleSave(entry.id)}
                  />
                );
              }
              if (entry.kind === "business") {
                return (
                  <BusinessSpotlightPost
                    key={`biz-${entry.id}`}
                    item={entry.data}
                    followed={followedBizIds.includes(entry.id)}
                    boosted={boostedIds.includes(entry.id)}
                    onFollow={() => toggleFollow(entry.id, entry.data.title)}
                    onBoost={() => toggleBoost(entry.id, entry.data.title)}
                    onContactDemo={() => setContactDemoBiz(entry.data)}
                  />
                );
              }
              return (
                <ScholarshipPost
                  key={`sch-${entry.id}`}
                  item={entry.data}
                  applied={appliedOpportunities.includes(entry.id)}
                  onStartChecklist={() => {
                    applyOpportunity(entry.id, entry.data.title);
                    toast.info("Checklist saved. Applying does not guarantee support.");
                  }}
                />
              );
            })}
          </div>
        </div>
      </div>

      {/* In-app demo contact dialog (no wa.me or real phone numbers) */}
      <Dialog
        open={contactDemoBiz !== null}
        onOpenChange={(open) => !open && setContactDemoBiz(null)}
      >
        <DialogContent className="max-w-sm bg-card">
          <DialogHeader>
            <DialogTitle>Message founder (Demo)</DialogTitle>
            <DialogDescription>
              Demo: in the live app this opens a private message with the student founder. No orders
              or payments happen inside Ed-Bridge.
            </DialogDescription>
          </DialogHeader>
          {contactDemoBiz ? (
            <div className="rounded-xl bg-secondary p-3 text-xs">
              <p className="font-bold text-foreground">{contactDemoBiz.title}</p>
              <p className="mt-0.5 text-muted-foreground">{contactDemoBiz.location}</p>
            </div>
          ) : null}
          <DialogFooter>
            <Button type="button" onClick={() => setContactDemoBiz(null)} className="min-h-11">
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
