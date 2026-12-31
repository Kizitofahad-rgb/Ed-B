import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  BadgeCheck,
  Bookmark,
  Briefcase,
  Camera,
  Check,
  CheckCircle2,
  Circle,
  Clock,
  EyeOff,
  Loader2,
  Lock,
  LogIn,
  LogOut,
  Pencil,
  PlusCircle,
  Repeat2,
  Share2,
  Shield,
  Sparkles,
  Upload,
  UserCheck,
  UserPlus,
  Users,
} from "lucide-react";
import { AppShell } from "@/components/edbridge/AppShell";
import { VerifiedSupporterTick } from "@/components/edbridge/VerifiedSupporterTick";
import { EmptyStateCard, SupportRequestCard, UserAvatar } from "@/components/edbridge/pieces";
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
import { formatSupportMilestone, rankSuggestedPeople } from "@/lib/edbridge/feedAlgorithm";
import { compressAvatarToDataUrl } from "@/lib/edbridge/imageUpload";
import { useEdBridge } from "@/lib/edbridge/store";
import {
  EDUCATION_LEVELS,
  UGANDA_UNIVERSITIES,
  findUniversity,
  getYearOptionsForLevel,
} from "@/lib/edbridge/ugandaUniversities";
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
    opportunities,
    joinedCommunities,
    user,
    directoryUsers,
    acceptedConnectionIds,
    incomingConnectionInvites,
    outgoingConnectionInvites,
    getConnectionStatus,
    sendConnectionInvite,
    acceptConnectionInvite,
    declineConnectionInvite,
    removeConnection,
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
    cloudProfile,
    profileNeedsSetup,
    isAdmin,
    authError,
    signInWithGoogle,
    signOutUser,
    saveUserProfile,
    createRequest,
    joinCommunity,
  } = useEdBridge();
  const pendingQueued = queuedDonations.filter((q) => q.status === "queued");
  const guestSampleUser = peopleById[CURRENT_USER_ID];
  const displayName = authUser
    ? cloudProfile?.displayName || authUser.displayName || "New Member"
    : guestSampleUser?.name || "Guest Preview";
  const displayUsername = authUser ? cloudProfile?.username || "" : "";
  const displayBio = authUser ? cloudProfile?.bio || "" : guestSampleUser?.bio || "";
  const realAvatarUrl = authUser
    ? cloudProfile?.avatarDataUrl || cloudProfile?.photoURL || authUser.photoURL || null
    : undefined;
  const academicLine = authUser
    ? [
        cloudProfile?.universityName,
        cloudProfile?.college,
        cloudProfile?.course,
        cloudProfile?.year,
      ]
        .filter(Boolean)
        .join(" · ") ||
      cloudProfile?.headline ||
      (profileNeedsSetup ? "Finish setting up your campus profile" : "Ed-Bridge Member")
    : [
        guestSampleUser?.college,
        guestSampleUser?.course,
        guestSampleUser?.year ? `Year ${guestSampleUser.year}` : "",
      ]
        .filter(Boolean)
        .join(" · ");
  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [profileTab, setProfileTab] = useState<"reshares" | "requests" | "saved" | "network">(
    "reshares",
  );
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [editSaving, setEditSaving] = useState(false);
  const [editName, setEditName] = useState("");
  const [editUsername, setEditUsername] = useState("");
  const [editBio, setEditBio] = useState("");
  const [editUniId, setEditUniId] = useState("");
  const [editCollege, setEditCollege] = useState("");
  const [editLevel, setEditLevel] = useState("");
  const [editCourse, setEditCourse] = useState("");
  const [editYear, setEditYear] = useState("");

  const openEditProfile = () => {
    setEditName(cloudProfile?.displayName || authUser?.displayName || "");
    setEditUsername(cloudProfile?.username || "");
    setEditBio(cloudProfile?.bio || "");
    setEditUniId(cloudProfile?.universityId || "");
    setEditCollege(cloudProfile?.college || "");
    setEditLevel(cloudProfile?.educationLevel || "");
    setEditCourse(cloudProfile?.course || "");
    setEditYear(cloudProfile?.year || "");
    setEditProfileOpen(true);
  };

  const handleAvatarUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const dataUrl = await compressAvatarToDataUrl(file);
      const ok = await saveUserProfile({ avatarDataUrl: dataUrl });
      if (ok) {
        toast.success("Profile photo updated.");
      } else {
        toast.message("Photo preview updated on this device.");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update photo.");
    } finally {
      setUploadingAvatar(false);
      if (avatarInputRef.current) avatarInputRef.current.value = "";
    }
  };

  const handleSaveEditProfile = async () => {
    if (editName.trim().length < 2) {
      toast.error("Please enter a display name.");
      return;
    }
    setEditSaving(true);
    const uniObj = findUniversity(editUniId);
    const ok = await saveUserProfile({
      displayName: editName.trim(),
      username: editUsername,
      bio: editBio.trim(),
      universityId: editUniId,
      universityName: uniObj ? uniObj.shortName : cloudProfile?.universityName || "",
      college: editCollege.trim(),
      educationLevel: editLevel,
      course: editCourse.trim(),
      year: editYear,
      profileCompleted: Boolean(editUniId || editCourse.trim() || cloudProfile?.profileCompleted),
    });
    setEditSaving(false);
    if (ok) {
      setEditProfileOpen(false);
      toast.success("Profile saved.");
    } else {
      toast.error("Could not save changes. Check your connection.");
    }
  };

  const myRequests = requests.filter((r) =>
    authUser ? r.personId === authUser.uid : r.personId === CURRENT_USER_ID,
  );
  const resharedRequests = requests.filter((r) => repostedRequestIds.includes(r.id));
  const savedOppItems = opportunities.filter((o) => savedOpportunities.includes(o.id));
  const financialPeopleSupported = impact.filter((ev) => ev.type === "financial").length;
  const peerActionsCount = impact.filter((ev) => ev.type !== "join").length;
  const totalSupportedCount = Math.max(financialPeopleSupported, peerActionsCount);

  const resolveMemberMeta = (id: string) => {
    const dir = directoryUsers.find((u) => u.uid === id);
    if (dir) {
      return {
        id: dir.uid,
        name: dir.displayName,
        headline: dir.headline || dir.course || dir.universityName || "Ed-Bridge Member",
        universityLine: [dir.universityName, dir.college].filter(Boolean).join(" · "),
        photoUrl: dir.avatarDataUrl || dir.photoURL || undefined,
        photoKey: undefined,
        isSupporter: (dir.totalDonatedUGX ?? 0) > 0,
      };
    }
    const seed = peopleById[id];
    if (seed) {
      return {
        id: seed.id,
        name: seed.name,
        headline: seed.headline,
        universityLine: [seed.college ?? "Makerere", seed.year ? `Year ${seed.year}` : ""]
          .filter(Boolean)
          .join(" · "),
        photoUrl: undefined,
        photoKey: seed.photoKey,
        isSupporter: seed.offers.includes("financial"),
      };
    }
    return {
      id,
      name: "Campus Member",
      headline: "Verified Ed-Bridge network",
      universityLine: "",
      photoUrl: undefined,
      photoKey: undefined,
      isSupporter: false,
    };
  };

  const connectedPeers = acceptedConnectionIds
    .filter((id) => id !== CURRENT_USER_ID && id !== authUser?.uid)
    .map((id) => resolveMemberMeta(id))
    .sort((a, b) => Number(b.isSupporter) - Number(a.isSupporter));

  const incomingInviteCards = incomingConnectionInvites.map((edge) => ({
    edge,
    member: resolveMemberMeta(edge.ownerId),
  }));

  const outgoingInviteIds = Array.from(new Set(outgoingConnectionInvites.map((e) => e.targetId)));
  const outgoingInviteCards = outgoingInviteIds.map((id) => resolveMemberMeta(id));

  const suggestedPeople = rankSuggestedPeople({
    viewerUid: authUser?.uid ?? null,
    viewerProfile: cloudProfile,
    fallbackViewer: user,
    viewerCircles: joinedCommunities,
    directoryUsers,
    seedPeople: people.filter((p) => p.id !== CURRENT_USER_ID),
    excludedIds: [
      ...acceptedConnectionIds,
      ...incomingConnectionInvites.map((e) => e.ownerId),
      ...outgoingInviteIds,
    ],
    maxResults: 6,
  });

  const suggestedCircles = communities
    .filter((c) => c.kind !== "organization" || c.id === "mak-alumni")
    .slice(0, 5);

  const handleShareProfile = async () => {
    const shareUrl = `${window.location.origin}/student`;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        toast.success("Profile link copied.");
      } else {
        toast.info("Share this page URL with your campus circle.");
      }
    } catch {
      toast.info("Share this page URL with your campus circle.");
    }
  };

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
    cloudProfile?.year || (guestSampleUser?.year ? `Year ${guestSampleUser.year}` : "Year 2"),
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
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-6 sm:px-6 lg:py-8">
        {/* Clean Instagram-Inspired Profile Header — Zero Repetition */}
        <section className="flex flex-col gap-5">
          <div className="flex items-center gap-5 sm:gap-9">
            {/* Avatar with Mint Ring + 1-Tap Upload */}
            <div className="relative shrink-0">
              <div className="rounded-full p-1 ring-2 ring-primary/55">
                <UserAvatar
                  name={displayName}
                  size={88}
                  className="sm:h-24 sm:w-24"
                  photoKey={authUser ? undefined : guestSampleUser?.photoKey}
                  photoUrl={realAvatarUrl}
                />
              </div>
              {authUser ? (
                <>
                  <button
                    type="button"
                    disabled={uploadingAvatar}
                    onClick={() => avatarInputRef.current?.click()}
                    title="Change profile photo"
                    aria-label="Change profile photo"
                    className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full border-2 border-background bg-primary text-primary-foreground shadow-md transition-transform hover:scale-105 cursor-pointer"
                  >
                    {uploadingAvatar ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Camera className="h-3.5 w-3.5" />
                    )}
                  </button>
                  <input
                    ref={avatarInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => void handleAvatarUpload(e.target.files?.[0])}
                  />
                </>
              ) : null}
            </div>

            {/* Name + Single 4-Stat Strip */}
            <div className="min-w-0 flex-1 space-y-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <h1 className="truncate font-display text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">
                    {displayName}
                  </h1>
                  {verifiedSupporterTick ? <VerifiedSupporterTick size="sm" /> : null}
                  {authUser ? (
                    <BadgeCheck className="h-4 w-4 shrink-0 text-primary" aria-label="Verified" />
                  ) : null}
                </div>
                {displayUsername ? (
                  <p className="text-xs font-medium text-primary">@{displayUsername}</p>
                ) : !authUser ? (
                  <p className="text-xs text-muted-foreground">Guest preview</p>
                ) : null}
              </div>

              <div className="grid grid-cols-4 gap-2 sm:max-w-md sm:gap-4">
                <button
                  type="button"
                  onClick={() => setProfileTab("network")}
                  className="min-w-0 text-left transition-opacity hover:opacity-80 cursor-pointer"
                >
                  <p className="font-display text-base font-extrabold text-foreground tabular-nums sm:text-lg">
                    {connectedPeers.length}
                  </p>
                  <p className="truncate text-[11px] text-muted-foreground">Connections</p>
                </button>
                <div className="min-w-0 text-left">
                  <p className="font-display text-base font-extrabold text-primary tabular-nums sm:text-lg">
                    {formatSupportMilestone(totalSupportedCount)}
                  </p>
                  <p className="truncate text-[11px] text-muted-foreground">Supported</p>
                </div>
                <button
                  type="button"
                  onClick={() => setProfileTab("reshares")}
                  className="min-w-0 text-left transition-opacity hover:opacity-80 cursor-pointer"
                >
                  <p className="font-display text-base font-extrabold text-foreground tabular-nums sm:text-lg">
                    {resharedRequests.length}
                  </p>
                  <p className="truncate text-[11px] text-muted-foreground">Reshares</p>
                </button>
                <button
                  type="button"
                  onClick={() => setProfileTab("requests")}
                  className="min-w-0 text-left transition-opacity hover:opacity-80 cursor-pointer"
                >
                  <p className="font-display text-base font-extrabold text-foreground tabular-nums sm:text-lg">
                    {myRequests.length}
                  </p>
                  <p className="truncate text-[11px] text-muted-foreground">Requests</p>
                </button>
              </div>
            </div>
          </div>

          {/* Bio + Quiet Unboxed Academic Identity */}
          <div className="space-y-1.5">
            {academicLine ? (
              <p className="text-xs font-medium text-foreground/90">{academicLine}</p>
            ) : null}
            {displayBio ? (
              <p className="max-w-xl text-sm leading-relaxed text-muted-foreground">{displayBio}</p>
            ) : null}
            <p className="text-[11px] text-muted-foreground">
              Private by default on support appeals
              {totalDonatedUGX > 0 ? ` · ${ugx(totalDonatedUGX)} backed (demo)` : ""}
              {isAdmin ? " · Reviewer" : ""}
            </p>
            {authError ? <p className="text-xs text-destructive">{authError}</p> : null}
          </div>

          {/* Single Action Row */}
          <div className="flex flex-wrap items-center gap-2">
            {authUser ? (
              <Button
                type="button"
                variant="outline"
                onClick={openEditProfile}
                className="min-h-10 rounded-xl px-4 text-xs font-bold"
              >
                <Pencil className="h-3.5 w-3.5" /> Edit profile
              </Button>
            ) : null}
            <Button
              type="button"
              onClick={openRequestFlow}
              className="min-h-10 rounded-xl px-4 text-xs font-bold"
            >
              <PlusCircle className="h-3.5 w-3.5" /> Ask for support
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => void handleShareProfile()}
              className="min-h-10 rounded-xl px-4 text-xs font-semibold"
            >
              <Share2 className="h-3.5 w-3.5" /> Share profile
            </Button>
            {authUser ? (
              <Button
                type="button"
                variant="ghost"
                onClick={async () => {
                  await signOutUser();
                  toast.info("Signed out.");
                }}
                className="min-h-10 rounded-xl px-3 text-xs text-muted-foreground hover:text-foreground"
              >
                <LogOut className="h-3.5 w-3.5" /> Sign out
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                onClick={async () => {
                  const ok = await signInWithGoogle();
                  if (ok) toast.success("Signed in with Google.");
                }}
                className="min-h-10 rounded-xl px-4 text-xs font-bold"
              >
                <LogIn className="h-3.5 w-3.5" /> Sign in / Sign up with Google
              </Button>
            )}
          </div>

          {/* Incoming Connection Requests Strip (shown only when invitations exist) */}
          {incomingInviteCards.length > 0 ? (
            <div className="rounded-2xl border border-primary/30 bg-accent/60 p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-foreground">
                  Connection requests ({incomingInviteCards.length})
                </p>
                <button
                  type="button"
                  onClick={() => setProfileTab("network")}
                  className="text-xs font-semibold text-primary hover:underline cursor-pointer"
                >
                  View all
                </button>
              </div>
              <ul className="mt-3 space-y-2.5">
                {incomingInviteCards.slice(0, 3).map(({ edge, member }) => (
                  <li key={edge.id} className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <UserAvatar
                        name={member.name}
                        size={36}
                        photoKey={member.photoKey}
                        photoUrl={member.photoUrl}
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-foreground">{member.name}</p>
                        <p className="truncate text-[11px] text-muted-foreground">
                          {member.universityLine || member.headline}
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => {
                          acceptConnectionInvite(edge.ownerId);
                          toast.success(`Connected with ${member.name}`);
                        }}
                        className="min-h-9 rounded-xl px-3 text-xs font-bold"
                      >
                        Accept
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          declineConnectionInvite(edge.ownerId);
                          toast.info("Request declined");
                        }}
                        className="min-h-9 rounded-xl px-3 text-xs"
                      >
                        Decline
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {profileNeedsSetup || (!authUser && !onboarded) ? (
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-primary/30 bg-card px-4 py-3.5">
              <div className="min-w-0">
                <p className="inline-flex items-center gap-1.5 text-sm font-bold text-foreground">
                  <Sparkles className="h-4 w-4 text-primary" />
                  {authUser ? "Finish your campus profile" : "Set up your campus profile"}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  Add your university, school, course, and photo to build your real circle.
                </p>
              </div>
              <Button
                size="sm"
                onClick={() => navigate({ to: "/onboarding" })}
                className="min-h-10 shrink-0 rounded-xl px-4 text-xs font-bold"
              >
                Start
              </Button>
            </div>
          ) : null}

          {pendingQueued.length > 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-500/30 bg-amber-500/12 px-4 py-3 text-xs text-[#B45309]">
              <span>
                <strong>
                  {pendingQueued.length} queued offline donation
                  {pendingQueued.length === 1 ? "" : "s"}
                </strong>{" "}
                · {pendingQueued.map((q) => `${ugx(q.amountUGX)}`).join(", ")}
              </span>
              {!isOffline ? (
                <button
                  type="button"
                  onClick={() => {
                    const synced = syncQueuedDonations();
                    if (synced > 0) {
                      toast.success(`Synced ${synced} demo donation${synced === 1 ? "" : "s"}.`);
                    }
                  }}
                  className="rounded-xl bg-primary px-3 py-1.5 text-[11px] font-bold text-primary-foreground cursor-pointer"
                >
                  Sync now
                </button>
              ) : null}
            </div>
          ) : null}
        </section>

        {/* Instagram-Clean Bottom-Border 4-Tab Bar */}
        <section className="space-y-5">
          <div
            role="tablist"
            aria-label="Profile sections"
            className="flex items-center justify-between border-b border-border sm:justify-start sm:gap-2"
          >
            {(
              [
                { id: "reshares", label: "Reshares", icon: Repeat2 },
                { id: "requests", label: "Requests", icon: Shield },
                { id: "saved", label: "Saved", icon: Bookmark },
                { id: "network", label: "Network", icon: Users },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = profileTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setProfileTab(tab.id)}
                  className={cn(
                    "relative -mb-px flex min-h-12 flex-1 items-center justify-center gap-1.5 border-b-2 px-3 text-xs font-bold transition-colors sm:flex-initial sm:px-5 cursor-pointer",
                    active
                      ? "border-primary text-primary"
                      : "border-transparent text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{tab.label}</span>
                  {tab.id === "network" && incomingInviteCards.length > 0 ? (
                    <span
                      className="h-2 w-2 rounded-full bg-primary"
                      aria-label="Pending requests"
                    />
                  ) : null}
                </button>
              );
            })}
          </div>

          {profileTab === "reshares" ? (
            resharedRequests.length === 0 ? (
              <EmptyStateCard
                icon={Repeat2}
                title="No reshares yet"
                subtitle="When you repost a verified tuition appeal, it appears here so your circle can discover it too."
                actionLabel="Browse tuition feed"
                onAction={() => navigate({ to: "/" })}
              />
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {resharedRequests.map((req) => (
                  <SupportRequestCard key={req.id} request={req} />
                ))}
              </div>
            )
          ) : null}

          {profileTab === "requests" ? (
            myRequests.length === 0 ? (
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
                      <div className="grid gap-2 sm:grid-cols-3">
                        {steps.map((st) => (
                          <div
                            key={st.key}
                            className={cn(
                              "flex items-center gap-2 rounded-xl border border-border px-3 py-2 text-xs font-semibold",
                              st.done
                                ? "border-primary/25 bg-accent text-primary"
                                : "bg-card text-muted-foreground",
                            )}
                          >
                            {st.done ? (
                              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#EB6424]" />
                            ) : (
                              <Circle className="h-4 w-4 shrink-0" />
                            )}
                            <span className="leading-tight">{st.label}</span>
                          </div>
                        ))}
                      </div>
                      <SupportRequestCard request={req} />
                    </div>
                  );
                })}
              </div>
            )
          ) : null}

          {profileTab === "saved" ? (
            savedOppItems.length === 0 ? (
              <EmptyStateCard
                icon={Bookmark}
                title="Nothing saved yet"
                subtitle="Bookmark scholarships or student businesses to revisit them anytime."
                actionLabel="Browse scholarships"
                onAction={() => navigate({ to: "/scholarships" })}
              />
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {savedOppItems.map((opp) => (
                  <article
                    key={opp.id}
                    className="rounded-2xl border border-border bg-card p-4 shadow-[var(--shadow-card)]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <span className="text-[11px] font-bold text-primary">{opp.kind}</span>
                        <h3 className="mt-0.5 text-sm font-bold text-foreground">{opp.title}</h3>
                        <p className="text-xs text-muted-foreground">
                          {opp.org} · {opp.location}
                        </p>
                      </div>
                      <span className="shrink-0 text-[11px] font-semibold text-muted-foreground tabular-nums">
                        {opp.closesInDays}d left
                      </span>
                    </div>
                    <p className="mt-2 line-clamp-2 text-xs text-muted-foreground">{opp.summary}</p>
                  </article>
                ))}
              </div>
            )
          ) : null}

          {profileTab === "network" ? (
            <div className="space-y-6">
              {/* Accepted Connections */}
              <div>
                <h2 className="font-display text-sm font-bold text-foreground">
                  Connected ({connectedPeers.length})
                </h2>
                {connectedPeers.length === 0 ? (
                  <p className="mt-2 text-xs text-muted-foreground">
                    No connections yet. Send an invite below or from the tuition feed.
                  </p>
                ) : (
                  <ul className="mt-3 divide-y divide-border/80 rounded-2xl border border-border bg-card px-4">
                    {connectedPeers.map((member) => (
                      <li
                        key={member.id}
                        className="flex items-center justify-between gap-3 py-3 text-xs"
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          <UserAvatar
                            name={member.name}
                            size={40}
                            photoKey={member.photoKey}
                            photoUrl={member.photoUrl}
                          />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-foreground">
                              {member.name}
                            </p>
                            <p className="truncate text-[11px] text-muted-foreground">
                              {member.universityLine || member.headline}
                              {member.isSupporter ? " · Tuition Backer" : ""}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            removeConnection(member.id);
                            toast.info(`Removed ${member.name}`);
                          }}
                          className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-xl border border-primary/35 bg-accent px-3 text-[11px] font-semibold text-primary cursor-pointer"
                        >
                          <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                          Connected
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Outgoing Pending Invites */}
              {outgoingInviteCards.length > 0 ? (
                <div>
                  <h2 className="font-display text-sm font-bold text-foreground">
                    Pending sent ({outgoingInviteCards.length})
                  </h2>
                  <ul className="mt-3 divide-y divide-border/80 rounded-2xl border border-border bg-card px-4">
                    {outgoingInviteCards.map((member) => (
                      <li
                        key={member.id}
                        className="flex items-center justify-between gap-3 py-3 text-xs"
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          <UserAvatar
                            name={member.name}
                            size={38}
                            photoKey={member.photoKey}
                            photoUrl={member.photoUrl}
                          />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-foreground">
                              {member.name}
                            </p>
                            <p className="truncate text-[11px] text-muted-foreground">
                              Waiting for acceptance
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            removeConnection(member.id);
                            toast.info("Request canceled");
                          }}
                          className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-xl border border-border bg-secondary px-3 text-[11px] font-semibold text-muted-foreground hover:text-foreground cursor-pointer"
                        >
                          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                          Pending
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {/* People You May Know */}
              {suggestedPeople.length > 0 ? (
                <div>
                  <h2 className="font-display text-sm font-bold text-foreground">
                    People you may know
                  </h2>
                  <ul className="mt-3 divide-y divide-border/80 rounded-2xl border border-border bg-card px-4">
                    {suggestedPeople.map((person) => {
                      const status = getConnectionStatus(person.id);
                      return (
                        <li
                          key={person.id}
                          className="flex items-center justify-between gap-3 py-3 text-xs"
                        >
                          <div className="flex min-w-0 flex-1 items-center gap-3">
                            <UserAvatar
                              name={person.name}
                              size={40}
                              photoKey={person.photoKey}
                              photoUrl={person.photoUrl}
                            />
                            <div className="min-w-0">
                              <p className="truncate text-sm font-bold text-foreground">
                                {person.name}
                              </p>
                              <p className="truncate text-[11px] text-primary">
                                {person.sharedReason}
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              if (status === "pending") {
                                removeConnection(person.id);
                                toast.info("Request canceled");
                              } else {
                                sendConnectionInvite(person.id);
                                toast.success(`Invite sent to ${person.name}`);
                              }
                            }}
                            className={cn(
                              "inline-flex min-h-9 shrink-0 items-center gap-1 rounded-xl px-3 text-[11px] font-bold transition-colors cursor-pointer",
                              status === "pending"
                                ? "border border-border bg-secondary text-muted-foreground"
                                : "bg-primary text-primary-foreground",
                            )}
                          >
                            {status === "pending" ? (
                              <>
                                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                                Pending
                              </>
                            ) : (
                              <>
                                <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                                Connect
                              </>
                            )}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ) : null}

              {/* Opt-in Circles */}
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-sm font-bold text-foreground">
                    Circles ({joinedCommunities.length} joined)
                  </h2>
                  <Link
                    to="/explore-communities"
                    className="text-xs font-semibold text-primary hover:underline"
                  >
                    Explore all
                  </Link>
                </div>
                <ul className="mt-3 divide-y divide-border/80 rounded-2xl border border-border bg-card px-4">
                  {suggestedCircles.map((circle) => {
                    const joined = joinedCommunities.includes(circle.id);
                    const shortName =
                      circle.kind === "organization"
                        ? displayPartnerName(circle.id, circle.short)
                        : circle.short;
                    return (
                      <li
                        key={circle.id}
                        className="flex items-center justify-between gap-3 py-3 text-xs"
                      >
                        <Link
                          to="/community/$id"
                          params={{ id: circle.id }}
                          className="min-w-0 flex-1 hover:text-primary"
                        >
                          <p className="truncate text-sm font-semibold text-foreground">
                            {shortName}
                          </p>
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
                            "inline-flex min-h-9 shrink-0 items-center gap-1 rounded-xl px-3 text-[11px] font-semibold transition-colors cursor-pointer",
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
              </div>
            </div>
          ) : null}
        </section>

        {/* Quiet footer link strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4 text-xs text-muted-foreground">
          <div className="flex flex-wrap items-center gap-4">
            <Link to="/impact" className="hover:text-foreground">
              Gift records
            </Link>
            <Link to="/notifications" className="hover:text-foreground">
              Reminders
            </Link>
            <Link to="/businesses" className="hover:text-foreground">
              Student businesses
            </Link>
          </div>
          <Link
            to="/scholarships"
            className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
          >
            Browse scholarships <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* 3-Step Request Modal */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className="max-h-[92vh] max-w-lg overflow-y-auto bg-card">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-[#EB6424]" />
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
                    step >= item.n ? "bg-[#EB6424]" : "bg-secondary",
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
                    <p className="text-[11px] font-semibold text-[#B45309]">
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
              <div className="flex items-center justify-between gap-2 rounded-2xl border border-amber-500/30 bg-amber-500/12 px-3.5 py-2.5 text-xs">
                <span className="font-bold text-[#B45309]">Demo: no photo is stored</span>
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
                  <Camera className="h-5 w-5 shrink-0 text-[#EB6424]" />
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

      {/* Edit Profile Dialog */}
      <Dialog open={editProfileOpen} onOpenChange={setEditProfileOpen}>
        <DialogContent className="max-h-[90vh] max-w-md overflow-y-auto bg-card">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between gap-2">
              <span>Edit profile</span>
              <button
                type="button"
                onClick={() => {
                  setEditProfileOpen(false);
                  navigate({ to: "/onboarding" });
                }}
                className="text-xs font-semibold text-primary hover:underline cursor-pointer"
              >
                Guided setup
              </button>
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-3.5 text-xs">
            <div>
              <label className="mb-1 block font-semibold text-foreground">Display name</label>
              <input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                maxLength={80}
                className="h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block font-semibold text-foreground">Username</label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                  @
                </span>
                <input
                  type="text"
                  value={editUsername}
                  onChange={(e) =>
                    setEditUsername(
                      e.target.value
                        .toLowerCase()
                        .replace(/^@+/, "")
                        .replace(/[^a-z0-9._]/g, ""),
                    )
                  }
                  maxLength={32}
                  className="h-11 w-full rounded-xl border border-border bg-background pl-7 pr-3 text-sm text-foreground focus:border-primary focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 flex justify-between font-semibold text-foreground">
                <span>Bio</span>
                <span className="text-muted-foreground">{editBio.length}/160</span>
              </label>
              <textarea
                rows={2}
                value={editBio}
                onChange={(e) => setEditBio(e.target.value.slice(0, 160))}
                placeholder="Tell peers what you study or build"
                className="w-full rounded-xl border border-border bg-background p-3 text-sm text-foreground focus:border-primary focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block font-semibold text-foreground">University</label>
              <select
                value={editUniId}
                onChange={(e) => setEditUniId(e.target.value)}
                className="h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none"
              >
                <option value="">Select university…</option>
                {UGANDA_UNIVERSITIES.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1 block font-semibold text-foreground">College / School</label>
                <input
                  type="text"
                  value={editCollege}
                  onChange={(e) => setEditCollege(e.target.value)}
                  placeholder="e.g., CoCIS"
                  className="h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-foreground">Level</label>
                <select
                  value={editLevel}
                  onChange={(e) => setEditLevel(e.target.value)}
                  className="h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none"
                >
                  <option value="">Level…</option>
                  {EDUCATION_LEVELS.map((lvl) => (
                    <option key={lvl.id} value={lvl.id}>
                      {lvl.id}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1 block font-semibold text-foreground">Course</label>
                <input
                  type="text"
                  value={editCourse}
                  onChange={(e) => setEditCourse(e.target.value)}
                  placeholder="e.g., Computer Science"
                  className="h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-foreground">Year / Stage</label>
                <select
                  value={editYear}
                  onChange={(e) => setEditYear(e.target.value)}
                  className="h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none"
                >
                  <option value="">Year…</option>
                  {getYearOptionsForLevel(editLevel).map((yr) => (
                    <option key={yr} value={yr}>
                      {yr}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setEditProfileOpen(false)}
              className="min-h-11"
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={editSaving}
              onClick={() => void handleSaveEditProfile()}
              className="min-h-11 font-bold"
            >
              {editSaving ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : null}
              Save changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
