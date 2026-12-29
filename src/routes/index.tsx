import { useMemo, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowDown, PlusCircle, ShieldCheck } from "lucide-react";
import { AppShell } from "@/components/edbridge/AppShell";
import { TuitionAppealPost } from "@/components/edbridge/FeedPostCards";
import { MobileMoneyModal } from "@/components/edbridge/MobileMoneyModal";
import { ShareSheetModal } from "@/components/edbridge/ShareSheetModal";
import { StoriesStrip } from "@/components/edbridge/StoriesStrip";
import { SupporterActivityDrawer } from "@/components/edbridge/SupporterActivityDrawer";
import { VerifiedSupporterBanner } from "@/components/edbridge/VerifiedSupporterTick";
import { Button } from "@/components/ui/button";
import { CURRENT_USER_ID } from "@/lib/edbridge/data";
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
    connections,
    toggleConnection,
    repostedRequestIds,
    toggleRepostRequest,
    boostedRequestIds,
    toggleBoostRequest,
    verifiedSupporterTick,
    totalDonatedUGX,
  } = useEdBridge();

  const [filter, setFilter] = useState<PrivacyFilter>("all");
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [momoRequestId, setMomoRequestId] = useState<string | null>(null);
  const [momoInitialAmount, setMomoInitialAmount] = useState<number>(5000);
  const [activityRequestId, setActivityRequestId] = useState<string | null>(null);
  const [shareRequestId, setShareRequestId] = useState<string | null>(null);

  const sourceRequests = isOffline ? cachedAppeals : requests;

  // Surface appeals from connected peers first (LinkedIn-style circle engagement), preserving newest order
  const verifiedTuition = useMemo(() => {
    const verified = sourceRequests.filter(
      (r) => r.status === "verified" && r.category === "Tuition",
    );
    return verified.slice().sort((a, b) => {
      const aConn = connections.includes(a.personId) ? 1 : 0;
      const bConn = connections.includes(b.personId) ? 1 : 0;
      return bConn - aConn;
    });
  }, [sourceRequests, connections]);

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
      return verifiedTuition.filter((r) => r.disclosureLevel !== "shielded-alias");
    }
    if (filter === "private") {
      return verifiedTuition.filter((r) => r.disclosureLevel === "shielded-alias");
    }
    return verifiedTuition;
  }, [filter, verifiedTuition]);

  const publicCount = useMemo(
    () => verifiedTuition.filter((r) => r.disclosureLevel !== "shielded-alias").length,
    [verifiedTuition],
  );
  const privateCount = verifiedTuition.length - publicCount;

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
        <section className="relative overflow-hidden rounded-3xl border border-border bg-[#0b1114] text-foreground shadow-[var(--shadow-elegant)]">
          {/* Campus photography layer with deep obsidian scrim for effortless legibility */}
          <img
            src="/assets/edbridge/story_campus_circle.jpg"
            alt="Makerere students supporting one another on campus"
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover object-center opacity-32"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#080c0e]/96 via-[#080c0e]/84 to-[#080c0e]/52"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-16 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(0,229,153,0.22),transparent_70%)] blur-2xl"
          />

          <div className="relative px-6 pb-6 pt-7 sm:px-9 sm:pb-7 sm:pt-9">
            <div className="max-w-2xl">
              <div className="flex flex-wrap items-center gap-2.5 text-xs font-semibold text-primary">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  Makerere University · Verified Tuition Feed
                </span>
              </div>

              <h1 className="font-display mt-3 text-3xl font-extrabold leading-[1.06] tracking-tight text-foreground sm:text-[42px]">
                To rise by lifting others.
              </h1>

              <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
                Students backing fellow students with verified tuition appeals — private by default
                or opt-in public, with real peer trust behind every post.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Button
                  onClick={() => navigate({ to: "/student", search: { ask: "1" } })}
                  className="min-h-11 rounded-full px-5 text-xs font-bold"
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
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-border bg-secondary/80 px-4 text-xs font-semibold text-foreground backdrop-blur-sm transition-colors hover:border-primary/40 hover:bg-secondary cursor-pointer"
                >
                  <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                  Browse live feed
                </button>
              </div>
            </div>

            {/* Clean inline metrics strip */}
            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-border pt-4 text-xs text-muted-foreground">
              <span>
                <strong className="font-bold text-foreground tabular-nums">
                  {verifiedTuition.length}
                </strong>{" "}
                verified live
              </span>
              <span>
                <strong className="font-bold text-foreground tabular-nums">{publicCount}</strong>{" "}
                public profiles
              </span>
              <span>
                <strong className="font-bold text-foreground tabular-nums">{privateCount}</strong>{" "}
                private by default
              </span>
              {pendingTuitionCount > 0 ? (
                <Link
                  to="/admin"
                  className="ml-auto inline-flex items-center gap-1.5 font-semibold text-[#f5c97b] hover:underline"
                >
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  {pendingTuitionCount} awaiting verification
                </Link>
              ) : null}
            </div>
          </div>
        </section>
      </div>

      {/* Focused Social Home Feed Column */}
      <div
        id="tuition-feed-anchor"
        className="mx-auto w-full max-w-[680px] px-4 py-6 sm:px-6 lg:py-7"
      >
        {/* Micro-donation Verified Supporter Blue Tick Banner */}
        <div className="mb-4">
          <VerifiedSupporterBanner
            verified={verifiedSupporterTick}
            totalDonatedUGX={totalDonatedUGX}
            onStartMicroDonation={() => {
              const target = verifiedTuition[0];
              if (target) {
                setMomoInitialAmount(1000);
                setMomoRequestId(target.id);
              }
            }}
          />
        </div>

        {/* Instagram-style Stories Circles */}
        <div className="mb-5">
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
          className="mb-5 flex items-center gap-1 overflow-x-auto border-b border-border"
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
                  "relative -mb-px min-h-11 shrink-0 whitespace-nowrap border-b-2 px-4 text-sm font-semibold transition-colors",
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
          <div className="space-y-6">
            {displayedAppeals.map((request) => {
              const isConnected = connections.includes(request.personId);
              return (
                <TuitionAppealPost
                  key={request.id}
                  request={request}
                  boosted={repostedRequestIds.includes(request.id)}
                  heartBoosted={boostedRequestIds.includes(request.id)}
                  saved={savedIds.includes(request.id)}
                  connected={isConnected}
                  isSelf={request.personId === CURRENT_USER_ID}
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
                    toggleConnection(request.personId);
                    toast.success(
                      isConnected ? "Removed from your circle" : "Connected — posts shown first",
                    );
                  }}
                />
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
