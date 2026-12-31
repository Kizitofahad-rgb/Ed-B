import { Fragment, useMemo, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowDown, PlusCircle, ShieldCheck } from "lucide-react";
import { AppShell } from "@/components/edbridge/AppShell";
import {
  AnthropicBrushDivider,
  AnthropicBrushSweep,
  AnthropicBrushUnderline,
} from "@/components/edbridge/BrushAccents";
import { TuitionAppealPost } from "@/components/edbridge/FeedPostCards";
import { MobileMoneyModal } from "@/components/edbridge/MobileMoneyModal";
import { PeopleYouMayKnowRibbon } from "@/components/edbridge/PeopleYouMayKnowRibbon";
import { ShareSheetModal } from "@/components/edbridge/ShareSheetModal";
import { StoriesStrip } from "@/components/edbridge/StoriesStrip";
import { SupporterActivityDrawer } from "@/components/edbridge/SupporterActivityDrawer";
import { VerifiedSupporterBanner } from "@/components/edbridge/VerifiedSupporterTick";
import { Button } from "@/components/ui/button";
import { CURRENT_USER_ID, people, peopleById } from "@/lib/edbridge/data";
import { rankSuggestedPeople, rankTuitionAppeals } from "@/lib/edbridge/feedAlgorithm";
import type { AppUserProfile } from "@/lib/edbridge/supabaseRepo";
import { useEdBridge } from "@/lib/edbridge/store";
import type { SupportRequest } from "@/lib/edbridge/types";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Ed-Bridge — Verified Tuition Appeals" },
      {
        name: "description",
        content:
          "Verified Makerere tuition appeals backed by surrounding students and alumni — private by default or opt-in public.",
      },
    ],
  }),
  component: TuitionFeedHome,
});

type PrivacyFilter = "all" | "public" | "private";

const FILTER_TABS: { id: PrivacyFilter; label: string }[] = [
  { id: "all", label: "All verified appeals" },
  { id: "public", label: "Public profiles" },
  { id: "private", label: "Private by default" },
];

