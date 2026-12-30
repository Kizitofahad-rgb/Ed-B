import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  BadgeCheck,
  Briefcase,
  Camera,
  Check,
  CheckCircle2,
  Circle,
  EyeOff,
  Lock,
  LogIn,
  LogOut,
  PlusCircle,
  Repeat2,
  Shield,
  Upload,
  UserCheck,
  UserPlus,
} from "lucide-react";
import { AppShell, PageHeader } from "@/components/edbridge/AppShell";
import { VerifiedSupporterTick } from "@/components/edbridge/VerifiedSupporterTick";
import {
  EmptyStateCard,
  SectionHeader,
  SupportRequestCard,
  UserAvatar,
} from "@/components/edbridge/pieces";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AUDIENCE_META,
  CURRENT_USER_ID,
  DISBURSEMENT_META,
  DISCLOSURE_META,
  communities,
  displayPartnerName,
  getStudentVerificationSteps,
  people,
  peopleById,
  ugx,
} from "@/lib/edbridge/data";
import { useEdBridge } from "@/lib/edbridge/store";
import type {
  AudienceScope,
  DisbursementMode,
  DisclosureLevel,
  RequestCategory,
} from "@/lib/edbridge/types";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export const Route = createFileRoute("/student")({
  validateSearch: (search: Record<string, unknown>): { ask?: string } => ({
    ...(typeof search.ask === "string" ? { ask: search.ask } : {}),
  }),
  head: () => ({
    meta: [{ title: "Me · Ed-Bridge" }],
  }),
  component: StudentDashboardScreen,
});

const REASON_OPTIONS: {
  category: RequestCategory;
  label: string;
  defaultMode: DisbursementMode;
}[] = [{ category: "Tuition", label: "Tuition balance", defaultMode: "direct-bursar" }];

const AMOUNT_PRESETS = ["150000", "350000", "500000", "1000000"] as const;

function getTodaysVerificationCode(): string {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `EB-${mm}${dd}`;
}

