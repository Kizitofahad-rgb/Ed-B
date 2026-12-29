import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  ALLY_CERT_THRESHOLD,
  AUDIENCE_META,
  CURRENT_USER_ID,
  DISCLOSURE_META,
  GIFT_CHANNELS,
  PAYOUT_RECIPIENT_LABEL,
  STANDARD_NON_GUARANTEE_NOTICE,
  SURPLUS_POLICY,
  SURPLUS_POLICY_TEXT,
  communitiesById,
  computePayout,
  computeSurplus,
  createStandardCommitments,
  createStandardNextSteps,
  displayPartnerName,
  nextGiftReference,
  opportunities as seedOpportunities,
  people,
  peopleById,
  requestRefPrefix,
  seedBroadcastShares,
  seedImpact,
  seedJointFundLedger,
  seedNotifications,
  seedProofItems,
  seedReferrals,
  seedStakeholderPartners,
  supportRequests as seedRequests,
  ugx,
} from "./data";
import { VERIFIED_SUPPORTER_THRESHOLD_UGX } from "./payments";
import type {
  AllyCertificateStatus,
  AppNotification,
  AudienceScope,
  BroadcastCardFormat,
  BroadcastPlatform,
  BroadcastShareRecord,
  BroadcastTargetKind,
  DisbursementMode,
  DisclosureLevel,
  GiftChannel,
  GiftLedgerEntry,
  ImpactEvent,
  JointFundRecord,
  LedgerEntry,
  Opportunity,
  PartnerAgreementStatus,
  PayoutLedgerEntry,
  Privacy,
  ProofOfImpactRecord,
  QueuedDonation,
  RequestCategory,
  RequestUpdate,
  StakeholderPartner,
  StudentReferral,
  SupportRequest,
  SupportType,
  SurplusLedgerEntry,
  VerificationState,
} from "./types";

export type DemoRole = "visitor" | "student" | "supporter" | "community" | "organization" | "admin";

interface State {
  role: DemoRole;
  requests: SupportRequest[];
  impact: ImpactEvent[];
  notifications: AppNotification[];
  joinedCommunities: string[];
  connections: string[];
  mentorships: string[];
  savedOpportunities: string[];
  appliedOpportunities: string[];
  proofItems: ProofOfImpactRecord[];
  stakeholderPartners: StakeholderPartner[];
  referrals: StudentReferral[];
  jointFundLedger: JointFundRecord[];
  opportunities: Opportunity[];
  broadcastShares: BroadcastShareRecord[];
  repostedRequestIds: string[];
  boostedRequestIds: string[];
  onboarded: boolean;
  supporterStreakMonths: number;
  totalDonatedUGX: number;
  verifiedSupporterTick: boolean;
  simulatedOffline: boolean;
  queuedDonations: QueuedDonation[];
}

export interface FinancialGiftMeta {
  maskedPhone?: string;
  otpReceipt?: string;
  platformTipUGX?: number;
  prn?: string;
  donorName?: string;
}

interface Ctx extends State {
  user: (typeof people)[number];
  isOffline: boolean;
  browserOnline: boolean;
  cachedAppeals: SupportRequest[];
  setRole: (r: DemoRole) => void;
  completeOnboarding: (opts?: {
    name?: string;
    role?: DemoRole;
    institution?: string;
    field?: string;
    communities?: string[];
    defaultShielded?: boolean;
  }) => void;
  supportFinancially: (
    requestId: string,
    amount: number,
    privacy: Privacy,
    channel?: GiftChannel,
    encouragementNote?: string,
    meta?: FinancialGiftMeta,
  ) => void;
  toggleBoostRequest: (requestId: string) => void;
  addEncouragementComment: (requestId: string, message: string, privacy?: Privacy) => void;
  toggleSimulatedOffline: () => void;
  queueOfflineDonation: (input: {
    requestId: string;
    aliasLabel: string;
    amountUGX: number;
    platformTipUGX: number;
    channel: GiftChannel;
    maskedPhone: string;
    prn: string;
    ussdCode: string;
    encouragementNote?: string;
  }) => void;
  syncQueuedDonations: () => number;
  offerSupport: (
    requestId: string,
    type: Exclude<SupportType, "financial">,
    privacy: Privacy,
    note?: string,
  ) => void;
  postRequestUpdate: (
    requestId: string,
    milestoneTag: string,
    message: string,
    isGratitude: boolean,
  ) => void;
  joinCommunity: (id: string) => void;
  toggleConnection: (personId: string) => void;
  toggleRepostRequest: (requestId: string, label?: string) => void;
  toggleSaveOpportunity: (opportunityId: string) => void;
  applyOpportunity: (opportunityId: string, title: string) => void;
  addProofItem: (
    type: ProofOfImpactRecord["type"],
    title: string,
    fileLabel: string,
    note?: string,
  ) => void;
  createRequest: (r: {
    title: string;
    category: SupportRequest["category"];
    need: string;
    why: string;
    amountNeeded?: number;
    deadlineDays: number;
    supportTypes: SupportType[];
    disclosureLevel?: DisclosureLevel;
    audienceScope?: AudienceScope;
    disbursementMode?: DisbursementMode;
    referringPartnerId?: string;
    referringPartnerName?: string;
    consentConfirmed?: boolean;
    prnProvided?: boolean;
    yearOfStudy?: string;
    displayPhotoUrl?: string;
  }) => string;
  updateRequestStatus: (requestId: string, status: VerificationState) => void;
  toggleVerificationGate: (
    requestId: string,
    field: "enrolmentVerified" | "needDocumented" | "recipientDetailsVerified",
  ) => void;
  onboardStakeholderPartner: (input: {
    name: string;
    shortName: string;
    kind: string;
    blurb: string;
    partnerFocal: string;
    partnerRole: string;
    hallsAndColleges: string[];
    authorizeBrandingNow: boolean;
  }) => string;
  togglePartnerNextStep: (partnerId: string, stepId: string) => void;
  togglePartnerBrandingAuth: (partnerId: string) => void;
  advancePartnerStatus: (partnerId: string, status: PartnerAgreementStatus) => void;
  updatePartnerFocalPersons: (
    partnerId: string,
    partnerFocal: string,
    edBridgeFocal: string,
  ) => void;
  submitConsentedReferral: (input: {
    partnerId: string;
    hallOrCollege: string;
    courseAndYear: string;
    category: RequestCategory;
    shielded: boolean;
    consentConfirmed: boolean;
    nonGuaranteeAcknowledged: boolean;
    referralSummary: string;
    amountNeeded?: number;
    alsoCreateShieldedRequest?: boolean;
  }) => string;
  confirmReferralMembership: (referralId: string) => void;
  publishPartnerOpportunity: (input: {
    partnerId: string;
    title: string;
    kind: Opportunity["kind"];
    location: string;
    compensation: string;
    closesInDays: number;
    summary: string;
    eligibilityCriteria: string[];
    applicationSteps: string[];
  }) => string;
  createStudentBusiness: (input: {
    title: string;
    businessCategory: string;
    founderLabel: string;
    location: string;
    compensation: string;
    summary: string;
    productsOrServices: string[];
    hiringStudents: boolean;
    hiringNote?: string;
    communities?: string[];
    imageUrl?: string;
  }) => string;
  supportStudentBusiness: (
    businessId: string,
    action: "patronize" | "boost" | "refer-peer",
    note?: string,
  ) => void;
  recordBroadcastShare: (input: {
    targetId: string;
    targetKind: BroadcastTargetKind;
    targetTitle: string;
    platform: BroadcastPlatform;
    disclosureMode: DisclosureLevel | "business-spotlight";
    cardFormat: BroadcastCardFormat;
  }) => { totalShares: number; remainingSteps: number; newlyUnlocked: boolean };
  allyCertificate: AllyCertificateStatus;
  markAllRead: () => void;
  totals: {
    studentsSupported: number;
    mentorships: number;
    referrals: number;
    resources: number;
    communities: number;
    amount: number;
  };
  reset: () => void;
}