function TuitionFeedHome() {
  const navigate = useNavigate();
  const {
    requests,
    cachedAppeals,
    isOffline,
    user,
    authUser,
    cloudProfile,
    directoryUsers,
    joinedCommunities,
    acceptedConnectionIds,
    getConnectionStatus,
    sendConnectionInvite,
    acceptConnectionInvite,
    removeConnection,
    repostedRequestIds,
    toggleRepostRequest,
    boostedRequestIds,
    toggleBoostRequest,
    verifiedSupporterTick,
    totalDonatedUGX,
  } = useEdBridge();

  const [filter, setFilter] = useState<PrivacyFilter>("all");
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [dismissedPeopleIds, setDismissedPeopleIds] = useState<string[]>([]);
  const [momoRequestId, setMomoRequestId] = useState<string | null>(null);
  const [momoInitialAmount, setMomoInitialAmount] = useState<number>(5000);
  const [activityRequestId, setActivityRequestId] = useState<string | null>(null);
  const [shareRequestId, setShareRequestId] = useState<string | null>(null);

  const sourceRequests = isOffline ? cachedAppeals : requests;

  const directoryById = useMemo(() => {
    const map: Record<string, AppUserProfile> = {};
    for (const member of directoryUsers) {
      map[member.uid] = member;
    }
    return map;
  }, [directoryUsers]);

  // Network-affinity first (same university, school, course, circle) + high-momentum cross-campus interleaving
  const rankedVerifiedTuition = useMemo(() => {
    const verified = sourceRequests.filter(
      (r) => r.status === "verified" && r.category === "Tuition",
    );
    return rankTuitionAppeals({
      requests: verified,
      viewerProfile: cloudProfile,
      fallbackViewer: user,
      viewerCircles: joinedCommunities,
      acceptedConnectionIds,
      repostedIds: repostedRequestIds,
      boostedIds: boostedRequestIds,
      seedPeopleById: peopleById,
      directoryById,
    });
  }, [
    sourceRequests,
    cloudProfile,
    user,
    joinedCommunities,
    acceptedConnectionIds,
    repostedRequestIds,
    boostedRequestIds,
    directoryById,
  ]);

  const suggestedPeople = useMemo(
    () =>
      rankSuggestedPeople({
        viewerUid: authUser?.uid ?? null,
        viewerProfile: cloudProfile,
        fallbackViewer: user,
        viewerCircles: joinedCommunities,
        directoryUsers,
        seedPeople: people.filter((p) => p.id !== CURRENT_USER_ID),
        excludedIds: [...dismissedPeopleIds, ...acceptedConnectionIds],
        maxResults: 10,
      }),
    [
      authUser,
      cloudProfile,
      user,
      joinedCommunities,
      directoryUsers,
      dismissedPeopleIds,
      acceptedConnectionIds,
    ],
  );

  const pendingTuitionCount = useMemo(
    () => sourceRequests.filter((r) => r.status === "pending" && r.category === "Tuition").length,
    [sourceRequests],
  );

  const momoRequest: SupportRequest | null = useMemo(
    () => sourceRequests.find((r) => r.id === momoRequestId) ?? null,
    [sourceRequests, momoRequestId],
  );
  const activityRequest: SupportRequest | null = useMemo(
    () => sourceRequests.find((r) => r.id === activityRequestId) ?? null,
    [sourceRequests, activityRequestId],
  );
  const shareRequest: SupportRequest | null = useMemo(
    () => sourceRequests.find((r) => r.id === shareRequestId) ?? null,
    [sourceRequests, shareRequestId],
  );

  const displayedAppeals = useMemo(() => {
    if (filter === "public") {
      return rankedVerifiedTuition.filter(
        (item) => item.request.disclosureLevel !== "shielded-alias",
      );
    }
    if (filter === "private") {
      return rankedVerifiedTuition.filter(
        (item) => item.request.disclosureLevel === "shielded-alias",
      );
    }
    return rankedVerifiedTuition;
  }, [filter, rankedVerifiedTuition]);

  const publicCount = useMemo(
    () =>
      rankedVerifiedTuition.filter((item) => item.request.disclosureLevel !== "shielded-alias")
        .length,
    [rankedVerifiedTuition],
  );
  const privateCount = rankedVerifiedTuition.length - publicCount;

  const handleRepost = (id: string, label: string) => {
    const wasReposted = repostedRequestIds.includes(id);
    toggleRepostRequest(id, label);
    toast.success(
      wasReposted
        ? `Removed repost of ${label}`
        : `Reposted ${label} — now reaching beyond your connections`,
    );
  };

  const toggleSave = (id: string) => {
    setSavedIds((prev) => {
      const exists = prev.includes(id);
      toast.info(exists ? "Removed from saved appeals" : "Saved to your list");
      return exists ? prev.filter((x) => x !== id) : [...prev, id];
    });
  };

  return (
    <AppShell>
      {/* Signature Makerere Editorial Hero Banner */}
      <div className="mx-auto w-full max-w-5xl px-4 pt-5 sm:px-6 lg:pt-7">
        <section className="relative overflow-hidden rounded-[26px] border border-[#E8DED4] bg-[#FFFBF7] text-[#1A1715] shadow-[var(--shadow-elegant)] sm:rounded-3xl">
          <div className="lg:grid lg:grid-cols-[1.12fr_0.88fr] lg:items-stretch">
            {/* Editorial porcelain copy column with subtle hand-brushed accents */}
            <div className="relative overflow-hidden px-5 pb-6 pt-7 sm:px-9 sm:pb-8 sm:pt-9">
              <AnthropicBrushSweep
                tone="orange"
                className="absolute -left-10 -top-8 h-56 w-88 opacity-65"
              />
              <div className="relative max-w-xl">
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#C84B10]">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#EB6424]" aria-hidden="true" />
                  <span>Makerere University · Verified Tuition Feed</span>
                </div>

                <h1 className="font-editorial mt-4 text-[34px] font-bold leading-[1.08] tracking-tight text-[#1A1715] sm:text-[46px]">
                  To rise by{" "}
                  <span className="relative inline-block whitespace-nowrap">
                    lifting others.
                    <AnthropicBrushUnderline className="absolute -bottom-1.5 left-0 h-3.5" />
                  </span>
                </h1>

                <p className="mt-4 max-w-lg text-[14px] leading-relaxed text-[#4F4740] sm:text-[15px]">
                  Students backing fellow students with verified tuition appeals — private by
                  default or opt-in public, with real peer trust behind every post.
                </p>

                <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
                  <Button
                    onClick={() => navigate({ to: "/student", search: { ask: "1" } })}
                    className="btn-glow-green min-h-12 w-full justify-center rounded-full px-5 text-xs font-bold sm:min-h-11 sm:w-auto"
                  >
                    <PlusCircle className="h-4 w-4" aria-hidden="true" />
                    Ask for tuition support
                  </Button>
                  <button
                    type="button"
                    onClick={() => {
                      document.getElementById("tuition-feed-anchor")?.scrollIntoView({
                        behavior: "smooth",
                      });
                    }}
                    className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-full border border-[#DFD2C5] bg-white px-4 text-xs font-semibold text-[#1A1715] shadow-xs transition-colors hover:border-[#EB6424]/50 hover:bg-[#FFF6EF] cursor-pointer sm:w-auto"
                  >
                    <ArrowDown className="h-3.5 w-3.5 text-[#EB6424]" aria-hidden="true" />
                    Browse live feed
                  </button>
                </div>
              </div>

              {/* Clean inline metrics strip */}
              <div className="relative mt-7 flex flex-wrap items-center gap-x-5 gap-y-2.5 border-t border-[#E8D8CA] pt-4 text-xs text-[#5C534B]">
                <span>
                  <strong className="font-bold text-[#1A1715] tabular-nums">
                    {rankedVerifiedTuition.length}
                  </strong>{" "}
                  verified live
                </span>
                <span>
                  <strong className="font-bold text-[#1A1715] tabular-nums">{publicCount}</strong>{" "}
                  public profiles
                </span>
                <span>
                  <strong className="font-bold text-[#1A1715] tabular-nums">{privateCount}</strong>{" "}
                  private by default
                </span>
                {pendingTuitionCount > 0 ? (
                  <Link
                    to="/admin"
                    className="inline-flex w-full items-center gap-1.5 font-semibold text-[#B45309] hover:underline sm:ml-auto sm:w-auto"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    {pendingTuitionCount} awaiting verification
                  </Link>
                ) : null}
              </div>
            </div>

            {/* Natural full-clarity Makerere campus photography column */}
            <div className="relative min-h-[208px] overflow-hidden bg-[#2D241E] sm:min-h-[268px] lg:min-h-[348px]">
              <img
                src="/assets/edbridge/story_campus_circle.jpg"
                alt="Makerere students supporting one another on campus"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover object-center"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1A1715]/55 via-[#1A1715]/8 to-transparent"
              />
              <AnthropicBrushDivider
                fill="#FFFBF7"
                className="absolute inset-y-0 -left-px hidden h-full w-16 lg:block"
              />
              <p className="absolute bottom-3.5 right-4 left-4 text-right text-[11px] font-semibold tracking-wide text-white/95 drop-shadow-[0_1px_8px_rgba(26,18,12,0.7)] lg:left-16">
                Makerere campus trust network
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* Focused Social Home Feed Column */}
      <div
        id="tuition-feed-anchor"
        className="mx-auto w-full max-w-[680px] px-4 py-7 sm:px-6 sm:py-8"
      >
        {/* Micro-donation Verified Supporter Blue Tick Banner */}
        <div className="mb-6">
          <VerifiedSupporterBanner
            verified={verifiedSupporterTick}
            totalDonatedUGX={totalDonatedUGX}
            onStartMicroDonation={() => {
              const target = rankedVerifiedTuition[0]?.request;
              if (target) {
                setMomoInitialAmount(1000);
                setMomoRequestId(target.id);
              }
            }}
          />
        </div>

        {/* Instagram-style Stories Circles */}
        <div className="mb-6">
          <StoriesStrip
            requests={sourceRequests}
            onSupportRequest={(req) => {
              setMomoInitialAmount(5000);
              setMomoRequestId(req.id);
            }}
          />
        </div>

        {/* Tuition privacy filter tabs */}
        <div
          role="tablist"
          aria-label="Filter tuition appeals"
          className="mb-6 flex items-center gap-2 overflow-x-auto border-b border-border"
        >
          {FILTER_TABS.map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setFilter(tab.id)}
                className={cn(
                  "relative -mb-px min-h-11 shrink-0 whitespace-nowrap border-b-2 px-3.5 text-sm font-semibold transition-colors sm:px-4",
                  active
                    ? "border-primary text-primary"
                    : "border-transparent text-muted-foreground hover:text-foreground",
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Tuition-only Broadcast Feed */}
        {displayedAppeals.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card p-8 text-center shadow-[var(--shadow-card)]">
            <p className="font-display text-base font-bold text-foreground">
              No tuition appeals match this view yet
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Switch filters above or submit a new tuition appeal for verification.
            </p>
            <Button
              variant="outline"
              onClick={() => setFilter("all")}
              className="mt-4 min-h-11 text-xs"
            >
              Show all verified appeals
            </Button>
          </div>
        ) : (
          <div className="space-y-7 sm:space-y-8">
            {displayedAppeals.map((item, idx) => {
              const { request, reasonText } = item;
              const connStatus = getConnectionStatus(request.personId);
              const isConnected = connStatus === "connected";
              const insertRibbonHere =
                suggestedPeople.length > 0 &&
                (idx === 1 || (displayedAppeals.length === 1 && idx === 0));

              return (
                <Fragment key={request.id}>
                  <TuitionAppealPost
                    request={request}
                    boosted={repostedRequestIds.includes(request.id)}
                    heartBoosted={boostedRequestIds.includes(request.id)}
                    saved={savedIds.includes(request.id)}
                    connected={isConnected}
                    connectionStatus={connStatus}
                    feedContextLabel={reasonText}
                    isSelf={
                      request.personId === CURRENT_USER_ID || request.personId === authUser?.uid
                    }
                    onBoost={() => handleRepost(request.id, request.aliasLabel)}
                    onHeartBoost={() => {
                      const wasHearted = boostedRequestIds.includes(request.id);
                      toggleBoostRequest(request.id);
                      if (!wasHearted) {
                        toast.success(`Boosted ${request.aliasLabel}`);
                      }
                    }}
                    onSave={() => toggleSave(request.id)}
                    onSupportMoMo={() => {
                      setMomoInitialAmount(5000);
                      setMomoRequestId(request.id);
                    }}
                    onOpenActivity={() => setActivityRequestId(request.id)}
                    onOpenShare={() => setShareRequestId(request.id)}
                    onToggleConnect={() => {
                      if (connStatus === "connected") {
                        removeConnection(request.personId);
                        toast.info("Removed from your circle");
                      } else if (connStatus === "pending") {
                        removeConnection(request.personId);
                        toast.info("Connection request canceled");
                      } else if (connStatus === "incoming") {
                        acceptConnectionInvite(request.personId);
                        toast.success("Connection accepted");
                      } else {
                        sendConnectionInvite(request.personId);
                        toast.success("Connection request sent — pending acceptance");
                      }
                    }}
                  />

                  {insertRibbonHere ? (
                    <PeopleYouMayKnowRibbon
                      people={suggestedPeople}
                      getStatus={getConnectionStatus}
                      onConnect={(person) => {
                        sendConnectionInvite(person.id);
                        toast.success(`Invite sent to ${person.name}`);
                      }}
                      onAccept={(person) => {
                        acceptConnectionInvite(person.id);
                        toast.success(`You are now connected with ${person.name}`);
                      }}
                      onRemove={(person) => {
                        removeConnection(person.id);
                        toast.info(`Updated connection with ${person.name}`);
                      }}
                      onDismiss={(id) => setDismissedPeopleIds((prev) => [...prev, id])}
                      onSeeAll={() => navigate({ to: "/student" })}
                    />
                  ) : null}
                </Fragment>
              );
            })}
          </div>
        )}
      </div>

      {/* Sandboxed Mobile Money Checkout Modal */}
      <MobileMoneyModal
        request={momoRequest}
        open={Boolean(momoRequest)}
        initialAmount={momoInitialAmount}
        onOpenChange={(open) => {
          if (!open) setMomoRequestId(null);
        }}
        onViewLedger={(req) => setActivityRequestId(req.id)}
      />

      {/* Live Supporter Activity & Wallet Ledger Drawer */}
      <SupporterActivityDrawer
        request={activityRequest}
        open={Boolean(activityRequest)}
        onClose={() => setActivityRequestId(null)}
        onSupportClick={(req) => {
          setMomoInitialAmount(5000);
          setMomoRequestId(req.id);
        }}
      />

      {/* Dignity-safe WhatsApp / Copy Link / USSD Share Sheet */}
      <ShareSheetModal
        request={shareRequest}
        open={Boolean(shareRequest)}
        onOpenChange={(open) => {
          if (!open) setShareRequestId(null);
        }}
      />
    </AppShell>
  );
}