function StudentDashboardScreen() {
  const navigate = useNavigate();
  const { ask } = Route.useSearch();
  const {
    requests,
    joinedCommunities,
    connections,
    repostedRequestIds,
    impact,
    savedOpportunities,
    onboarded,
    verifiedSupporterTick,
    totalDonatedUGX,
    queuedDonations,
    syncQueuedDonations,
    isOffline,
    authUser,
    isAdmin,
    isLiveDb,
    authError,
    signInWithGoogle,
    signOutUser,
    createRequest,
    joinCommunity,
    toggleConnection,
  } = useEdBridge();
  const pendingQueued = queuedDonations.filter((q) => q.status === "queued");
  const currentUser = peopleById[CURRENT_USER_ID];
  const displayName = authUser?.displayName ?? currentUser?.name ?? "Kizito Fahad";
  const myRequests = requests.filter(
    (r) => r.personId === CURRENT_USER_ID || (authUser && r.personId === authUser.uid),
  );
  const myRepostCount = repostedRequestIds.length;
  const myFinancialCount = impact.filter((ev) => ev.type === "financial").length;
  const mySupportLabel =
    myFinancialCount > 0
      ? "Tuition Backer"
      : myRepostCount > 0
        ? "Circle Amplifier"
        : "Getting Started";

  // Rank connected peers purely by support offered (reposts & backing) — never vanity follower counts
  const supportScoreFor = (personId: string) => {
    const p = peopleById[personId];
    if (!p) return { score: 0, tier: "Peer Supporter", detail: "In your campus circle" };
    const offersFinancial = p.offers.includes("financial") ? 3 : 0;
    const offersAmplify = p.offers.includes("amplification") ? 2 : 0;
    const offersReferral = p.offers.includes("referral") ? 1 : 0;
    const base = offersFinancial + offersAmplify + offersReferral;
    if (offersFinancial) {
      return {
        score: base + 1,
        tier: "Tuition Backer",
        detail: "Backs verified tuition appeals & shares in circle",
      };
    }
    if (offersAmplify) {
      return {
        score: base,
        tier: "Circle Amplifier",
        detail: "Reposts tuition needs to reach more students",
      };
    }
    if (offersReferral) {
      return {
        score: base,
        tier: "Active Peer",
        detail: "Connects students to trusted campus support",
      };
    }
    return { score: 0, tier: "Member", detail: "Part of your Makerere network" };
  };

  const connectedPeers = connections
    .map((id) => peopleById[id])
    .filter((p): p is NonNullable<typeof p> => Boolean(p) && p.id !== CURRENT_USER_ID)
    .map((p) => ({ person: p, ...supportScoreFor(p.id) }))
    .sort((a, b) => b.score - a.score);

  const suggestedPeers = people
    .filter((p) => p.id !== CURRENT_USER_ID && !connections.includes(p.id))
    .slice(0, 3);

  const suggestedCircles = communities
    .filter((c) => c.kind !== "organization" || c.id === "mak-alumni")
    .slice(0, 5);

  const [showCreateDialog, setShowCreateDialog] = useState(ask === "1");
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Step 1: How much and why
  const [category, setCategory] = useState<RequestCategory>("Tuition");
  const [amountText, setAmountText] = useState("350000");
  const [disbursement, setDisbursement] = useState<DisbursementMode>("direct-bursar");
  const [prnInput, setPrnInput] = useState("");

  // Step 2: Your story in plain words + year of study + default privacy with "Change" link
  const [title, setTitle] = useState("");
  const [why, setWhy] = useState("");
  const [yearOfStudy, setYearOfStudy] = useState(
    currentUser?.year ? `Year ${currentUser.year}` : "Year 2",
  );
  const [displayPhotoUrl, setDisplayPhotoUrl] = useState<string | undefined>(undefined);
  const [disclosure, setDisclosure] = useState<DisclosureLevel>("shielded-alias");
  const [audience, setAudience] = useState<AudienceScope>("alumni-mentors-only");
  const [showPrivacyChange, setShowPrivacyChange] = useState(false);

  // Step 3: Simulated upload (nothing is stored, transmitted, or displayed)
  const [simulatedPhotoReady, setSimulatedPhotoReady] = useState(false);
  const [consentConfirmed, setConsentConfirmed] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (ask === "1") {
      setShowCreateDialog(true);
    }
  }, [ask]);

  const todaysCode = getTodaysVerificationCode();

  const openRequestFlow = () => {
    setStep(1);
    setError(null);
    setSimulatedPhotoReady(false);
    setConsentConfirmed(false);
    setShowPrivacyChange(false);
    setDisplayPhotoUrl(undefined);
    setShowCreateDialog(true);
  };

  const handleSelectReason = (opt: (typeof REASON_OPTIONS)[number]) => {
    setCategory(opt.category);
    // Tuition defaults to institution via Makerere PRN; keep options for other needs
    setDisbursement(opt.defaultMode);
    setError(null);
  };

  const handleNextStep = () => {
    setError(null);
    if (step === 1) {
      const amt = Number(amountText);
      if (category !== "Mentorship" && (!Number.isFinite(amt) || amt < 10000)) {
        setError("Please enter an amount of at least UGX 10,000 (or pick Mentorship).");
        return;
      }
      setStep(2);
      return;
    }
    if (step === 2) {
      if (title.trim().length < 5) {
        setError("Write a short title of at least 5 characters.");
        return;
      }
      if (why.trim().length < 15) {
        setError("Add a sentence on why this helps right now (at least 15 characters).");
        return;
      }
      setStep(3);
    }
  };

  const handleSubmit = () => {
    if (!simulatedPhotoReady) {
      setError("Attach a demo photo of your Bills and Invoices page (nothing is stored).");
      return;
    }
    if (!consentConfirmed) {
      setError("Please tick the box to confirm your details and that aid is not guaranteed.");
      return;
    }
    const amt = category === "Mentorship" ? undefined : Number(amountText) || undefined;
    const summaryNeed =
      amt && amt > 0 ? `${ugx(amt)} needed for ${category.toLowerCase()}.` : `${category} support.`;

    const newId = createRequest({
      title: title.trim(),
      category,
      need: summaryNeed,
      why: why.trim(),
      amountNeeded: amt,
      deadlineDays: 14,
      supportTypes: ["financial", "amplification"],
      disclosureLevel: disclosure,
      audienceScope: audience,
      disbursementMode: disbursement,
      consentConfirmed,
      prnProvided: Boolean(prnInput.trim()),
      yearOfStudy,
      displayPhotoUrl: disclosure !== "shielded-alias" ? displayPhotoUrl : undefined,
    });

    // Clear simulated upload & sensitive inputs immediately
    setPrnInput("");
    setSimulatedPhotoReady(false);
    setDisplayPhotoUrl(undefined);
    setTitle("");
    setWhy("");
    setConsentConfirmed(false);
    setShowCreateDialog(false);
    toast.success("Submitted for checks — verify it in /admin to publish on Home.");
    navigate({ to: "/support/$id", params: { id: newId } });
  };

  return (
    <AppShell>
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
        <PageHeader
          eyebrow="ME"
          title={displayName}
          subtitle={`${currentUser?.headline ?? "Makerere Student"} · ${joinedCommunities.length} circles joined`}
          action={
            <Button onClick={openRequestFlow} className="min-h-11">
              <PlusCircle className="h-4.5 w-4.5" /> Ask for support
            </Button>
          }
        />

        {/* Desktop 2-column responsive layout */}
        <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
          {/* Left column: Profile & Privacy default card */}
          <div className="space-y-4">
            <section className="rounded-3xl border border-border bg-card p-5 shadow-[var(--shadow-card)]">
              <div className="flex items-center gap-3.5">
                <UserAvatar name={displayName} size={56} photoKey={currentUser?.photoKey} />
                <div className="min-w-0 flex-1">
                  <p className="inline-flex items-center gap-1.5 text-base font-bold text-foreground">
                    <span className="truncate">{displayName}</span>
                    {verifiedSupporterTick && <VerifiedSupporterTick size="sm" />}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {authUser
                      ? `${authUser.email ?? "Signed in"}${isAdmin ? " · Admin" : ""}`
                      : (currentUser?.headline ?? "Computer Science, Year 2")}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-accent px-3 py-1 text-xs font-bold text-primary">
                  <BadgeCheck className="h-3.5 w-3.5" />
                  {authUser ? "Verified" : "Guest"}
                </span>
              </div>

              {/* Real Google Account Auth Row */}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-secondary/50 px-3.5 py-2.5 text-xs">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-foreground">
                    {authUser
                      ? isLiveDb
                        ? "Signed in · Synced to cloud"
                        : "Signed in · Ready to sync"
                      : "Browsing as guest"}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {authUser
                      ? "Private email & verification records are isolated for owner and reviewer only."
                      : "Sign in with Google to save requests, connections, and comments across devices."}
                  </p>
                  {authError ? (
                    <p className="mt-1 text-[11px] text-destructive">{authError}</p>
                  ) : null}
                </div>
                {authUser ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={async () => {
                      await signOutUser();
                      toast.info("Signed out.");
                    }}
                    className="min-h-9 shrink-0 rounded-full text-xs"
                  >
                    <LogOut className="h-3.5 w-3.5" /> Sign out
                  </Button>
                ) : (
                  <Button
                    type="button"
                    size="sm"
                    onClick={async () => {
                      const ok = await signInWithGoogle();
                      if (ok) toast.success("Signed in with Google.");
                    }}
                    className="min-h-9 shrink-0 rounded-full text-xs font-bold"
                  >
                    <LogIn className="h-3.5 w-3.5" /> Sign in with Google
                  </Button>
                )}
              </div>

              {verifiedSupporterTick ? (
                <div className="mt-3 flex items-center gap-2 rounded-2xl border border-[#38bdf8]/30 bg-[#38bdf8]/10 px-3.5 py-2.5 text-xs text-[#7dd3fc]">
                  <VerifiedSupporterTick size="sm" />
                  <span>
                    <strong className="text-foreground">Verified Supporter Tick active</strong> ·{" "}
                    {ugx(totalDonatedUGX)} recorded (demo)
                  </span>
                </div>
              ) : (
                <div className="mt-3 rounded-2xl border border-[#38bdf8]/25 bg-[#38bdf8]/8 px-3.5 py-2.5 text-xs text-[#7dd3fc]">
                  Contribute from <strong className="text-foreground">UGX 1,000</strong> (demo) on
                  the Tuition Feed to earn your glowing Blue Verification Tick.
                </div>
              )}

              <div className="mt-3 flex items-start gap-2.5 rounded-2xl border border-primary/20 bg-accent p-3.5 text-xs leading-relaxed text-foreground">
                <Shield className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <span>
                  <strong>Private by default:</strong> Classmates never see your name or photo on
                  support requests unless you choose to change it.
                </span>
              </div>

              {pendingQueued.length > 0 && (
                <div className="mt-3 rounded-2xl border border-[#f5c97b]/30 bg-[#f5c97b]/10 p-3.5 text-xs text-[#f5c97b]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold">
                      {pendingQueued.length} queued offline donation
                      {pendingQueued.length === 1 ? "" : "s"}
                    </span>
                    {!isOffline && (
                      <button
                        type="button"
                        onClick={() => {
                          const synced = syncQueuedDonations();
                          if (synced > 0)
                            toast.success(
                              `Synced ${synced} demo donation${synced === 1 ? "" : "s"}.`,
                            );
                        }}
                        className="rounded-full bg-primary px-3 py-1 text-[11px] font-bold text-primary-foreground cursor-pointer"
                      >
                        Sync now
                      </button>
                    )}
                  </div>
                  <p className="mt-1 text-[11px]">
                    {pendingQueued.map((q) => `${ugx(q.amountUGX)} (${q.ussdCode})`).join(" · ")}
                  </p>
                </div>
              )}

              <div className="mt-4 space-y-2 border-t border-border pt-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Support standing</span>
                  <span className="font-bold text-primary">{mySupportLabel}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Demo contributions</span>
                  <span className="font-bold text-foreground tabular-nums">
                    {ugx(totalDonatedUGX)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                    <Repeat2 className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                    Tuition appeals reposted
                  </span>
                  <span className="font-bold text-foreground tabular-nums">{myRepostCount}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Connected peers</span>
                  <span className="font-bold text-foreground tabular-nums">
                    {connectedPeers.length}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Circles joined</span>
                  <span className="font-bold text-foreground tabular-nums">
                    {joinedCommunities.length}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">My requests</span>
                  <span className="font-bold text-foreground tabular-nums">
                    {myRequests.length}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Saved opportunities</span>
                  <span className="font-bold text-foreground tabular-nums">
                    {savedOpportunities.length}
                  </span>
                </div>
              </div>

              <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                <Button onClick={openRequestFlow} className="min-h-11 w-full">
                  <PlusCircle className="h-4 w-4" /> New 3-step request
                </Button>
                <Button
                  variant="outline"
                  onClick={() => navigate({ to: "/businesses" })}
                  className="min-h-11 w-full"
                >
                  <Briefcase className="h-4 w-4" /> My businesses
                </Button>
              </div>
            </section>

            {/* Support-ranked Connected Network (LinkedIn style, ranked by support offered) */}
            <section className="rounded-3xl border border-border bg-card p-5 shadow-[var(--shadow-card)]">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-sm font-bold text-foreground">
                  My network · ranked by support
                </h2>
                <span className="text-[11px] font-semibold text-primary tabular-nums">
                  {connectedPeers.length} connected
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Ordered by support offered — starting from reposting tuition needs to reach more
                peers, never follower counts.
              </p>

              {connectedPeers.length === 0 ? (
                <p className="mt-3 rounded-xl bg-secondary/60 p-3 text-xs text-muted-foreground">
                  Connect with peers from public tuition appeals or below so their posts show up
                  first.
                </p>
              ) : (
                <ul className="mt-3 divide-y divide-border/80">
                  {connectedPeers.map(({ person, tier, detail }, idx) => (
                    <li
                      key={person.id}
                      className="flex items-center justify-between gap-2.5 py-2.5 text-xs"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-2.5">
                        <span className="w-4 shrink-0 text-[11px] font-bold text-muted-foreground tabular-nums">
                          {idx + 1}.
                        </span>
                        <UserAvatar name={person.name} size={34} photoKey={person.photoKey} />
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-foreground">{person.name}</p>
                          <p className="truncate text-[11px] font-semibold text-primary">{tier}</p>
                          <p className="truncate text-[11px] text-muted-foreground">{detail}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          toggleConnection(person.id);
                          toast.info(`Removed ${person.name} from your circle`);
                        }}
                        className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-full border border-primary/35 bg-accent px-2.5 text-[11px] font-semibold text-primary"
                      >
                        <UserCheck className="h-3 w-3" aria-hidden="true" />
                        Connected
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              {suggestedPeers.length > 0 ? (
                <div className="mt-3 border-t border-border pt-3">
                  <p className="text-[11px] font-bold text-muted-foreground">
                    Connect with Makerere peers
                  </p>
                  <ul className="mt-2 divide-y divide-border/70">
                    {suggestedPeers.map((person) => (
                      <li
                        key={person.id}
                        className="flex items-center justify-between gap-2 py-2 text-xs"
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-2.5">
                          <UserAvatar name={person.name} size={32} photoKey={person.photoKey} />
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-foreground">{person.name}</p>
                            <p className="truncate text-[11px] text-muted-foreground">
                              {person.college ?? "Makerere"}
                              {person.year ? ` · Year ${person.year}` : ""}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            toggleConnection(person.id);
                            toast.success(`Connected with ${person.name}`);
                          }}
                          className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-full border border-border bg-background px-2.5 text-[11px] font-semibold text-foreground hover:bg-secondary"
                        >
                          <UserPlus className="h-3 w-3" aria-hidden="true" />
                          Connect
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </section>

            {/* Circles to join (moved from home page) */}
            <section className="rounded-3xl border border-border bg-card p-5 shadow-[var(--shadow-card)]">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-sm font-bold text-foreground">Circles to join</h2>
                <Link
                  to="/explore-communities"
                  className="text-xs font-semibold text-primary hover:underline"
                >
                  All
                </Link>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Opt-in only. Never auto-assigned.
              </p>

              <ul className="mt-3 divide-y divide-border/80">
                {suggestedCircles.map((circle) => {
                  const joined = joinedCommunities.includes(circle.id);
                  const shortName =
                    circle.kind === "organization"
                      ? displayPartnerName(circle.id, circle.short)
                      : circle.short;
                  return (
                    <li
                      key={circle.id}
                      className="flex items-center justify-between gap-2 py-2.5 text-xs"
                    >
                      <Link
                        to="/community/$id"
                        params={{ id: circle.id }}
                        className="min-w-0 flex-1 hover:text-primary"
                      >
                        <p className="truncate font-semibold text-foreground">{shortName}</p>
                        <p className="truncate text-[11px] text-muted-foreground tabular-nums">
                          {circle.members.toLocaleString()} members
                        </p>
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          if (!joined) {
                            joinCommunity(circle.id);
                            toast.success(`Joined ${shortName}`);
                          } else {
                            navigate({ to: "/community/$id", params: { id: circle.id } });
                          }
                        }}
                        className={cn(
                          "inline-flex min-h-9 shrink-0 items-center gap-1 rounded-full px-3 text-[11px] font-semibold transition-colors",
                          joined
                            ? "bg-accent text-primary"
                            : "border border-border bg-background text-foreground hover:bg-secondary",
                        )}
                      >
                        {joined ? (
                          <>
                            <Check className="h-3 w-3" aria-hidden="true" />
                            Joined
                          </>
                        ) : (
                          <>
                            <UserPlus className="h-3 w-3" aria-hidden="true" />
                            Join
                          </>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>

            {!onboarded ? (
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#f5c97b]/30 bg-[#f5c97b]/10 p-4">
                <div>
                  <p className="text-sm font-bold text-foreground">Finish 4-step setup</p>
                  <p className="text-xs text-muted-foreground">
                    Pick your Makerere college and circles in under a minute.
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigate({ to: "/onboarding" })}
                  className="min-h-11 shrink-0"
                >
                  Start
                </Button>
              </div>
            ) : null}

            {/* Quick links to secondary tools without cluttering top nav */}
            <div className="rounded-3xl border border-border bg-card p-5 shadow-[var(--shadow-card)]">
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Quick shortcuts
              </p>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                <Link
                  to="/home"
                  className="flex min-h-11 items-center justify-between rounded-xl border border-border px-3.5 text-xs font-semibold text-foreground hover:bg-secondary"
                >
                  Today&apos;s feed <ArrowRight className="h-3.5 w-3.5 text-primary" />
                </Link>
                <Link
                  to="/explore-communities"
                  className="flex min-h-11 items-center justify-between rounded-xl border border-border px-3.5 text-xs font-semibold text-foreground hover:bg-secondary"
                >
                  My circles <ArrowRight className="h-3.5 w-3.5 text-primary" />
                </Link>
                <Link
                  to="/impact"
                  className="flex min-h-11 items-center justify-between rounded-xl border border-border px-3.5 text-xs font-semibold text-foreground hover:bg-secondary"
                >
                  My gift records <ArrowRight className="h-3.5 w-3.5 text-primary" />
                </Link>
                <Link
                  to="/notifications"
                  className="flex min-h-11 items-center justify-between rounded-xl border border-border px-3.5 text-xs font-semibold text-foreground hover:bg-secondary"
                >
                  Reminders <ArrowRight className="h-3.5 w-3.5 text-primary" />
                </Link>
              </div>
            </div>
          </div>

          {/* Right column: My Support Requests + 3 Verification States */}
          <div className="space-y-4">
            <SectionHeader
              title="My support requests"
              subtitle="Track verification ticks and progress at a glance"
            />

            {myRequests.length === 0 ? (
              <EmptyStateCard
                icon={Lock}
                title="No requests yet"
                subtitle="Need help clearing your tuition or exam permit balance? Start a private 3-step request."
                actionLabel="Ask for support"
                onAction={openRequestFlow}
              />
            ) : (
              <div className="space-y-4">
                {myRequests.map((req) => {
                  const steps = getStudentVerificationSteps(req);
                  return (
                    <div key={req.id} className="space-y-2">
                      {/* 3 visual verification state ticks */}
                      <div className="rounded-2xl border border-border bg-card p-3.5 shadow-2xs">
                        <div className="grid gap-2 sm:grid-cols-3">
                          {steps.map((st) => (
                            <div
                              key={st.key}
                              className={cn(
                                "flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-semibold",
                                st.done
                                  ? "bg-accent text-primary"
                                  : "bg-secondary/60 text-muted-foreground",
                              )}
                            >
                              {st.done ? (
                                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#02A95C]" />
                              ) : (
                                <Circle className="h-4 w-4 shrink-0" />
                              )}
                              <span className="leading-tight">{st.label}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                      <SupportRequestCard request={req} />
                    </div>
                  );
                })}
              </div>
            )}

            {/* One clear next step */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4">
              <p className="text-sm font-semibold text-foreground">
                Looking for deadlines or student businesses?
              </p>
              <Button
                variant="outline"
                onClick={() => navigate({ to: "/scholarships" })}
                className="min-h-11"
              >
                Browse scholarships <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* 3-Step Request Modal */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className="max-h-[92vh] max-w-lg overflow-y-auto bg-card">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-[#02A95C]" />
                Ask for support
              </span>
              <span className="rounded-full bg-accent px-3 py-1 text-xs font-bold text-primary">
                Step {step} of 3
              </span>
            </DialogTitle>
          </DialogHeader>

          {/* Visual progress bar (3 ticks) */}
          <div className="grid grid-cols-3 gap-2">
            {[
              { n: 1, label: "1. Amount & why" },
              { n: 2, label: "2. Story" },
              { n: 3, label: "3. Prove safely" },
            ].map((item) => (
              <div key={item.n} className="space-y-1">
                <div
                  className={cn(
                    "h-2 rounded-full transition-colors",
                    step >= item.n ? "bg-[#02A95C]" : "bg-secondary",
                  )}
                />
                <p
                  className={cn(
                    "text-[11px] font-semibold",
                    step === item.n ? "text-foreground" : "text-muted-foreground",
                  )}
                >
                  {item.label}
                </p>
              </div>
            ))}
          </div>

          {/* STEP 1: How much and why */}
          {step === 1 ? (
            <div className="space-y-4 pt-1">
              <div>
                <p className="mb-2 text-xs font-bold text-foreground">
                  What do you need help with?
                </p>
                <div className="flex flex-wrap gap-2">
                  {REASON_OPTIONS.map((opt) => (
                    <button
                      key={opt.category}
                      type="button"
                      onClick={() => handleSelectReason(opt)}
                      className={cn(
                        "min-h-11 rounded-full border px-4 text-xs font-bold transition-colors",
                        category === opt.category
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-secondary text-foreground hover:bg-secondary/80",
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {category !== "Mentorship" ? (
                <div>
                  <label className="text-xs font-bold text-foreground">How much (UGX)?</label>
                  <div className="mt-2 grid grid-cols-4 gap-2">
                    {AMOUNT_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => {
                          setAmountText(preset);
                          setError(null);
                        }}
                        className={cn(
                          "min-h-11 rounded-xl border text-xs font-bold",
                          amountText === preset
                            ? "border-primary bg-accent text-primary"
                            : "border-border bg-background text-foreground hover:bg-secondary",
                        )}
                      >
                        {Number(preset) >= 1000000 ? "1M" : `${Math.round(Number(preset) / 1000)}k`}
                      </button>
                    ))}
                  </div>
                  <input
                    type="number"
                    value={amountText}
                    onChange={(e) => {
                      setAmountText(e.target.value.replace(/\D/g, ""));
                      setError(null);
                    }}
                    placeholder="Enter amount in UGX"
                    className="mt-2 h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none"
                  />
                </div>
              ) : null}

              {/* Where the money goes (Tuition defaults to Institution + PRN) */}
              <div className="space-y-2 rounded-2xl border border-border bg-secondary/45 p-3.5">
                <p className="text-xs font-bold text-foreground">Where the money goes</p>
                {category === "Tuition" ? (
                  <>
                    <p className="text-xs text-foreground">
                      <strong>Institution</strong> — paid against your Makerere Payment Reference
                      Number (PRN).
                    </p>
                    <p className="text-[11px] font-semibold text-[#f5c97b]">
                      Planned: subject to agreement with the institution
                    </p>
                    <input
                      type="text"
                      value={prnInput}
                      onChange={(e) => setPrnInput(e.target.value)}
                      placeholder="Makerere PRN from Bills & Invoices (optional in demo)"
                      className="h-11 w-full rounded-xl border border-border bg-background px-3 text-xs text-foreground focus:border-primary focus:outline-none"
                    />
                  </>
                ) : (
                  <div className="grid gap-1.5">
                    {(Object.keys(DISBURSEMENT_META) as DisbursementMode[]).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setDisbursement(mode)}
                        className={cn(
                          "min-h-11 rounded-xl border px-3 py-2 text-left text-xs font-semibold",
                          disbursement === mode
                            ? "border-primary bg-accent text-primary"
                            : "border-border bg-card text-foreground",
                        )}
                      >
                        {DISBURSEMENT_META[mode].label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : null}

          {/* STEP 2: Your story in plain words */}
          {step === 2 ? (
            <div className="space-y-4 pt-1">
              <div>
                <label className="text-xs font-bold text-foreground">
                  Short headline (e.g., Semester 2 exam permit balance)
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    setError(null);
                  }}
                  placeholder="What does this help you pay for?"
                  className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-foreground">
                  Why this matters right now
                </label>
                <textarea
                  rows={3}
                  value={why}
                  onChange={(e) => {
                    setWhy(e.target.value);
                    setError(null);
                  }}
                  placeholder="One or two plain sentences (e.g., Helps me sit my Year 2 finals next week)."
                  className="mt-1.5 w-full rounded-xl border border-border bg-background p-3 text-sm text-foreground focus:border-primary focus:outline-none"
                />
              </div>

              <div>
                <p className="mb-1.5 text-xs font-bold text-foreground">Year of study</p>
                <div className="grid grid-cols-4 gap-2">
                  {["Year 1", "Year 2", "Year 3", "Year 4"].map((yr) => (
                    <button
                      key={yr}
                      type="button"
                      onClick={() => setYearOfStudy(yr)}
                      className={cn(
                        "min-h-10 rounded-xl border text-xs font-bold transition-colors",
                        yearOfStudy === yr
                          ? "border-primary bg-accent text-primary"
                          : "border-border bg-background text-foreground hover:bg-secondary",
                      )}
                    >
                      {yr}
                    </button>
                  ))}
                </div>
              </div>

              {/* Privacy defaults to Private with "Change" link */}
              <div className="rounded-2xl border border-border bg-accent p-3.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <EyeOff className="h-4 w-4 text-primary" />
                    <span className="font-bold text-foreground">
                      {DISCLOSURE_META[disclosure].label} · {AUDIENCE_META[audience].label}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowPrivacyChange((v) => !v)}
                    className="inline-flex min-h-11 items-center px-2 text-xs font-bold text-primary underline"
                  >
                    {showPrivacyChange ? "Done" : "Change"}
                  </button>
                </div>
                <p className="mt-0.5 text-muted-foreground">
                  {disclosure === "shielded-alias"
                    ? "Your name and photo stay hidden from classmates. Switch to Verified network if you want full peer reach."
                    : DISCLOSURE_META[disclosure].subtitle}
                </p>

                {showPrivacyChange ? (
                  <div className="mt-3 space-y-3 border-t border-border pt-3">
                    <div className="space-y-1.5">
                      <p className="font-bold text-foreground">Privacy setting</p>
                      {(Object.keys(DISCLOSURE_META) as DisclosureLevel[]).map((lvl) => (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() => setDisclosure(lvl)}
                          className={cn(
                            "min-h-11 w-full rounded-xl border px-3 py-2 text-left text-xs",
                            disclosure === lvl
                              ? "border-primary bg-card font-bold text-primary"
                              : "border-border bg-card/70 text-foreground",
                          )}
                        >
                          {DISCLOSURE_META[lvl].label} — {DISCLOSURE_META[lvl].subtitle}
                        </button>
                      ))}
                    </div>

                    <div className="space-y-1.5">
                      <p className="font-bold text-foreground">Who can see this</p>
                      {(Object.keys(AUDIENCE_META) as AudienceScope[]).map((scope) => (
                        <button
                          key={scope}
                          type="button"
                          onClick={() => setAudience(scope)}
                          className={cn(
                            "min-h-11 w-full rounded-xl border px-3 py-2 text-left text-xs",
                            audience === scope
                              ? "border-primary bg-card font-bold text-primary"
                              : "border-border bg-card/70 text-foreground",
                          )}
                        >
                          {AUDIENCE_META[scope].label}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}

                {disclosure !== "shielded-alias" ? (
                  <div className="mt-3 space-y-2 border-t border-border pt-3">
                    <p className="font-bold text-foreground">
                      Preferred display photo (optional, shown on Home feed)
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      Demo: stored locally in your browser only. Pick a portrait you want peers to
                      see — never upload your portal fee slip here.
                    </p>
                    {displayPhotoUrl ? (
                      <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-2">
                        <img
                          src={displayPhotoUrl}
                          alt="Selected display preview"
                          className="h-14 w-14 shrink-0 rounded-lg object-cover object-top"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-foreground">Photo ready</p>
                          <p className="text-[11px] text-muted-foreground">
                            Will display on Home after verification.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setDisplayPhotoUrl(undefined)}
                          className="min-h-10 rounded-lg px-2.5 text-xs font-semibold text-destructive hover:bg-secondary"
                        >
                          Remove
                        </button>
                      </div>
                    ) : (
                      <label className="flex min-h-12 cursor-pointer items-center justify-between gap-2 rounded-xl border border-dashed border-primary/45 bg-card px-3 py-2 hover:bg-secondary/50">
                        <span className="flex items-center gap-2 text-xs font-semibold text-foreground">
                          <Camera className="h-4 w-4 shrink-0 text-primary" />
                          Choose a photo to display with your post
                        </span>
                        <span className="inline-flex min-h-9 items-center gap-1 rounded-full bg-secondary px-3 text-[11px] font-bold text-foreground">
                          <Upload className="h-3 w-3" />
                          Pick
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          className="sr-only"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            e.target.value = "";
                            if (!file) return;
                            const reader = new FileReader();
                            reader.onload = () => {
                              const raw = typeof reader.result === "string" ? reader.result : "";
                              if (!raw) return;
                              const img = new Image();
                              img.onload = () => {
                                const maxW = 640;
                                const scale = Math.min(1, maxW / (img.width || maxW));
                                const canvas = document.createElement("canvas");
                                canvas.width = Math.max(1, Math.round(img.width * scale));
                                canvas.height = Math.max(1, Math.round(img.height * scale));
                                const ctx = canvas.getContext("2d");
                                if (ctx) {
                                  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                                  setDisplayPhotoUrl(canvas.toDataURL("image/jpeg", 0.72));
                                } else {
                                  setDisplayPhotoUrl(raw);
                                }
                              };
                              img.src = raw;
                            };
                            reader.readAsDataURL(file);
                          }}
                        />
                      </label>
                    )}
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}

          {/* STEP 3: Prove it's you, safely (SIMULATED upload — nothing stored) */}
          {step === 3 ? (
            <div className="space-y-3.5 pt-1">
              <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#f5c97b]/30 bg-[#f5c97b]/10 px-3.5 py-2.5 text-xs">
                <span className="font-bold text-[#f5c97b]">Demo: no photo is stored</span>
                <span className="rounded-full bg-secondary px-2.5 py-0.5 font-extrabold text-foreground">
                  Today&apos;s code: {todaysCode}
                </span>
              </div>

              <div className="space-y-2 rounded-2xl border border-border bg-secondary/45 p-3.5 text-xs leading-relaxed text-foreground">
                <p className="font-bold">What to include in your photo:</p>
                <ul className="space-y-1 text-muted-foreground">
                  <li>• Your student portal &ldquo;Bills and Invoices&rdquo; page</li>
                  <li>
                    • Name, student number, programme, balance, and payment reference number (PRN)
                  </li>
                  <li>
                    • Today&apos;s code (<strong>{todaysCode}</strong>) written on paper beside the
                    screen
                  </li>
                </ul>
                <p className="pt-1 font-semibold text-primary">
                  Only the Ed-Bridge team sees this, never donors or classmates. We delete it after
                  checking.
                </p>
              </div>

              {/* Simulated file input — never stores, sends, or previews image */}
              <label className="flex min-h-14 cursor-pointer items-center justify-between gap-3 rounded-2xl border-2 border-dashed border-primary/45 bg-background p-4 hover:bg-secondary/50">
                <span className="flex items-center gap-3 text-xs font-semibold text-foreground">
                  <Camera className="h-5 w-5 shrink-0 text-[#02A95C]" />
                  <span>
                    {simulatedPhotoReady
                      ? "Demo check attached (nothing saved or uploaded)"
                      : "Tap to pick a photo (Demo: no photo is stored)"}
                  </span>
                </span>
                <span className="inline-flex min-h-11 items-center gap-1 rounded-full bg-secondary px-3 text-xs font-bold text-foreground">
                  <Upload className="h-3.5 w-3.5" />
                  {simulatedPhotoReady ? "Ready" : "Choose"}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(e) => {
                    const hasFile = Boolean(e.target.files && e.target.files.length > 0);
                    // Clear immediately so no file reference or bytes are kept
                    e.target.value = "";
                    if (hasFile) {
                      setSimulatedPhotoReady(true);
                      setError(null);
                    }
                  }}
                />
              </label>

              {!simulatedPhotoReady ? (
                <button
                  type="button"
                  onClick={() => {
                    setSimulatedPhotoReady(true);
                    setError(null);
                  }}
                  className="min-h-11 w-full rounded-xl border border-border bg-secondary/45 px-3 text-xs font-semibold text-foreground hover:bg-secondary"
                >
                  Or mark demo check ready without picking a file
                </button>
              ) : null}

              <label className="flex min-h-12 cursor-pointer items-start gap-2.5 rounded-xl border border-border bg-background p-3 text-xs leading-relaxed">
                <input
                  type="checkbox"
                  checked={consentConfirmed}
                  onChange={(e) => {
                    setConsentConfirmed(e.target.checked);
                    setError(null);
                  }}
                  className="mt-0.5 h-5 w-5 shrink-0 accent-[#027A43]"
                />
                <span className="text-foreground">
                  I agree to private checks by the Ed-Bridge team, and I understand submitting does
                  not guarantee financial aid.
                </span>
              </label>
            </div>
          ) : null}

          {error ? <p className="text-xs font-bold text-destructive">{error}</p> : null}

          <DialogFooter className="gap-2">
            {step > 1 ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setError(null);
                  setStep((s) => (s === 3 ? 2 : 1));
                }}
                className="min-h-11"
              >
                Back
              </Button>
            ) : (
              <Button
                type="button"
                variant="ghost"
                onClick={() => setShowCreateDialog(false)}
                className="min-h-11"
              >
                Cancel
              </Button>
            )}

            {step < 3 ? (
              <Button type="button" onClick={handleNextStep} className="min-h-11">
                Continue <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button type="button" onClick={handleSubmit} className="min-h-11">
                Submit privately
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