const KEY = "edbridge.prototype.v9";
const CACHE_KEY = "edbridge.cached_appeals.v1";
const C = createContext<Ctx | null>(null);

const initial: State = {
  role: "visitor",
  requests: seedRequests,
  impact: seedImpact,
  notifications: seedNotifications,
  joinedCommunities: ["cocis", "cs", "busia-alumni"],
  connections: ["p-amina", "p-david", "p-sarah", "p-hassan"],
  mentorships: ["p-joel"],
  savedOpportunities: ["o-1"],
  appliedOpportunities: [],
  proofItems: seedProofItems,
  stakeholderPartners: seedStakeholderPartners,
  referrals: seedReferrals,
  jointFundLedger: seedJointFundLedger,
  opportunities: seedOpportunities,
  broadcastShares: seedBroadcastShares,
  repostedRequestIds: ["r-cedat-tuition"],
  boostedRequestIds: ["r-shielded-tuition"],
  onboarded: false,
  supporterStreakMonths: 4,
  totalDonatedUGX: 0,
  verifiedSupporterTick: false,
  simulatedOffline: false,
  queuedDonations: [],
};

const supportLabel: Record<string, string> = {
  mentorship: "Offered mentorship",
  resource: "Offered a resource / equipment loan",
  opportunity: "Referred a student business or bursary",
  referral: "Made a warm referral",
  amplification: "Amplified to community circle",
};

