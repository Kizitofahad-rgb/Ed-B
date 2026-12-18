import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Bell,
  Briefcase,
  CheckCircle2,
  Clock,
  Heart,
  HeartHandshake,
  Lock,
  Megaphone,
  MessageCircle,
  School,
  Sparkles,
  Star,
  UserRoundCheck,
} from "lucide-react";
import { AppShell, PageHeader } from "@/components/edbridge/AppShell";
import { Progress, ShieldedIdentityBadge, UserAvatar } from "@/components/edbridge/pieces";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { daysUntil, deadlineProgress } from "@/lib/dates";
import {
  PAYOUT_RECIPIENT_TITLE,
  communitiesById,
  displayPartnerName,
  peopleById,
  ugx,
} from "@/lib/edbridge/data";
import { useEdBridge } from "@/lib/edbridge/store";
import type { Opportunity, SupportRequest } from "@/lib/edbridge/types";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export const Route = createFileRoute("/home")({
  head: () => ({ meta: [{ title: "My Circle Feed · Ed-Bridge" }] }),
  component: HomeFeedPage,
});

type FeedFilter = "all" | "support" | "businesses" | "scholarships";

const FILTERS: { id: FeedFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "support", label: "Support" },
  { id: "businesses", label: "Businesses" },
  { id: "scholarships", label: "Scholarships" },
];

function resolveDaysLeft(item: Opportunity): number {
  if (item.deadlineDate) {
    const computed = daysUntil(item.deadlineDate);
    if (Number.isFinite(computed)) return Math.max(0, computed);
  }
  return Math.max(0, item.closesInDays);
}