export function EdBridgeProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(initial);
  const [browserOnline, setBrowserOnline] = useState<boolean>(true);
  const [cachedAppeals, setCachedAppeals] = useState<SupportRequest[]>(seedRequests);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<State>;
        const total = typeof parsed.totalDonatedUGX === "number" ? parsed.totalDonatedUGX : 0;
        setState({
          ...initial,
          ...parsed,
          totalDonatedUGX: total,
          verifiedSupporterTick:
            Boolean(parsed.verifiedSupporterTick) || total >= VERIFIED_SUPPORTER_THRESHOLD_UGX,
        });
      }
      const cachedRaw = localStorage.getItem(CACHE_KEY);
      if (cachedRaw) {
        const parsedCache = JSON.parse(cachedRaw) as SupportRequest[];
        if (Array.isArray(parsedCache) && parsedCache.length > 0) {
          setCachedAppeals(parsedCache);
        }
      }
    } catch {
      /* ignore */
    }
    if (typeof navigator !== "undefined") {
      setBrowserOnline(navigator.onLine);
    }
  }, []);

  useEffect(() => {
    const handleOnline = () => setBrowserOnline(true);
    const handleOffline = () => setBrowserOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const isOffline = state.simulatedOffline || !browserOnline;

  useEffect(() => {
    if (!isOffline) {
      setCachedAppeals(state.requests);
      try {
        localStorage.setItem(CACHE_KEY, JSON.stringify(state.requests));
      } catch {
        /* ignore */
      }
    }
  }, [state.requests, isOffline]);

  const update = useCallback((fn: (s: State) => State) => {
    setState((prev) => {
      const next = fn(prev);
      try {
        localStorage.setItem(KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);

  const today = () => new Date().toISOString().slice(0, 10);
  const uid = () => Math.random().toString(36).slice(2, 9);

  const notify = (s: State, n: Omit<AppNotification, "id" | "at" | "read">): AppNotification[] => [
    { ...n, id: uid(), at: "Just now", read: false },
    ...s.notifications,
  ];

  const supportFinancially: Ctx["supportFinancially"] = (
    requestId,
    amount,
    privacy,
    channelInput = "MTN MoMo",
    encouragementNote = "",
    meta,
  ) =>
    update((s) => {
      const req = s.requests.find((r) => r.id === requestId);
      if (!req) return s;
      const channel: GiftChannel = GIFT_CHANNELS.includes(channelInput) ? channelInput : "MTN MoMo";
      const studentLabel =
        req.disclosureLevel === "shielded-alias"
          ? req.aliasLabel
          : (peopleById[req.personId]?.name ?? req.aliasLabel);

      const previousRaised = req.raisedUGX ?? req.amountRaised ?? 0;
      const nextRaised = previousRaised + amount;
      const goal = req.goalUGX ?? req.amountNeeded ?? 0;
      const nextPayout = computePayout(nextRaised, goal);
      const nextSurplus = computeSurplus(nextRaised, goal);
      const nextFundingStatus = goal > 0 && nextRaised >= goal ? "goal_reached" : req.fundingStatus;

      const nextTotalDonated = (s.totalDonatedUGX ?? 0) + amount;
      const nextVerifiedTick =
        Boolean(s.verifiedSupporterTick) || nextTotalDonated >= VERIFIED_SUPPORTER_THRESHOLD_UGX;
      const justEarnedTick = !s.verifiedSupporterTick && nextVerifiedTick;

      const timestamp = new Date().toISOString().slice(0, 16).replace("T", " ");
      const prefix = requestRefPrefix(req);
      const donorDisplay =
        meta?.donorName?.trim() ||
        (privacy === "private"
          ? "Private Supporter"
          : (peopleById[CURRENT_USER_ID]?.name ?? "Kizito Fahad"));

      const giftEntry: GiftLedgerEntry = {
        id: `g-${uid()}`,
        kind: "gift",
        channel,
        reference: nextGiftReference(req),
        amount,
        time: timestamp,
        maskedPhone: meta?.maskedPhone,
        otpReceipt: meta?.otpReceipt,
        platformTipUGX:
          meta?.platformTipUGX && meta.platformTipUGX > 0 ? meta.platformTipUGX : undefined,
        prn: meta?.prn,
        donorName: donorDisplay,
        donorVerifiedTick: nextVerifiedTick,
        encouragementNote: encouragementNote.trim() || undefined,
      };
      const payoutEntry: PayoutLedgerEntry = {
        id: `pay-${req.id}`,
        kind: "payout",
        recipient: req.payoutRecipient,
        reference: `${prefix}-PAYOUT`,
        amount: nextPayout,
        time: "Planned (simulated)",
        simulated: true,
      };
      const surplusEntry: SurplusLedgerEntry = {
        id: `sur-${req.id}`,
        kind: "surplus",
        policy: SURPLUS_POLICY,
        reference: `${prefix}-SURPLUS`,
        amount: nextSurplus,
        time: nextSurplus > 0 ? "Calculated" : "None",
      };
      const existingGifts = (req.ledger ?? []).filter(
        (e): e is GiftLedgerEntry => e.kind === "gift",
      );
      const nextLedger: LedgerEntry[] = [...existingGifts, giftEntry, payoutEntry, surplusEntry];

      let milestoneUpdate: RequestUpdate | null = null;
      if (goal > 0) {
        const prevPct = (previousRaised * 100) / goal;
        const nextPct = (nextRaised * 100) / goal;
        if (prevPct < 100 && nextPct >= 100) {
          milestoneUpdate = {
            id: `u-${uid()}`,
            authorLabel: "Ed-Bridge Milestone",
            date: "Just now",
            milestoneTag: "Goal reached",
            message: `Goal reached! Up to ${ugx(goal)} goes to ${PAYOUT_RECIPIENT_LABEL[req.payoutRecipient]}. Any extra ${SURPLUS_POLICY_TEXT[SURPLUS_POLICY]}.`,
          };
        } else if (prevPct < 75 && nextPct >= 75) {
          milestoneUpdate = {
            id: `u-${uid()}`,
            authorLabel: "Ed-Bridge Milestone",
            date: "Just now",
            milestoneTag: "75% Milestone",
            message: `75% of the ${req.category.toLowerCase()} goal is now covered.`,
          };
        } else if (prevPct < 50 && nextPct >= 50) {
          milestoneUpdate = {
            id: `u-${uid()}`,
            authorLabel: "Ed-Bridge Milestone",
            date: "Just now",
            milestoneTag: "50% Milestone",
            message: "Halfway milestone reached toward this student's goal.",
          };
        }
      }

      const noteUpdate: RequestUpdate | null = encouragementNote.trim()
        ? {
            id: `u-${uid()}`,
            authorLabel: donorDisplay,
            date: "Just now",
            milestoneTag: "Supporter note",
            message: encouragementNote.trim(),
            authorVerifiedTick: nextVerifiedTick,
            isComment: true,
          }
        : null;

      const addedUpdates = [milestoneUpdate, noteUpdate].filter(Boolean) as RequestUpdate[];

      return {
        ...s,
        totalDonatedUGX: nextTotalDonated,
        verifiedSupporterTick: nextVerifiedTick,
        requests: s.requests.map((r) =>
          r.id === requestId
            ? {
                ...r,
                amountRaised: nextRaised,
                raisedUGX: nextRaised,
                fundingStatus: nextFundingStatus,
                ledger: nextLedger,
                supporters: r.supporters + 1,
                updates: [...addedUpdates, ...r.updates],
              }
            : r,
        ),
        connections: s.connections.includes(req.personId)
          ? s.connections
          : [...s.connections, req.personId],
        impact: [
          {
            id: uid(),
            date: today(),
            type: "financial",
            label: `Demo gift via ${channel} (no real money moved)`,
            detail: `${studentLabel} — ${req.title} (${ugx(amount)}${meta?.otpReceipt ? ` · OTP ${meta.otpReceipt}` : ""})`,
            privacy,
          },
          ...s.impact,
        ],
        notifications: notify(s, {
          title: justEarnedTick
            ? "Verified Supporter Tick unlocked!"
            : `Demo gift recorded (${ugx(amount)})`,
          body: justEarnedTick
            ? `Demo payment: no real money moved. ${channel} contribution recorded and your glowing Blue Tick is now active.`
            : `Demo payment: no real money moved. ${channel} gift to ${studentLabel} added to Funds record.`,
          tone: "impact",
        }),
      };
    });

  const toggleBoostRequest: Ctx["toggleBoostRequest"] = (requestId) =>
    update((s) => {
      const exists = (s.boostedRequestIds ?? []).includes(requestId);
      return {
        ...s,
        boostedRequestIds: exists
          ? s.boostedRequestIds.filter((id) => id !== requestId)
          : [...(s.boostedRequestIds ?? []), requestId],
      };
    });

  const addEncouragementComment: Ctx["addEncouragementComment"] = (
    requestId,
    message,
    privacy = "recognized",
  ) =>
    update((s) => {
      const clean = message.trim();
      if (!clean) return s;
      const req = s.requests.find((r) => r.id === requestId);
      if (!req) return s;
      const authorLabel =
        privacy === "private"
          ? "Private Supporter"
          : (peopleById[CURRENT_USER_ID]?.name ?? "Kizito Fahad");
      const entry: RequestUpdate = {
        id: `u-${uid()}`,
        authorLabel,
        date: "Just now",
        milestoneTag: "Supporter note",
        message: clean,
        authorVerifiedTick: Boolean(s.verifiedSupporterTick),
        isComment: true,
      };
      return {
        ...s,
        requests: s.requests.map((r) =>
          r.id === requestId ? { ...r, updates: [entry, ...r.updates] } : r,
        ),
      };
    });

  const toggleSimulatedOffline: Ctx["toggleSimulatedOffline"] = () =>
    update((s) => ({
      ...s,
      simulatedOffline: !s.simulatedOffline,
    }));

  const queueOfflineDonation: Ctx["queueOfflineDonation"] = (input) =>
    update((s) => {
      const queued: QueuedDonation = {
        id: `qd-${uid()}`,
        requestId: input.requestId,
        aliasLabel: input.aliasLabel,
        amountUGX: input.amountUGX,
        platformTipUGX: input.platformTipUGX,
        channel: input.channel,
        maskedPhone: input.maskedPhone,
        prn: input.prn,
        ussdCode: input.ussdCode,
        encouragementNote: input.encouragementNote?.trim() || undefined,
        queuedAt: new Date().toISOString().slice(0, 16).replace("T", " "),
        status: "queued",
      };
      return {
        ...s,
        queuedDonations: [queued, ...(s.queuedDonations ?? [])],
        notifications: notify(s, {
          title: `Queued offline (${ugx(input.amountUGX)})`,
          body: `Saved on this device for ${input.aliasLabel}. Demo payment: will sync when online or dial ${input.ussdCode}.`,
          tone: "support",
        }),
      };
    });

  const syncQueuedDonations: Ctx["syncQueuedDonations"] = () => {
    const pending = (state.queuedDonations ?? []).filter((q) => q.status === "queued");
    if (pending.length === 0) return 0;

    update((s) => {
      const toSync = (s.queuedDonations ?? []).filter((q) => q.status === "queued");
      if (toSync.length === 0) return s;

      let nextRequests = [...s.requests];
      let nextTotal = s.totalDonatedUGX ?? 0;
      let nextTick = Boolean(s.verifiedSupporterTick);
      const nextImpact = [...s.impact];

      for (const item of toSync) {
        const req = nextRequests.find((r) => r.id === item.requestId);
        if (!req) continue;
        const previousRaised = req.raisedUGX ?? req.amountRaised ?? 0;
        const nextRaised = previousRaised + item.amountUGX;
        const goal = req.goalUGX ?? req.amountNeeded ?? 0;
        const nextPayout = computePayout(nextRaised, goal);
        const nextSurplus = computeSurplus(nextRaised, goal);
        const nextFundingStatus =
          goal > 0 && nextRaised >= goal ? "goal_reached" : req.fundingStatus;

        nextTotal += item.amountUGX;
        if (nextTotal >= VERIFIED_SUPPORTER_THRESHOLD_UGX) nextTick = true;

        const otpReceipt = String(Math.floor(100000 + Math.random() * 899999));
        const prefix = requestRefPrefix(req);
        const existingGifts = (req.ledger ?? []).filter(
          (e): e is GiftLedgerEntry => e.kind === "gift",
        );
        const giftEntry: GiftLedgerEntry = {
          id: `g-${uid()}`,
          kind: "gift",
          channel: item.channel,
          reference: `${prefix}-${String(existingGifts.length + 1).padStart(4, "0")}`,
          amount: item.amountUGX,
          time: new Date().toISOString().slice(0, 16).replace("T", " "),
          maskedPhone: item.maskedPhone,
          otpReceipt,
          platformTipUGX: item.platformTipUGX > 0 ? item.platformTipUGX : undefined,
          prn: item.prn,
          donorName: peopleById[CURRENT_USER_ID]?.name ?? "Kizito Fahad",
          donorVerifiedTick: nextTick,
          encouragementNote: item.encouragementNote,
        };
        const payoutEntry: PayoutLedgerEntry = {
          id: `pay-${req.id}`,
          kind: "payout",
          recipient: req.payoutRecipient,
          reference: `${prefix}-PAYOUT`,
          amount: nextPayout,
          time: "Planned (simulated)",
          simulated: true,
        };
        const surplusEntry: SurplusLedgerEntry = {
          id: `sur-${req.id}`,
          kind: "surplus",
          policy: SURPLUS_POLICY,
          reference: `${prefix}-SURPLUS`,
          amount: nextSurplus,
          time: nextSurplus > 0 ? "Calculated" : "None",
        };

        nextRequests = nextRequests.map((r) =>
          r.id === item.requestId
            ? {
                ...r,
                amountRaised: nextRaised,
                raisedUGX: nextRaised,
                fundingStatus: nextFundingStatus,
                supporters: r.supporters + 1,
                ledger: [...existingGifts, giftEntry, payoutEntry, surplusEntry],
                updates: item.encouragementNote
                  ? [
                      {
                        id: `u-${uid()}`,
                        authorLabel: peopleById[CURRENT_USER_ID]?.name ?? "Kizito Fahad",
                        date: "Synced just now",
                        milestoneTag: "Supporter note",
                        message: item.encouragementNote,
                        authorVerifiedTick: nextTick,
                        isComment: true,
                      },
                      ...r.updates,
                    ]
                  : r.updates,
              }
            : r,
        );

        nextImpact.unshift({
          id: uid(),
          date: today(),
          type: "financial",
          label: `Synced queued demo gift via ${item.channel}`,
          detail: `${item.aliasLabel} — ${ugx(item.amountUGX)} (OTP ${otpReceipt} · no real money moved)`,
          privacy: "recognized",
        });
      }

      return {
        ...s,
        requests: nextRequests,
        impact: nextImpact,
        totalDonatedUGX: nextTotal,
        verifiedSupporterTick: nextTick,
        queuedDonations: s.queuedDonations.map((q) =>
          q.status === "queued" ? { ...q, status: "synced" as const } : q,
        ),
        notifications: notify(s, {
          title: `Synced ${toSync.length} queued demo donation${toSync.length === 1 ? "" : "s"}`,
          body: "Demo payment: no real money moved. Ledger and totals updated.",
          tone: "impact",
        }),
      };
    });

    return pending.length;
  };

  const offerSupport: Ctx["offerSupport"] = (requestId, type, privacy, note) =>
    update((s) => {
      const req = s.requests.find((r) => r.id === requestId);
      if (!req) return s;
      const studentLabel =
        req.disclosureLevel === "shielded-alias"
          ? req.aliasLabel
          : (peopleById[req.personId]?.name ?? req.aliasLabel);
      const label = supportLabel[type] ?? "Offered support";
      const updateEntry: RequestUpdate = {
        id: `u-${uid()}`,
        authorLabel: privacy === "private" ? "Private Supporter" : "Verified Circle Member",
        date: "Just now",
        milestoneTag: type.charAt(0).toUpperCase() + type.slice(1),
        message: note?.trim() ? note.trim() : `${label} for this request.`,
      };

      return {
        ...s,
        requests: s.requests.map((r) =>
          r.id === requestId
            ? { ...r, supporters: r.supporters + 1, updates: [updateEntry, ...r.updates] }
            : r,
        ),
        connections: s.connections.includes(req.personId)
          ? s.connections
          : [...s.connections, req.personId],
        mentorships:
          type === "mentorship" && !s.mentorships.includes(req.personId)
            ? [...s.mentorships, req.personId]
            : s.mentorships,
        impact: [
          {
            id: uid(),
            date: today(),
            type,
            label,
            detail: `${studentLabel}${note?.trim() ? ` — ${note.trim()}` : ` — ${req.title}`}`,
            privacy,
          },
          ...s.impact,
        ],
        notifications: notify(s, {
          title: type === "mentorship" ? "New mentorship connection" : "Relational support offered",
          body: `${label} for ${studentLabel}.`,
          tone: type === "mentorship" ? "match" : "support",
        }),
      };
    });

  const postRequestUpdate: Ctx["postRequestUpdate"] = (
    requestId,
    milestoneTag,
    message,
    isGratitude,
  ) =>
    update((s) => {
      const req = s.requests.find((r) => r.id === requestId);
      if (!req) return s;
      const authorLabel =
        req.disclosureLevel === "shielded-alias" ? req.aliasLabel : "Kizito Fahad";
      const entry: RequestUpdate = {
        id: `u-${uid()}`,
        authorLabel,
        date: "Just now",
        milestoneTag,
        message,
        isGratitude,
      };
      return {
        ...s,
        requests: s.requests.map((r) =>
          r.id === requestId ? { ...r, updates: [entry, ...r.updates] } : r,
        ),
        notifications: notify(s, {
          title: isGratitude ? "Thank-you update shared" : "Milestone update posted",
          body: `Supporters of "${req.title}" received your update.`,
          tone: "impact",
        }),
      };
    });

  const joinCommunity: Ctx["joinCommunity"] = (id) =>
    update((s) =>
      s.joinedCommunities.includes(id)
        ? s
        : {
            ...s,
            joinedCommunities: [...s.joinedCommunities, id],
            impact: [
              {
                id: uid(),
                date: today(),
                type: "join",
                label: "Joined a community",
                detail: communitiesById[id]?.short ?? id,
                privacy: "public",
              },
              ...s.impact,
            ],
            notifications: notify(s, {
              title: "Community joined",
              body: `You are now part of ${communitiesById[id]?.short ?? id}.`,
              tone: "impact",
            }),
          },
    );

  const toggleConnection: Ctx["toggleConnection"] = (personId) =>
    update((s) => {
      const person = peopleById[personId];
      const alreadyConnected = s.connections.includes(personId);
      if (alreadyConnected) {
        return {
          ...s,
          connections: s.connections.filter((id) => id !== personId),
        };
      }
      return {
        ...s,
        connections: [...s.connections, personId],
        notifications: notify(s, {
          title: "Connected in your circle",
          body: `${person?.name ?? "Member"} is now connected — you will see their posts first.`,
          tone: "match",
        }),
      };
    });

  const toggleRepostRequest: Ctx["toggleRepostRequest"] = (requestId, label) =>
    update((s) => {
      const exists = s.repostedRequestIds.includes(requestId);
      if (exists) {
        return {
          ...s,
          repostedRequestIds: s.repostedRequestIds.filter((id) => id !== requestId),
        };
      }
      const req = s.requests.find((r) => r.id === requestId);
      const displayLabel = label ?? req?.aliasLabel ?? "a tuition appeal";
      return {
        ...s,
        repostedRequestIds: [...s.repostedRequestIds, requestId],
        impact: [
          {
            id: uid(),
            date: today(),
            type: "amplification",
            label: "Reposted a tuition appeal",
            detail: `${displayLabel} — widened reach beyond direct connections`,
            privacy: "public",
          },
          ...s.impact,
        ],
        notifications: notify(s, {
          title: "Reposted to wider circles",
          body: `You reposted ${displayLabel}. Peers beyond your direct connections can now see it.`,
          tone: "support",
        }),
      };
    });

  const toggleSaveOpportunity: Ctx["toggleSaveOpportunity"] = (opportunityId) =>
    update((s) => ({
      ...s,
      savedOpportunities: s.savedOpportunities.includes(opportunityId)
        ? s.savedOpportunities.filter((x) => x !== opportunityId)
        : [...s.savedOpportunities, opportunityId],
    }));

  const applyOpportunity: Ctx["applyOpportunity"] = (opportunityId, title) =>
    update((s) => {
      if (s.appliedOpportunities.includes(opportunityId)) return s;
      return {
        ...s,
        appliedOpportunities: [...s.appliedOpportunities, opportunityId],
        impact: [
          {
            id: uid(),
            date: today(),
            type: "opportunity",
            label: "Applied with verified profile",
            detail: title,
            privacy: "private",
          },
          ...s.impact,
        ],
        notifications: notify(s, {
          title: "Application sent",
          body: `Your verified Ed-Bridge profile was shared for ${title}.`,
          tone: "opportunity",
        }),
      };
    });

  const addProofItem: Ctx["addProofItem"] = (type, title, fileLabel, note) =>
    update((s) => ({
      ...s,
      proofItems: [
        {
          id: `p-${uid()}`,
          studentId: CURRENT_USER_ID,
          studentName: "Kizito Fahad",
          type,
          title,
          date: today(),
          fileLabel,
          note,
          verified: false,
        },
        ...s.proofItems,
      ],
      notifications: notify(s, {
        title: "Proof uploaded",
        body: `${title} has been uploaded and queued for verification.`,
        tone: "impact",
      }),
    }));

  const createRequest: Ctx["createRequest"] = (r) => {
    const id = `r-${uid()}`;
    const disclosureLevel = r.disclosureLevel ?? "shielded-alias";
    const audienceScope = r.audienceScope ?? "alumni-mentors-only";
    const disbursementMode = r.disbursementMode ?? "direct-bursar";
    const payoutRecipient =
      disbursementMode === "direct-bursar"
        ? "institution"
        : disbursementMode === "direct-vendor"
          ? "vendor"
          : "student";
    const goalUGX = r.amountNeeded ?? 0;
    const yearLabel = r.yearOfStudy?.trim() || "Year 2";
    const aliasLabel =
      disclosureLevel === "shielded-alias"
        ? `Verified CoCIS ${yearLabel} Student · #EB-${Math.floor(100 + Math.random() * 899)}`
        : `Kizito Fahad (CoCIS ${yearLabel})`;

    update((s) => ({
      ...s,
      requests: [
        {
          id,
          personId: CURRENT_USER_ID,
          title: r.title.trim(),
          category: r.category,
          need: r.need.trim(),
          why: r.why.trim(),
          amountNeeded: r.amountNeeded,
          amountRaised: 0,
          goalUGX,
          raisedUGX: 0,
          payoutRecipient,
          fundingStatus: "open",
          ledger: [],
          deadlineDays: r.deadlineDays,
          supporters: 0,
          supportTypes: r.supportTypes,
          status: "pending",
          checks: { identity: true, studentStatus: true, documents: true, humanReview: false },
          verificationGate: {
            enrolmentVerified: false,
            needDocumented: false,
            recipientDetailsVerified: false,
          },
          prnProvided: Boolean(r.prnProvided),
          createdAt: today(),
          disclosureLevel,
          audienceScope,
          disbursementMode,
          aliasLabel,
          yearOfStudy: yearLabel,
          displayPhotoUrl:
            disclosureLevel !== "shielded-alias" && r.displayPhotoUrl
              ? r.displayPhotoUrl
              : undefined,
          updates: [],
          referringPartnerId: r.referringPartnerId,
          referringPartnerName: r.referringPartnerName,
          consentRecord: {
            informedOfPurpose: r.consentConfirmed ?? true,
            nonGuaranteeAcknowledged: true,
            consentedAt: today(),
          },
        },
        ...s.requests,
      ],
      notifications: notify(s, {
        title: `Request submitted (${DISCLOSURE_META[disclosureLevel].label})`,
        body: `Your request is queued for checks. Who can see this: ${AUDIENCE_META[audienceScope].label}.${r.referringPartnerName ? ` Referral: ${r.referringPartnerName}.` : ""}`,
        tone: "verification",
      }),
    }));
    return id;
  };

  const updateRequestStatus: Ctx["updateRequestStatus"] = (requestId, status) =>
    update((s) => ({
      ...s,
      requests: s.requests.map((r) =>
        r.id === requestId
          ? {
              ...r,
              status,
              checks: { ...r.checks, humanReview: status === "verified" },
              verificationGate:
                status === "verified"
                  ? {
                      enrolmentVerified: true,
                      needDocumented: true,
                      recipientDetailsVerified: true,
                    }
                  : (r.verificationGate ?? {
                      enrolmentVerified: false,
                      needDocumented: false,
                      recipientDetailsVerified: false,
                    }),
            }
          : r,
      ),
      notifications: notify(s, {
        title: `Verification updated to ${status}`,
        body: "Request status updated by human review.",
        tone: "verification",
      }),
    }));

  const toggleVerificationGate: Ctx["toggleVerificationGate"] = (requestId, field) =>
    update((s) => ({
      ...s,
      requests: s.requests.map((r) => {
        if (r.id !== requestId) return r;
        const current = r.verificationGate ?? {
          enrolmentVerified: Boolean(r.checks.studentStatus && r.checks.humanReview),
          needDocumented: Boolean(r.checks.documents && r.checks.humanReview),
          recipientDetailsVerified: Boolean(r.checks.identity && r.checks.humanReview),
        };
        const updatedGate = { ...current, [field]: !current[field] };
        const allThree =
          updatedGate.enrolmentVerified &&
          updatedGate.needDocumented &&
          updatedGate.recipientDetailsVerified;
        return {
          ...r,
          verificationGate: updatedGate,
          status: !allThree && r.status === "verified" ? "pending" : r.status,
          checks: {
            ...r.checks,
            studentStatus: updatedGate.enrolmentVerified,
            documents: updatedGate.needDocumented,
            identity: updatedGate.recipientDetailsVerified,
            humanReview: allThree && r.status === "verified",
          },
        };
      }),
    }));

  const onboardStakeholderPartner: Ctx["onboardStakeholderPartner"] = (input) => {
    const id = `org-${uid()}`;
    const newPartner: StakeholderPartner = {
      id,
      name: input.name.trim(),
      shortName: input.shortName.trim(),
      kind: input.kind.trim(),
      blurb: input.blurb.trim(),
      planTier: "Standard Stakeholder Charter",
      status: "proposed-framework",
      authorization: {
        nameAndLogoAuthorized: input.authorizeBrandingNow,
        databaseAccessProhibited: true,
        zeroFinancialLiability: true,
        independentGovernancePreserved: true,
        voluntaryConsentRequired: true,
      },
      focalPersons: {
        partnerFocal: input.partnerFocal.trim(),
        partnerRole: input.partnerRole.trim(),
        edBridgeFocal: "Kizito Fahad — Platform & Pilot Lead",
        lastJointMeeting: "Charter Created · Awaiting Joint Review",
      },
      hallsAndColleges:
        input.hallsAndColleges.length > 0 ? input.hallsAndColleges : ["CoCIS", "CEDAT", "CHUSS"],
      metrics: {
        studentsReached: 0,
        referralsSubmitted: 0,
        verificationsConfirmed: 0,
        bursariesMatched: 0,
        capacitySessions: 0,
        campaigns: 1,
        mentorshipSessions: 0,
      },
      commitments: createStandardCommitments(),
      nextSteps: createStandardNextSteps(1),
    };

    update((s) => ({
      ...s,
      stakeholderPartners: [newPartner, ...s.stakeholderPartners],
      notifications: notify(s, {
        title: `New stakeholder charter: ${displayPartnerName(newPartner.id, newPartner.shortName)}`,
        body: "Standardized safeguards, consent rules & MoU readiness tracker provisioned.",
        tone: "verification",
      }),
    }));
    return id;
  };

  const togglePartnerNextStep: Ctx["togglePartnerNextStep"] = (partnerId, stepId) =>
    update((s) => ({
      ...s,
      stakeholderPartners: s.stakeholderPartners.map((p) =>
        p.id === partnerId
          ? {
              ...p,
              nextSteps: p.nextSteps.map((st) =>
                st.id === stepId ? { ...st, done: !st.done } : st,
              ),
            }
          : p,
      ),
    }));

  const togglePartnerBrandingAuth: Ctx["togglePartnerBrandingAuth"] = (partnerId) =>
    update((s) => {
      const target = s.stakeholderPartners.find((p) => p.id === partnerId);
      const nextAuthorized = !(target?.authorization.nameAndLogoAuthorized ?? false);
      return {
        ...s,
        stakeholderPartners: s.stakeholderPartners.map((p) =>
          p.id === partnerId
            ? {
                ...p,
                authorization: {
                  ...p.authorization,
                  nameAndLogoAuthorized: nextAuthorized,
                },
              }
            : p,
        ),
        notifications: notify(s, {
          title: nextAuthorized
            ? `${displayPartnerName(target?.id, target?.shortName ?? "Partner")} branding authorized`
            : `${displayPartnerName(target?.id, target?.shortName ?? "Partner")} branding locked`,
          body: nextAuthorized
            ? "Public co-branding enabled per written institutional authorization."
            : "Public branding locked — Safeguard #2 enforced.",
          tone: "verification",
        }),
      };
    });

  const advancePartnerStatus: Ctx["advancePartnerStatus"] = (partnerId, status) =>
    update((s) => ({
      ...s,
      stakeholderPartners: s.stakeholderPartners.map((p) =>
        p.id === partnerId ? { ...p, status } : p,
      ),
      notifications: notify(s, {
        title: "Stakeholder agreement status updated",
        body: `Framework status updated to ${status.replace("-", " ")}.`,
        tone: "verification",
      }),
    }));

  const updatePartnerFocalPersons: Ctx["updatePartnerFocalPersons"] = (
    partnerId,
    partnerFocal,
    edBridgeFocal,
  ) =>
    update((s) => ({
      ...s,
      stakeholderPartners: s.stakeholderPartners.map((p) =>
        p.id === partnerId
          ? {
              ...p,
              focalPersons: {
                ...p.focalPersons,
                partnerFocal: partnerFocal.trim(),
                edBridgeFocal: edBridgeFocal.trim(),
                lastJointMeeting: `${today()} · Focal Persons Updated`,
              },
            }
          : p,
      ),
    }));

  const submitConsentedReferral: Ctx["submitConsentedReferral"] = (input) => {
    const id = `ref-${uid()}`;
    const partner = state.stakeholderPartners.find((p) => p.id === input.partnerId);
    const aliasCode = `#EB-${Math.floor(100 + Math.random() * 899)}`;
    const aliasLabel = input.shielded
      ? `Verified ${input.hallOrCollege.split("/")[0]?.trim() || "Makerere"} Student · ${aliasCode}`
      : `Verified Student (${input.courseAndYear})`;

    let linkedRequestId: string | undefined;
    const newReqId = `r-${uid()}`;
    if (input.alsoCreateShieldedRequest) {
      linkedRequestId = newReqId;
    }

    const referral: StudentReferral = {
      id,
      partnerId: input.partnerId,
      aliasLabel,
      hallOrCollege: input.hallOrCollege.trim(),
      courseAndYear: input.courseAndYear.trim(),
      category: input.category,
      shielded: input.shielded,
      consentConfirmed: input.consentConfirmed,
      nonGuaranteeAcknowledged: input.nonGuaranteeAcknowledged,
      consentScopeNote:
        "Voluntary informed consent verified: student briefed on data scope, access controls, and non-guarantee of aid.",
      referralSummary: input.referralSummary.trim(),
      membershipVerificationStatus: "confirmed-with-consent",
      referredByFocal: partner?.focalPersons.partnerFocal ?? "Partner Focal Person",
      createdAt: today(),
      linkedRequestId,
    };

    update((s) => {
      const nextRequests = input.alsoCreateShieldedRequest
        ? [
            {
              id: newReqId,
              personId: "p-amina",
              title: `${input.category} Support — ${input.hallOrCollege}`,
              category: input.category,
              need: input.referralSummary.trim(),
              why: `Consented referral coordinated via ${displayPartnerName(partner?.id, partner?.shortName ?? "Partner Desk")} (${input.courseAndYear}). Planned recipient settlement preserves student dignity.`,
              amountNeeded: input.amountNeeded ?? 300000,
              amountRaised: 0,
              goalUGX: input.amountNeeded ?? 300000,
              raisedUGX: 0,
              payoutRecipient: "institution" as const,
              fundingStatus: "open" as const,
              ledger: [],
              deadlineDays: 14,
              supporters: 0,
              supportTypes: ["financial", "mentorship"] as SupportType[],
              status: "pending" as VerificationState,
              checks: {
                identity: true,
                studentStatus: true,
                documents: true,
                humanReview: false,
              },
              createdAt: today(),
              disclosureLevel: (input.shielded
                ? "shielded-alias"
                : "circle-trusted") as DisclosureLevel,
              audienceScope: "alumni-mentors-only" as AudienceScope,
              disbursementMode: "direct-bursar" as DisbursementMode,
              aliasLabel,
              updates: [],
              referringPartnerId: input.partnerId,
              referringPartnerName: partner
                ? displayPartnerName(partner.id, partner.shortName)
                : undefined,
              consentRecord: {
                informedOfPurpose: true,
                nonGuaranteeAcknowledged: true,
                consentedAt: today(),
              },
            },
            ...s.requests,
          ]
        : s.requests;

      return {
        ...s,
        referrals: [referral, ...s.referrals],
        requests: nextRequests,
        stakeholderPartners: s.stakeholderPartners.map((p) =>
          p.id === input.partnerId
            ? {
                ...p,
                metrics: {
                  ...p.metrics,
                  referralsSubmitted: p.metrics.referralsSubmitted + 1,
                  verificationsConfirmed: p.metrics.verificationsConfirmed + 1,
                  studentsReached: p.metrics.studentsReached + 1,
                },
              }
            : p,
        ),
        notifications: notify(s, {
          title: "Consented student referral logged",
          body: `${aliasLabel} (${input.hallOrCollege}) queued under strict privacy safeguards.`,
          tone: "verification",
        }),
      };
    });

    return id;
  };

  const confirmReferralMembership: Ctx["confirmReferralMembership"] = (referralId) =>
    update((s) => {
      const target = s.referrals.find((r) => r.id === referralId);
      if (!target) return s;
      return {
        ...s,
        referrals: s.referrals.map((r) =>
          r.id === referralId
            ? { ...r, membershipVerificationStatus: "confirmed-with-consent" }
            : r,
        ),
        stakeholderPartners: s.stakeholderPartners.map((p) =>
          p.id === target.partnerId
            ? {
                ...p,
                metrics: {
                  ...p.metrics,
                  verificationsConfirmed: p.metrics.verificationsConfirmed + 1,
                },
              }
            : p,
        ),
        notifications: notify(s, {
          title: "Consented membership verified",
          body: `${target.aliasLabel} institutional affiliation confirmed with student consent.`,
          tone: "verification",
        }),
      };
    });

  const publishPartnerOpportunity: Ctx["publishPartnerOpportunity"] = (input) => {
    const id = `opp-${uid()}`;
    const partner = state.stakeholderPartners.find((p) => p.id === input.partnerId);
    const deadlineDate = new Date(Date.now() + input.closesInDays * 86400000)
      .toISOString()
      .slice(0, 10);

    const newOpp: Opportunity = {
      id,
      title: input.title.trim(),
      org: displayPartnerName(partner?.id, partner?.shortName ?? "Partner Stakeholder"),
      fundingPartner: displayPartnerName(partner?.id, partner?.name ?? "Partner Organization"),
      partnerId: input.partnerId,
      kind: input.kind,
      location: input.location.trim(),
      compensation: input.compensation.trim(),
      closesInDays: input.closesInDays,
      deadlineDate,
      summary: input.summary.trim(),
      matchReason: `Published transparently via ${displayPartnerName(partner?.id, partner?.shortName ?? "Partner")} fair-access desk.`,
      communities: ["cocis", "cedat", "chuss"],
      eligibilityCriteria: input.eligibilityCriteria,
      applicationSteps: input.applicationSteps,
      fairAccessNotice: STANDARD_NON_GUARANTEE_NOTICE,
    };

    update((s) => ({
      ...s,
      opportunities: [newOpp, ...s.opportunities],
      stakeholderPartners: s.stakeholderPartners.map((p) =>
        p.id === input.partnerId
          ? {
              ...p,
              metrics: {
                ...p.metrics,
                capacitySessions:
                  input.kind === "Training" || input.kind === "Mentorship"
                    ? p.metrics.capacitySessions + 1
                    : p.metrics.capacitySessions,
                campaigns: p.metrics.campaigns + 1,
              },
            }
          : p,
      ),
      notifications: notify(s, {
        title: `New ${input.kind} opportunity published`,
        body: `${newOpp.title} with clear eligibility & deadline (${deadlineDate}).`,
        tone: "opportunity",
      }),
    }));

    return id;
  };

  const createStudentBusiness: Ctx["createStudentBusiness"] = (input) => {
    const id = `biz-${uid()}`;
    const newBiz: Opportunity = {
      id,
      title: input.title.trim(),
      org: `Student Venture · ${input.businessCategory}`,
      fundingPartner: `Founded by ${input.founderLabel.trim()}`,
      founderLabel: input.founderLabel.trim(),
      businessCategory: input.businessCategory,
      kind: "Student Business",
      location: input.location.trim(),
      compensation: input.compensation.trim(),
      closesInDays: 30,
      deadlineDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
      summary: input.summary.trim(),
      matchReason: "Listed directly by a verified student founder in your campus community.",
      communities: input.communities?.length ? input.communities : ["cocis", "mak-alumni"],
      productsOrServices: input.productsOrServices,
      patronsCount: 1,
      boostedCount: 1,
      hiringStudents: input.hiringStudents,
      hiringNote: input.hiringNote?.trim() || undefined,
      imageUrl: input.imageUrl || "/assets/edbridge/biz_tech_repair.jpg",
      eligibilityCriteria: [
        "Open to fellow students, alumni & campus community supporters",
        "Supports student self-reliance and peer employment",
      ],
      applicationSteps: [
        "Tap Support / Order to patronize or connect with the founder",
        "Tap Boost to Circle to help more classmates & alumni notice this business",
      ],
      fairAccessNotice:
        "Verified student-founded small business on Ed-Bridge. Direct patronage helps founders stay enrolled and team up with peers.",
    };

    update((s) => ({
      ...s,
      opportunities: [newBiz, ...s.opportunities],
      notifications: notify(s, {
        title: "Student business spotlight published",
        body: `${newBiz.title} is now discoverable across your campus & alumni circle.`,
        tone: "opportunity",
      }),
    }));

    return id;
  };

  const supportStudentBusiness: Ctx["supportStudentBusiness"] = (businessId, action, note) =>
    update((s) => {
      const target = s.opportunities.find((o) => o.id === businessId);
      const bizTitle = target?.title ?? "Student Business";
      const label =
        action === "patronize"
          ? "Patronized student business"
          : action === "refer-peer"
            ? "Referred peer collaborator to student business"
            : "Boosted student business to circle";

      return {
        ...s,
        opportunities: s.opportunities.map((o) =>
          o.id === businessId
            ? {
                ...o,
                patronsCount: action === "patronize" ? (o.patronsCount ?? 0) + 1 : o.patronsCount,
                boostedCount: action !== "patronize" ? (o.boostedCount ?? 0) + 1 : o.boostedCount,
              }
            : o,
        ),
        impact: [
          {
            id: uid(),
            date: today(),
            type: action === "boost" ? "amplification" : "opportunity",
            label,
            detail: note ? `${bizTitle} — ${note}` : bizTitle,
            privacy: "recognized",
          },
          ...s.impact,
        ],
        notifications: notify(s, {
          title: label,
          body: `${bizTitle} gained your support in the campus community.`,
          tone: "opportunity",
        }),
      };
    });

  const completeOnboarding: Ctx["completeOnboarding"] = (opts) =>
    update((s) => {
      const nextRole = opts?.role ?? "student";
      const nextCommunities = opts?.communities?.length
        ? Array.from(new Set([...s.joinedCommunities, ...opts.communities]))
        : s.joinedCommunities;
      return {
        ...s,
        onboarded: true,
        role: nextRole,
        joinedCommunities: nextCommunities,
        notifications: notify(s, {
          title: "Profile saved with your privacy settings",
          body: `Welcome${opts?.name ? `, ${opts.name}` : ""} (${opts?.institution ?? "Makerere University"}${opts?.field ? ` · ${opts.field}` : ""}). Privacy default: ${opts?.defaultShielded === false ? "Circle members" : "Private by default"}.`,
          tone: "verification",
        }),
      };
    });

  const recordBroadcastShare: Ctx["recordBroadcastShare"] = (input) => {
    const prevCount = state.broadcastShares.length;
    const totalShares = prevCount + 1;
    const remainingSteps = Math.max(0, ALLY_CERT_THRESHOLD - totalShares);
    const newlyUnlocked = prevCount < ALLY_CERT_THRESHOLD && totalShares >= ALLY_CERT_THRESHOLD;

    const platformNames: Record<BroadcastPlatform, string> = {
      whatsapp: "WhatsApp",
      instagram: "Instagram",
      facebook: "Facebook",
      tiktok: "TikTok",
      native: "Social Share",
      "copy-link": "Share Link",
    };

    const record: BroadcastShareRecord = {
      id: `bs-${uid()}`,
      targetId: input.targetId,
      targetKind: input.targetKind,
      targetTitle: input.targetTitle,
      platform: input.platform,
      disclosureMode: input.disclosureMode,
      cardFormat: input.cardFormat,
      date: today(),
      estimatedReachLabel: `${platformNames[input.platform]} · ${
        input.disclosureMode === "shielded-alias"
          ? "Shielded Card"
          : input.disclosureMode === "business-spotlight"
            ? "Student Venture Card"
            : "Verified Circle Card"
      }`,
    };

    update((s) => ({
      ...s,
      broadcastShares: [record, ...s.broadcastShares],
      opportunities:
        input.targetKind === "student-business"
          ? s.opportunities.map((o) =>
              o.id === input.targetId ? { ...o, boostedCount: (o.boostedCount ?? 0) + 1 } : o,
            )
          : s.opportunities,
      impact: [
        {
          id: uid(),
          date: today(),
          type: "amplification",
          label: `Broadcast to ${platformNames[input.platform]}`,
          detail: `${input.targetTitle} (${
            input.disclosureMode === "shielded-alias" ? "Identity Shielded" : "Verified Card"
          })`,
          privacy: "recognized",
        },
        ...s.impact,
      ],
      notifications: notify(s, {
        title: newlyUnlocked
          ? "LinkedIn Impact Certificate Unlocked!"
          : `Broadcast credited (${totalShares}/${ALLY_CERT_THRESHOLD})`,
        body: newlyUnlocked
          ? "You completed 10 verified broadcasts! Download or add your Verified Campus Ally credential to LinkedIn."
          : `${remainingSteps} more share${remainingSteps === 1 ? "" : "s"} left to unlock your LinkedIn-ready Verified Ally Certificate.`,
        tone: "impact",
      }),
    }));

    return { totalShares, remainingSteps, newlyUnlocked };
  };

  const value: Ctx = useMemo(() => {
    const totals = {
      studentsSupported: new Set(
        state.impact
          .filter((i) => i.type === "financial" || i.type === "resource")
          .map((i) => i.detail.split(" — ")[0]),
      ).size,
      mentorships: state.impact.filter((i) => i.type === "mentorship").length,
      referrals: state.impact.filter((i) => i.type === "referral" || i.type === "opportunity")
        .length,
      resources: state.impact.filter((i) => i.type === "resource").length,
      communities: state.joinedCommunities.length,
      amount: 0,
    };

    const totalShares = state.broadcastShares.length;
    const remainingSteps = Math.max(0, ALLY_CERT_THRESHOLD - totalShares);
    const allyCertificate: AllyCertificateStatus = {
      totalShares,
      requiredForCert: ALLY_CERT_THRESHOLD,
      remainingSteps,
      unlocked: totalShares >= ALLY_CERT_THRESHOLD,
      credentialId: "EB-MAK-2026-4192",
      issuedDate: state.broadcastShares[0]?.date ?? today(),
      tierTitle:
        totalShares >= 25
          ? "Senior Campus Catalyst & Peer-Lift Fellow"
          : "Verified Campus Impact & Peer-Support Ally",
      nextMilestoneTitle:
        totalShares < ALLY_CERT_THRESHOLD
          ? `${remainingSteps} more step${remainingSteps === 1 ? "" : "s"} to unlock LinkedIn Certificate`
          : "Unlocked · Ready for LinkedIn & CV",
    };

    return {
      ...state,
      isOffline,
      browserOnline,
      cachedAppeals,
      user: peopleById[CURRENT_USER_ID],
      totals,
      allyCertificate,
      setRole: (role) => update((s) => ({ ...s, role })),
      completeOnboarding,
      supportFinancially,
      toggleBoostRequest,
      addEncouragementComment,
      toggleSimulatedOffline,
      queueOfflineDonation,
      syncQueuedDonations,
      offerSupport,
      postRequestUpdate,
      joinCommunity,
      toggleConnection,
      toggleRepostRequest,
      toggleSaveOpportunity,
      applyOpportunity,
      addProofItem,
      createRequest,
      updateRequestStatus,
      toggleVerificationGate,
      onboardStakeholderPartner,
      togglePartnerNextStep,
      togglePartnerBrandingAuth,
      advancePartnerStatus,
      updatePartnerFocalPersons,
      submitConsentedReferral,
      confirmReferralMembership,
      publishPartnerOpportunity,
      createStudentBusiness,
      supportStudentBusiness,
      recordBroadcastShare,
      markAllRead: () =>
        update((s) => ({
          ...s,
          notifications: s.notifications.map((n) => ({ ...n, read: true })),
        })),
      reset: () => update(() => initial),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, isOffline, browserOnline, cachedAppeals]);

  return <C.Provider value={value}>{children}</C.Provider>;
}

export function useEdBridge() {
  const v = useContext(C);
  if (!v) throw new Error("useEdBridge must be used inside EdBridgeProvider");
  return v;
}