function HomeFeedPage() {
  const {
    requests,
    opportunities,
    notifications,
    joinedCommunities,
    appliedOpportunities,
    applyOpportunity,
  } = useEdBridge();

  const [filter, setFilter] = useState<FeedFilter>("all");
  const [followedBiz, setFollowedBiz] = useState<string[]>([]);
  const [activeStoryId, setActiveStoryId] = useState<string | null>(null);
  const [contactDemoBiz, setContactDemoBiz] = useState<Opportunity | null>(null);

  const unreadCount = useMemo(() => notifications.filter((n) => !n.read).length, [notifications]);

  const verifiedRequests = useMemo(
    () => requests.filter((r) => r.status === "verified"),
    [requests],
  );

  const businessItems = useMemo(
    () => opportunities.filter((o) => o.kind === "Student Business"),
    [opportunities],
  );

  const scholarshipItems = useMemo(
    () =>
      opportunities
        .filter((o) => o.kind === "Scholarship" || o.kind === "Training" || o.kind === "Mentorship")
        .slice()
        .sort((a, b) => resolveDaysLeft(a) - resolveDaysLeft(b)),
    [opportunities],
  );

  // Top 3 relevant items for "For you today" across the 3 pillars
  const forYouToday = useMemo(() => {
    const topScholarship = scholarshipItems[0];
    const topRequest =
      verifiedRequests.find((r) => r.fundingStatus === "open" && r.goalUGX > 0) ??
      verifiedRequests[0];
    const topBusiness = businessItems[0];

    const items: {
      id: string;
      pillar: string;
      title: string;
      meta: string;
      to: string;
      params?: Record<string, string>;
      urgent?: boolean;
    }[] = [];

    if (topScholarship) {
      const daysLeft = resolveDaysLeft(topScholarship);
      items.push({
        id: `today-sch-${topScholarship.id}`,
        pillar: "Scholarship",
        title: topScholarship.title,
        meta: daysLeft <= 14 ? `Closing soon · ${daysLeft}d left` : `${daysLeft}d left`,
        to: "/scholarships",
        urgent: daysLeft <= 14,
      });
    }
    if (topRequest) {
      items.push({
        id: `today-req-${topRequest.id}`,
        pillar: "Circle Support",
        title: topRequest.title,
        meta:
          topRequest.goalUGX > 0
            ? `${ugx(topRequest.raisedUGX)} of ${ugx(topRequest.goalUGX)}`
            : `${topRequest.supporters} supporters`,
        to: "/support/$id",
        params: { id: topRequest.id },
      });
    }
    if (topBusiness) {
      items.push({
        id: `today-biz-${topBusiness.id}`,
        pillar: "Student Business",
        title: topBusiness.title,
        meta: `${topBusiness.location} · ${topBusiness.patronsCount ?? 1} supporters`,
        to: "/businesses",
      });
    }
    return items;
  }, [scholarshipItems, verifiedRequests, businessItems]);

  const activeStory = useMemo(
    () => businessItems.find((b) => b.id === activeStoryId) ?? null,
    [businessItems, activeStoryId],
  );

  const toggleFollow = (bizId: string, title: string) => {
    setFollowedBiz((prev) => {
      const exists = prev.includes(bizId);
      const next = exists ? prev.filter((x) => x !== bizId) : [...prev, bizId];
      toast.success(exists ? `Unfollowed ${title}` : `Following ${title} in demo`);
      return next;
    });
  };

  return (
    <AppShell>
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-4 py-6 sm:px-6 lg:px-8">
        <PageHeader
          eyebrow="MY CIRCLE FEED"
          title="For you today"
          subtitle={`${joinedCommunities.map((id) => communitiesById[id]?.short ?? id).join(" · ")} — verified requests, student businesses, and closing opportunities.`}
          action={
            <Link
              to="/notifications"
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-card px-4 text-xs font-semibold text-foreground shadow-xs transition-colors hover:bg-secondary"
            >
              <Bell className="h-4 w-4 text-primary" />
              <span>Reminders</span>
              {unreadCount > 0 ? (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-bold text-primary-foreground">
                  {unreadCount}
                </span>
              ) : null}
            </Link>
          }
        />

        {/* Top "For you today" 3-pillar summary strip */}
        <section aria-label="For you today highlights" className="grid gap-3 md:grid-cols-3">
          {forYouToday.map((item) => (
            <Link
              key={item.id}
              to={item.to}
              params={item.params}
              className="group flex min-h-24 flex-col justify-between rounded-2xl border border-border bg-card p-4 shadow-[var(--shadow-card)] transition-all hover:border-primary/45"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#E8F8EE] px-2.5 py-0.5 text-[11px] font-bold text-[#018749] dark:bg-[#183628] dark:text-[#CEF8A6]">
                  <Sparkles className="h-3 w-3" /> {item.pillar}
                </span>
                {item.urgent ? (
                  <span className="rounded-full bg-[#FEF3C7] px-2 py-0.5 text-[10px] font-bold text-[#78350F] dark:bg-[#78350F]/45 dark:text-[#FCD34D]">
                    Closing soon
                  </span>
                ) : null}
              </div>
              <p className="mt-2 line-clamp-1 text-sm font-bold text-foreground group-hover:text-primary">
                {item.title}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">{item.meta}</p>
            </Link>
          ))}
        </section>

        {/* Filter chips (44px+ touch targets) */}
        <div
          role="group"
          aria-label="Filter feed by pillar"
          className="flex flex-wrap gap-2 border-b border-border pb-3"
        >
          {FILTERS.map((f) => {
            const active = filter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(f.id)}
                className={cn(
                  "inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold transition-colors",
                  active
                    ? "bg-primary text-primary-foreground"
                    : "border border-border bg-card text-foreground hover:bg-secondary",
                )}
              >
                {f.label}
              </button>
            );
          })}
        </div>

        {/* Instagram-style Business Stories Bar */}
        {(filter === "all" || filter === "businesses") && businessItems.length > 0 ? (
          <section aria-label="Student business spotlights strip" className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-foreground">Campus business stories</h2>
              <Link to="/businesses" className="text-xs font-semibold text-primary hover:underline">
                View all businesses
              </Link>
            </div>
            <div className="flex gap-3 overflow-x-auto pb-1">
              {businessItems.map((biz) => {
                const isSelected = activeStoryId === biz.id;
                return (
                  <button
                    key={biz.id}
                    type="button"
                    onClick={() => setActiveStoryId(isSelected ? null : biz.id)}
                    className="flex min-w-20 shrink-0 flex-col items-center gap-1.5 text-center"
                  >
                    <span
                      className={cn(
                        "flex h-16 w-16 items-center justify-center rounded-full p-0.5 transition-transform",
                        isSelected
                          ? "scale-105 bg-gradient-to-tr from-[#02A95C] to-[#F59E0B]"
                          : "bg-gradient-to-tr from-[#02A95C] to-[#8CE99A]",
                      )}
                    >
                      {biz.imageUrl ? (
                        <img
                          src={biz.imageUrl}
                          alt={biz.title}
                          className="h-full w-full rounded-full border-2 border-background object-cover"
                        />
                      ) : (
                        <span className="flex h-full w-full items-center justify-center rounded-full border-2 border-background bg-card text-primary">
                          <Briefcase className="h-5 w-5" />
                        </span>
                      )}
                    </span>
                    <span className="line-clamp-1 max-w-20 text-[11px] font-semibold text-foreground">
                      {biz.title.split(" ")[0]}
                    </span>
                  </button>
                );
              })}
            </div>

            {activeStory ? (
              <div className="rounded-2xl border border-primary/35 bg-card p-4 shadow-[var(--shadow-card)]">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wide text-primary">
                      {activeStory.businessCategory ?? "Student Business"}
                    </p>
                    <h3 className="text-base font-bold text-foreground">{activeStory.title}</h3>
                    <p className="mt-1 text-xs text-muted-foreground">{activeStory.summary}</p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setActiveStoryId(null)}
                    className="min-h-11"
                  >
                    Close story
                  </Button>
                </div>
              </div>
            ) : null}
          </section>
        ) : null}

        {/* Unified Feed Stream */}
        <div className="grid gap-4 md:grid-cols-2">
          {(filter === "all" || filter === "scholarships") &&
            scholarshipItems.map((item) => (
              <FeedScholarshipCard
                key={`sch-${item.id}`}
                item={item}
                applied={appliedOpportunities.includes(item.id)}
                onStartChecklist={() => {
                  applyOpportunity(item.id, item.title);
                  toast.info("Application checklist started. Applying does not guarantee support.");
                }}
              />
            ))}

          {(filter === "all" || filter === "support") &&
            verifiedRequests.map((req) => (
              <FeedRequestMilestoneCard key={`req-${req.id}`} request={req} />
            ))}

          {(filter === "all" || filter === "businesses") &&
            businessItems.map((biz) => (
              <FeedBusinessSpotlightCard
                key={`biz-${biz.id}`}
                item={biz}
                isFollowed={followedBiz.includes(biz.id)}
                onFollow={() => toggleFollow(biz.id, biz.title)}
                onContactDemo={() => setContactDemoBiz(biz)}
              />
            ))}
        </div>

        {/* One clear next step */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-5">
          <div>
            <p className="text-sm font-bold text-foreground">Need help with tuition or tools?</p>
            <p className="text-xs text-muted-foreground">
              Start a private 3-step request or check your verification ticks.
            </p>
          </div>
          <Link
            to="/student"
            search={{ ask: "1" }}
            className="inline-flex min-h-11 items-center justify-center rounded-full bg-[#027A43] px-5 text-xs font-bold text-white hover:bg-[#016436]"
          >
            Ask for support
          </Link>
        </div>
      </div>

      {/* Demo Contact Dialog (no wa.me or dialable phone numbers) */}
      <Dialog
        open={contactDemoBiz !== null}
        onOpenChange={(open) => !open && setContactDemoBiz(null)}
      >
        <DialogContent className="max-w-sm bg-card">
          <DialogHeader>
            <DialogTitle>Contact student business (Demo)</DialogTitle>
            <DialogDescription>
              Demo: in the live app this opens a verified message with the student founder. No
              orders or payments happen inside Ed-Bridge.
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

function FeedRequestMilestoneCard({ request }: { request: SupportRequest }) {
  const person = peopleById[request.personId];
  const isShielded = request.disclosureLevel === "shielded-alias";
  const displayName = isShielded ? request.aliasLabel : (person?.name ?? request.aliasLabel);
  const latestUpdate = request.updates[0];

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-border bg-card p-4 shadow-[var(--shadow-card)]">
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-[#E8F8EE] px-2.5 py-0.5 text-[11px] font-bold text-[#018749] dark:bg-[#183628] dark:text-[#CEF8A6]">
            <HeartHandshake className="h-3 w-3" /> Circle Support
          </span>
          <ShieldedIdentityBadge disclosureLevel={request.disclosureLevel} />
        </div>

        <div className="mt-3 flex items-center gap-2.5">
          <UserAvatar
            name={displayName}
            size={40}
            isShielded={isShielded}
            photoKey={isShielded ? undefined : person?.photoKey}
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-bold text-foreground">{displayName}</p>
            <p className="truncate text-[11px] text-muted-foreground">
              {isShielded ? (
                <span className="inline-flex items-center gap-1">
                  <Lock className="h-3 w-3" /> Hidden from classmates
                </span>
              ) : (
                (person?.headline ?? "Makerere University")
              )}
            </p>
          </div>
        </div>

        <h3 className="font-display mt-3 text-base font-bold text-foreground">{request.title}</h3>
        <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{request.need}</p>

        {request.goalUGX > 0 ? (
          <div className="mt-3">
            <Progress raised={request.raisedUGX} needed={request.goalUGX} />
            <p className="mt-1 text-[11px] text-muted-foreground">
              Recipient: {PAYOUT_RECIPIENT_TITLE[request.payoutRecipient]} · {request.deadlineDays}d
              left
            </p>
          </div>
        ) : null}

        {latestUpdate ? (
          <div className="mt-3 flex items-start gap-2 rounded-xl bg-secondary/75 p-2.5 text-xs">
            {latestUpdate.isGratitude ? (
              <Heart className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
            ) : (
              <Megaphone className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
            )}
            <p className="line-clamp-2 text-foreground">
              <strong className="font-semibold">{latestUpdate.milestoneTag}:</strong>{" "}
              {latestUpdate.message}
            </p>
          </div>
        ) : null}
      </div>

      <Link
        to="/support/$id"
        params={{ id: request.id }}
        className="mt-4 inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-primary px-4 text-xs font-bold text-primary-foreground transition-opacity hover:opacity-95"
      >
        View request &amp; surplus terms
      </Link>
    </article>
  );
}

function FeedBusinessSpotlightCard({
  item,
  isFollowed,
  onFollow,
  onContactDemo,
}: {
  item: Opportunity;
  isFollowed: boolean;
  onFollow: () => void;
  onContactDemo: () => void;
}) {
  const hasDemoContact = Boolean(item.whatsappContact?.trim());

  return (
    <article className="flex flex-col justify-between overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--shadow-card)]">
      <div>
        {item.imageUrl ? (
          <img
            src={item.imageUrl}
            alt={item.title}
            loading="lazy"
            className="h-40 w-full object-cover"
          />
        ) : null}
        <div className="space-y-2.5 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-0.5 text-[11px] font-bold text-primary">
              <Briefcase className="h-3 w-3" /> {item.businessCategory ?? "Student Business"}
            </span>
            <span className="text-[11px] text-muted-foreground">{item.location}</span>
          </div>
          <h3 className="font-display text-base font-bold text-foreground">{item.title}</h3>
          <p className="text-xs leading-relaxed text-muted-foreground">{item.summary}</p>
          {item.productsOrServices?.length ? (
            <p className="text-[11px] text-foreground/85">
              Offers: {item.productsOrServices.join(" · ")}
            </p>
          ) : null}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 px-4 pb-4">
        <Button type="button" variant="outline" onClick={onFollow} className="min-h-11">
          <Star className="h-4 w-4" aria-hidden="true" /> {isFollowed ? "Following" : "Follow"}
        </Button>
        {hasDemoContact ? (
          <Button type="button" onClick={onContactDemo} className="min-h-11">
            <MessageCircle className="h-4 w-4" aria-hidden="true" /> Contact (Demo)
          </Button>
        ) : (
          <Button type="button" variant="outline" disabled className="min-h-11">
            <UserRoundCheck className="h-4 w-4" aria-hidden="true" /> No contact yet
          </Button>
        )}
      </div>
    </article>
  );
}

function FeedScholarshipCard({
  item,
  applied,
  onStartChecklist,
}: {
  item: Opportunity;
  applied: boolean;
  onStartChecklist: () => void;
}) {
  const daysLeft = resolveDaysLeft(item);
  const progress = Math.max(6, deadlineProgress(daysLeft, 30));
  const closingSoon = daysLeft <= 14;
  const ringColor = closingSoon ? "#FFB020" : "#02A95C";

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-border bg-card p-4 shadow-[var(--shadow-card)]">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#E8F8EE] px-2.5 py-0.5 text-[11px] font-bold text-[#018749] dark:bg-[#183628] dark:text-[#CEF8A6]">
                <School className="h-3 w-3" /> {item.kind}
              </span>
              {closingSoon ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] px-2 py-0.5 text-[10px] font-bold text-[#78350F] dark:bg-[#78350F]/45 dark:text-[#FCD34D]">
                  <Clock className="h-3 w-3" /> Closing soon
                </span>
              ) : null}
            </div>
            <h3 className="font-display mt-2 text-base font-bold text-foreground">{item.title}</h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Provider: {displayPartnerName(item.partnerId, item.fundingPartner ?? item.org)}
            </p>
          </div>

          <div
            className="grid h-14 w-14 shrink-0 place-items-center rounded-full"
            style={{
              background: `conic-gradient(${ringColor} ${progress}%, var(--border) ${progress}% 100%)`,
            }}
            role="img"
            aria-label={`${daysLeft} days left`}
          >
            <span className="grid h-11 w-11 place-items-center rounded-full bg-card text-center text-[10px] font-bold leading-tight text-foreground">
              {daysLeft}d
              <br />
              left
            </span>
          </div>
        </div>

        <p className="mt-2.5 text-xs leading-relaxed text-foreground/90">{item.summary}</p>

        {item.eligibilityCriteria?.length ? (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {item.eligibilityCriteria.slice(0, 2).map((crit) => (
              <span
                key={crit}
                className="inline-flex items-center gap-1 rounded-lg bg-secondary px-2 py-1 text-[11px] text-foreground"
              >
                <CheckCircle2 className="h-3 w-3 text-primary" /> {crit}
              </span>
            ))}
          </div>
        ) : null}

        <p className="mt-3 rounded-xl bg-secondary/75 px-3 py-2 text-[11px] font-medium text-foreground">
          Applying does not guarantee support.
        </p>
      </div>

      <Button
        type="button"
        variant={applied ? "secondary" : "outline"}
        disabled={applied}
        onClick={onStartChecklist}
        className="mt-3 min-h-11 w-full"
      >
        {applied ? "Checklist started" : "Start application checklist"}
      </Button>
    </article>
  );
}
