import type {
  AppNotification,
  AudienceScope,
  BroadcastShareRecord,
  Community,
  DisbursementMode,
  DisclosureLevel,
  FundingStatus,
  GiftChannel,
  GiftLedgerEntry,
  ImpactEvent,
  JointFundRecord,
  LedgerEntry,
  Opportunity,
  Organization,
  PartnerCharter,
  PartnerCommitment,
  PartnerNextStep,
  PayoutLedgerEntry,
  PayoutRecipient,
  Person,
  ProofOfImpactRecord,
  Recommendation,
  StakeholderPartner,
  StudentReferral,
  SupportRequest,
  SurplusLedgerEntry,
  SurplusPolicy,
} from "./types";

export const CURRENT_USER_ID = "p-kizito";

export const PARTNER_BRANDING_AUTHORIZED: Record<string, boolean> = {
  "org-mumsa": false,
  "org-mak-alumni": false,
  "org-laptop-fund": false,
  "org-cedat-guild": false,
  "org-tech-network": false,
  "org-career-alliance": false,
};

const GENERIC_PARTNER_LABELS: Record<string, string> = {
  "org-mumsa": "Campus Association (demo)",
  "org-mak-alumni": "Alumni Network (demo)",
  "org-laptop-fund": "Community Fund (demo)",
  "org-cedat-guild": "Student Guild (demo)",
  "org-tech-network": "Student Tech Network (demo)",
  "org-career-alliance": "Career Alliance (demo)",
};

export function displayPartnerName(id: string | undefined, realName: string): string {
  const normalizedId = id === "mak-alumni" ? "org-mak-alumni" : id;
  if (normalizedId && PARTNER_BRANDING_AUTHORIZED[normalizedId] === true) {
    return realName;
  }
  if (normalizedId && GENERIC_PARTNER_LABELS[normalizedId]) {
    return GENERIC_PARTNER_LABELS[normalizedId];
  }
  return "Partner Organisation (demo)";
}

export function displayMatchingSponsor(request: SupportRequest): string | undefined {
  if (!request.matchingSponsor) return undefined;
  if (!request.matchingSponsorPartnerId) return request.matchingSponsor;
  if (PARTNER_BRANDING_AUTHORIZED[request.matchingSponsorPartnerId] === true) {
    return request.matchingSponsor;
  }
  const partnerLabel = displayPartnerName(request.matchingSponsorPartnerId, "");
  return request.matchingSponsorOffer
    ? `${partnerLabel} ${request.matchingSponsorOffer}`
    : partnerLabel;
}

export const DISCLOSURE_META: Record<
  DisclosureLevel,
  { label: string; subtitle: string; badge: string }
> = {
  "shielded-alias": {
    label: "Private by default",
    subtitle: "Checked by Ed-Bridge. Your name and photo stay hidden from classmates.",
    badge: "Private by default",
  },
  "circle-trusted": {
    label: "Circle members",
    subtitle: "Visible only to verified members in your college and school circles.",
    badge: "Circle members",
  },
  "public-verified": {
    label: "Verified network",
    subtitle: "Your name is visible across verified Ed-Bridge members.",
    badge: "Verified network",
  },
};

export const AUDIENCE_META: Record<AudienceScope, { label: string; description: string }> = {
  "alumni-mentors-only": {
    label: "Alumni & mentors only",
    description: "Hidden from current classmates so your privacy stays protected on campus.",
  },
  "my-communities": {
    label: "My circles only",
    description: "Shared strictly with the college, course, and school circles you chose.",
  },
  "full-network": {
    label: "All verified members",
    description: "Visible to verified alumni, supporters, and partner teams.",
  },
};

export const SURPLUS_POLICY: SurplusPolicy = "platform";

export const GIFT_CHANNELS: GiftChannel[] = ["MTN MoMo", "Airtel Money", "Bank", "Card"];

export const SURPLUS_POLICY_TEXT: Record<SurplusPolicy, string> = {
  platform: "stays with Ed-Bridge to cover running costs",
  next_semester: "rolls over toward the student's next semester need",
  pool: "goes into a shared circle support pool",
};

export const PAYOUT_RECIPIENT_LABEL: Record<PayoutRecipient, string> = {
  student: "the student",
  institution: "the institution",
  vendor: "the vendor",
};

export const PAYOUT_RECIPIENT_TITLE: Record<PayoutRecipient, string> = {
  student: "Student",
  institution: "Institution",
  vendor: "Vendor",
};

export const FUNDING_STATUS_LABEL: Record<FundingStatus, string> = {
  open: "Open",
  goal_reached: "Goal reached",
  settled: "Settled",
};

export function recipientAgreementNote(recipient: PayoutRecipient): string | null {
  return recipient === "institution" || recipient === "vendor"
    ? "Planned: subject to agreement with the institution"
    : null;
}

export function computeSurplus(raisedUGX: number, goalUGX: number): number {
  return Math.max(0, raisedUGX - goalUGX);
}

export function computePayout(raisedUGX: number, goalUGX: number): number {
  if (goalUGX <= 0) return 0;
  return Math.min(raisedUGX, goalUGX);
}

export function formatSurplusDisclosure(
  goalUGX: number,
  payoutRecipient: PayoutRecipient,
  policy: SurplusPolicy = SURPLUS_POLICY,
): string {
  return `Up to UGX ${goalUGX.toLocaleString("en-US")} goes to ${PAYOUT_RECIPIENT_LABEL[payoutRecipient]} for this need. If more than the goal is raised, the extra ${SURPLUS_POLICY_TEXT[policy]}.`;
}

export function disbursementToRecipient(mode: DisbursementMode): PayoutRecipient {
  if (mode === "direct-bursar") return "institution";
  if (mode === "direct-vendor") return "vendor";
  return "student";
}

export function requestRefPrefix(request: Pick<SupportRequest, "id" | "aliasLabel">): string {
  const match = request.aliasLabel.match(/#?(EB-\d+)/i);
  if (match?.[1]) return match[1].toUpperCase();
  const suffix =
    request.id
      .replace(/[^a-z0-9]/gi, "")
      .slice(-3)
      .toUpperCase() || "000";
  return `EB-${suffix}`;
}

export function nextGiftReference(request: SupportRequest): string {
  const giftCount = request.ledger.filter((e) => e.kind === "gift").length;
  return `${requestRefPrefix(request)}-${String(giftCount + 1).padStart(4, "0")}`;
}

export function summarizeLedger(request: SupportRequest) {
  const gifts = request.ledger.filter((e): e is GiftLedgerEntry => e.kind === "gift");
  const goalUGX = request.goalUGX ?? request.amountNeeded ?? 0;
  const raisedUGX = request.raisedUGX ?? request.amountRaised ?? 0;
  const payoutUGX = computePayout(raisedUGX, goalUGX);
  const surplusUGX = computeSurplus(raisedUGX, goalUGX);
  const prefix = requestRefPrefix(request);

  const existingPayout = request.ledger.find((e): e is PayoutLedgerEntry => e.kind === "payout");
  const existingSurplus = request.ledger.find((e): e is SurplusLedgerEntry => e.kind === "surplus");

  const payoutEntry: PayoutLedgerEntry = existingPayout
    ? { ...existingPayout, amount: payoutUGX, recipient: request.payoutRecipient }
    : {
        id: `pay-${request.id}`,
        kind: "payout",
        recipient: request.payoutRecipient,
        reference: `${prefix}-PAYOUT`,
        amount: payoutUGX,
        time: request.fundingStatus === "settled" ? request.createdAt : "Planned (simulated)",
        simulated: true,
      };

  const surplusEntry: SurplusLedgerEntry = existingSurplus
    ? { ...existingSurplus, amount: surplusUGX, policy: SURPLUS_POLICY }
    : {
        id: `sur-${request.id}`,
        kind: "surplus",
        policy: SURPLUS_POLICY,
        reference: `${prefix}-SURPLUS`,
        amount: surplusUGX,
        time: surplusUGX > 0 ? "Calculated" : "None",
      };

  return {
    gifts,
    payoutEntry,
    surplusEntry,
    goalUGX,
    raisedUGX,
    payoutUGX,
    surplusUGX,
  };
}

export function aggregateLedgerTotals(requests: SupportRequest[]) {
  const channelTotals = Object.fromEntries(
    GIFT_CHANNELS.map((channel) => [channel, { channel, count: 0, totalUGX: 0 }]),
  ) as Record<GiftChannel, { channel: GiftChannel; count: number; totalUGX: number }>;

  const byRequest = requests.map((req) => {
    const summary = summarizeLedger(req);
    for (const gift of summary.gifts) {
      const bucket = channelTotals[gift.channel];
      if (bucket) {
        bucket.count += 1;
        bucket.totalUGX += gift.amount;
      }
    }
    return {
      id: req.id,
      title: req.title,
      aliasLabel: req.aliasLabel,
      payoutRecipient: req.payoutRecipient,
      fundingStatus: req.fundingStatus,
      goalUGX: summary.goalUGX,
      raisedUGX: summary.raisedUGX,
      payoutUGX: summary.payoutUGX,
      surplusUGX: summary.surplusUGX,
      giftCount: summary.gifts.length,
    };
  });

  const byChannel = GIFT_CHANNELS.map((c) => channelTotals[c]);
  const totalRaisedUGX = byRequest.reduce((sum, r) => sum + r.raisedUGX, 0);
  const totalPayoutUGX = byRequest.reduce((sum, r) => sum + r.payoutUGX, 0);
  const totalSurplusUGX = byRequest.reduce((sum, r) => sum + r.surplusUGX, 0);

  return { byChannel, byRequest, totalRaisedUGX, totalPayoutUGX, totalSurplusUGX };
}

export function getVerificationGate(req: SupportRequest) {
  if (req.verificationGate) return req.verificationGate;
  return {
    enrolmentVerified: Boolean(req.checks.studentStatus && req.checks.humanReview),
    needDocumented: Boolean(req.checks.documents && req.checks.humanReview),
    recipientDetailsVerified: Boolean(req.checks.identity && req.checks.humanReview),
  };
}

export function isPayoutVerificationComplete(req: SupportRequest): boolean {
  const gate = getVerificationGate(req);
  return (
    gate.enrolmentVerified &&
    gate.needDocumented &&
    gate.recipientDetailsVerified &&
    req.status === "verified"
  );
}

export function getStudentVerificationSteps(req: SupportRequest) {
  const gate = getVerificationGate(req);
  const ambassadorChecked =
    req.status === "verified" || (gate.enrolmentVerified && gate.needDocumented);
  const edBridgeApproved = req.status === "verified";
  return [
    { key: "submitted", label: "Submitted", done: true },
    { key: "ambassador", label: "Checked by a campus ambassador", done: ambassadorChecked },
    { key: "approved", label: "Approved by Ed-Bridge", done: edBridgeApproved },
  ] as const;
}

export const DISBURSEMENT_META: Record<DisbursementMode, { label: string; badge: string }> = {
  "direct-bursar": {
    label: "Institution via Makerere PRN (planned: subject to agreement)",
    badge: "Institution (planned)",
  },
  "direct-vendor": {
    label: "Vendor (planned: subject to agreement)",
    badge: "Vendor (planned)",
  },
  "milestone-stipend": {
    label: "Student",
    badge: "Student",
  },
};

export const PHOTO_URL: Record<string, string> = {
  hero_student: "/assets/edbridge/hero_student.jpg",
  student_1: "/assets/edbridge/student_1.jpg",
  student_2: "/assets/edbridge/student_2.jpg",
  student_3: "/assets/edbridge/student_3.jpg",
  student_4: "/assets/edbridge/student_4.jpg",
  student_5: "/assets/edbridge/student_5.jpg",
  student_6: "/assets/edbridge/student_6.jpg",
};

export const communities: Community[] = [
  {
    id: "cocis",
    name: "College of Computing and Information Sciences",
    short: "CoCIS",
    kind: "college",
    tagline: "Makerere's computing, IT and information science community.",
    members: 1420,
    studentsHelped: 46,
    mentorshipSessions: 88,
    opportunitiesCreated: 34,
    resourcesShared: 27,
    accent: "primary",
  },
  {
    id: "cedat",
    name: "College of Engineering, Design, Art and Technology",
    short: "CEDAT",
    kind: "college",
    tagline: "Engineers, designers and builders supporting their own.",
    members: 1180,
    studentsHelped: 28,
    mentorshipSessions: 61,
    opportunitiesCreated: 22,
    resourcesShared: 19,
    accent: "connection",
  },
  {
    id: "chuss",
    name: "College of Humanities and Social Sciences",
    short: "CHUSS",
    kind: "college",
    tagline: "Humanities students, researchers and alumni.",
    members: 1610,
    studentsHelped: 21,
    mentorshipSessions: 40,
    opportunitiesCreated: 14,
    resourcesShared: 9,
    accent: "cyan",
  },
  {
    id: "caes",
    name: "College of Agricultural and Environmental Sciences",
    short: "CAES",
    kind: "college",
    tagline: "Agriculture, food systems and environment.",
    members: 970,
    studentsHelped: 17,
    mentorshipSessions: 26,
    opportunitiesCreated: 11,
    resourcesShared: 12,
    accent: "success",
  },
  {
    id: "conas",
    name: "College of Natural Sciences",
    short: "CONAS",
    kind: "college",
    tagline: "Mathematics, physics, chemistry and biology.",
    members: 840,
    studentsHelped: 13,
    mentorshipSessions: 18,
    opportunitiesCreated: 8,
    resourcesShared: 6,
    accent: "primary",
  },
  {
    id: "cs",
    name: "Computer Science (Makerere)",
    short: "Computer Science",
    kind: "course",
    tagline: "Everyone on the BSc Computer Science programme, past and present.",
    members: 520,
    studentsHelped: 31,
    mentorshipSessions: 74,
    opportunitiesCreated: 29,
    resourcesShared: 21,
    accent: "connection",
  },
  {
    id: "busia-alumni",
    name: "Busia Secondary School Alumni",
    short: "Busia SS Alumni",
    kind: "school-alumni",
    tagline: "From Busia to campus — and back again.",
    members: 214,
    studentsHelped: 12,
    mentorshipSessions: 23,
    opportunitiesCreated: 7,
    resourcesShared: 10,
    accent: "cyan",
  },
  {
    id: "mak-alumni",
    name: "Makerere Alumni Network",
    short: "Mak Alumni",
    kind: "organization",
    tagline: "Graduates giving structured support back to campus.",
    members: 3120,
    studentsHelped: 58,
    mentorshipSessions: 132,
    opportunitiesCreated: 47,
    resourcesShared: 33,
    accent: "success",
  },
];

export const people: Person[] = [
  {
    id: CURRENT_USER_ID,
    name: "Kizito Fahad",
    role: "student",
    headline: "Computer Science, Year 2 — CoCIS",
    college: "CoCIS",
    course: "Computer Science",
    year: 2,
    secondarySchool: "Busia Secondary School",
    communities: ["cocis", "cs", "busia-alumni"],
    skills: ["React", "Python", "Data structures", "Community organising"],
    offers: ["mentorship", "referral", "amplification"],
    verified: true,
    trustScore: 88,
    bio: "Second-year Computer Science student who runs a weekend coding club for first-years.",
    photoKey: "student_1",
  },
  {
    id: "p-amina",
    name: "Amina N.",
    role: "student",
    headline: "Computer Science, Year 2 — CoCIS",
    college: "CoCIS",
    course: "Computer Science",
    year: 2,
    secondarySchool: "Tororo Girls School",
    communities: ["cocis", "cs"],
    skills: ["Java", "Databases"],
    offers: ["amplification"],
    verified: true,
    trustScore: 91,
    bio: "Works part-time at a campus print shop while completing her second year.",
    photoKey: "student_2",
  },
  {
    id: "p-david",
    name: "David K.",
    role: "student",
    headline: "Civil Engineering, Year 3 — CEDAT",
    college: "CEDAT",
    course: "Civil Engineering",
    year: 3,
    secondarySchool: "Busia Secondary School",
    communities: ["cedat", "busia-alumni"],
    skills: ["AutoCAD", "Surveying"],
    offers: ["referral"],
    verified: true,
    trustScore: 84,
    bio: "Third-year engineering student from Busia, active in the district students' association.",
    photoKey: "student_3",
  },
  {
    id: "p-sarah",
    name: "Sarah M.",
    role: "mentor",
    headline: "Software Engineer — CoCIS alumna (2019)",
    college: "CoCIS",
    course: "Computer Science",
    secondarySchool: "Gayaza High School",
    communities: ["cocis", "cs", "mak-alumni"],
    skills: ["Backend engineering", "Career coaching"],
    offers: ["mentorship", "opportunity", "referral"],
    verified: true,
    trustScore: 95,
    bio: "Mentors two students each semester on backend engineering and interview prep.",
    photoKey: "student_4",
  },
  {
    id: "p-brian",
    name: "Brian O.",
    role: "alumni",
    headline: "Product Manager — Mak Alumni Network",
    college: "COBAMS",
    course: "Business Computing",
    secondarySchool: "Busia Secondary School",
    communities: ["mak-alumni", "busia-alumni"],
    skills: ["Product", "Fundraising"],
    offers: ["financial", "opportunity", "mentorship"],
    verified: true,
    trustScore: 93,
    bio: "Coordinates the Busia alumni tuition circle.",
    photoKey: "student_5",
  },
  {
    id: "p-joel",
    name: "Joel T.",
    role: "student",
    headline: "Software Engineering, Year 1 — CoCIS",
    college: "CoCIS",
    course: "Software Engineering",
    year: 1,
    secondarySchool: "Busia Secondary School",
    communities: ["cocis", "busia-alumni"],
    skills: ["JavaScript"],
    offers: [],
    verified: true,
    trustScore: 79,
    bio: "First-year student adjusting to campus life, looking for a study group.",
    photoKey: "student_6",
  },
  {
    id: "p-peter",
    name: "Peter M.",
    role: "supporter",
    headline: "Data Analyst — CoCIS alumnus (2017)",
    college: "CoCIS",
    course: "Computer Science",
    secondarySchool: "Namilyango College",
    communities: ["cocis", "cs", "mak-alumni"],
    skills: ["Analytics", "SQL"],
    offers: ["financial", "mentorship"],
    verified: true,
    trustScore: 92,
    bio: "Supports one tuition request per semester and mentors data-science beginners.",
  },
  {
    id: "p-esther",
    name: "Esther K.",
    role: "student",
    headline: "Social Work, Year 2 — CHUSS",
    college: "CHUSS",
    course: "Social Work",
    year: 2,
    secondarySchool: "Tororo Girls School",
    communities: ["chuss"],
    skills: ["Counselling", "Community work"],
    offers: ["amplification"],
    verified: true,
    trustScore: 78,
    bio: "Volunteers with a student welfare desk.",
  },
  {
    id: "p-fatuma",
    name: "Fatuma B.",
    role: "student",
    headline: "Agribusiness, Year 2 — CAES",
    college: "CAES",
    course: "Agribusiness",
    year: 2,
    secondarySchool: "Busia Secondary School",
    communities: ["caes", "busia-alumni"],
    skills: ["Field research"],
    offers: [],
    verified: true,
    trustScore: 81,
    bio: "Studying smallholder value chains in eastern Uganda.",
  },
  {
    id: "p-collins",
    name: "Collins B.",
    role: "student",
    headline: "Electrical Engineering, Year 2 — CEDAT",
    college: "CEDAT",
    course: "Electrical Engineering",
    year: 2,
    secondarySchool: "Ntare School",
    communities: ["cedat"],
    skills: ["Embedded systems"],
    offers: ["resource"],
    verified: true,
    trustScore: 80,
    bio: "Repairs and refurbishes donated laptops for classmates.",
  },
  {
    id: "p-hassan",
    name: "Hassan L.",
    role: "student",
    headline: "Computer Science, Year 3 — CoCIS",
    college: "CoCIS",
    course: "Computer Science",
    year: 3,
    secondarySchool: "Busia Secondary School",
    communities: ["cocis", "cs", "busia-alumni"],
    skills: ["Android", "Kotlin"],
    offers: ["mentorship", "amplification"],
    verified: true,
    trustScore: 86,
    bio: "Builds Android apps for campus clubs.",
  },
];

export const peopleById = Object.fromEntries(people.map((p) => [p.id, p]));
export const communitiesById = Object.fromEntries(communities.map((c) => [c.id, c]));

export const supportRequests: SupportRequest[] = [
  {
    id: "r-shielded-tuition",
    personId: "p-amina",
    title: "UGX 350,000 exam permit tuition clearance",
    category: "Tuition",
    need: "Tuition balance support ahead of Semester 2 exam permit deadline.",
    why: "Academic standing is 4.2 GPA. A temporary family cash-flow gap left a balance; clearing the fee invoice unlocks end-of-semester exams.",
    amountNeeded: 350000,
    amountRaised: 210000,
    goalUGX: 350000,
    raisedUGX: 210000,
    payoutRecipient: "institution",
    fundingStatus: "open",
    ledger: [
      {
        id: "g-402-1",
        kind: "gift",
        channel: "MTN MoMo",
        reference: "EB-402-0001",
        amount: 100000,
        time: "2026-11-09 14:20",
        maskedPhone: "0772 *** 419",
        prn: "209402",
        otpReceipt: "418204",
        donorName: "Brian O.",
        donorVerifiedTick: true,
        encouragementNote: "Keep going — exams first, everything else after.",
      },
      {
        id: "g-402-2",
        kind: "gift",
        channel: "Airtel Money",
        reference: "EB-402-0002",
        amount: 60000,
        time: "2026-11-10 09:45",
        maskedPhone: "0754 *** 882",
        prn: "209402",
        otpReceipt: "592017",
        platformTipUGX: 500,
        donorName: "Sarah M.",
        donorVerifiedTick: true,
      },
      {
        id: "g-402-3",
        kind: "gift",
        channel: "Bank",
        reference: "EB-402-0003",
        amount: 50000,
        time: "2026-11-11 16:10",
        prn: "209402",
        donorName: "Circle Member",
        donorVerifiedTick: true,
      },
      {
        id: "p-402-1",
        kind: "payout",
        recipient: "institution",
        reference: "EB-402-PAYOUT",
        amount: 210000,
        time: "Planned (simulated)",
        simulated: true,
      },
      {
        id: "s-402-1",
        kind: "surplus",
        policy: "platform",
        reference: "EB-402-SURPLUS",
        amount: 0,
        time: "None",
      },
    ],
    deadlineDays: 9,
    supporters: 6,
    supportTypes: ["financial", "opportunity", "mentorship"],
    status: "verified",
    checks: { identity: true, studentStatus: true, documents: true, humanReview: true },
    createdAt: "2026-11-08",
    disclosureLevel: "shielded-alias",
    audienceScope: "alumni-mentors-only",
    disbursementMode: "direct-bursar",
    aliasLabel: "Verified CoCIS Year 2 Student · #EB-402",
    yearOfStudy: "Year 2",
    matchingSponsor: "Mak Alumni matches 1:1 up to UGX 100,000",
    matchingSponsorPartnerId: "org-mak-alumni",
    matchingSponsorOffer: "matches 1:1 up to UGX 100,000",
    updates: [
      {
        id: "u-402-c1",
        authorLabel: "Brian O.",
        date: "5 hours ago",
        milestoneTag: "Supporter note",
        message: "CoCIS alumni are behind you. Focus on revision — we share in your success.",
        authorVerifiedTick: true,
        isComment: true,
      },
      {
        id: "u-1",
        authorLabel: "Student #EB-402",
        date: "2 days ago",
        milestoneTag: "50% Milestone",
        message:
          "Thank you so much to the 6 alumni who stepped in quietly! Over half the fee goal is covered. I also applied for the part-time data role listed here.",
        isGratitude: true,
      },
    ],
  },
  {
    id: "r-cedat-tuition",
    personId: "p-david",
    title: "UGX 480,000 final-year exam permit balance",
    category: "Tuition",
    need: "Tuition top-up so I can sit Civil Engineering finals starting next Monday.",
    why: "Saved part of my tuition from weekend CAD work, and classmates started pooling the rest. Clearing this balance unlocks my exam permit before the deadline.",
    amountNeeded: 480000,
    amountRaised: 310000,
    goalUGX: 480000,
    raisedUGX: 310000,
    payoutRecipient: "institution",
    fundingStatus: "open",
    ledger: [
      {
        id: "g-518-1",
        kind: "gift",
        channel: "MTN MoMo",
        reference: "EB-518-0001",
        amount: 120000,
        time: "2026-12-12 10:15",
        maskedPhone: "0782 *** 114",
        prn: "209518",
        otpReceipt: "739102",
        platformTipUGX: 500,
        donorName: "Peter M.",
        donorVerifiedTick: true,
      },
      {
        id: "g-518-2",
        kind: "gift",
        channel: "Airtel Money",
        reference: "EB-518-0002",
        amount: 110000,
        time: "2026-12-14 17:40",
        maskedPhone: "0701 *** 603",
        prn: "209518",
        otpReceipt: "284619",
        donorName: "CEDAT Coursemate",
        donorVerifiedTick: true,
      },
      {
        id: "g-518-3",
        kind: "gift",
        channel: "MTN MoMo",
        reference: "EB-518-0003",
        amount: 80000,
        time: "2026-12-16 09:05",
        maskedPhone: "0776 *** 930",
        prn: "209518",
        otpReceipt: "640155",
        donorName: "Busia Alumni Circle",
        donorVerifiedTick: true,
      },
      {
        id: "p-518-1",
        kind: "payout",
        recipient: "institution",
        reference: "EB-518-PAYOUT",
        amount: 310000,
        time: "Planned (simulated)",
        simulated: true,
      },
      {
        id: "s-518-1",
        kind: "surplus",
        policy: "platform",
        reference: "EB-518-SURPLUS",
        amount: 0,
        time: "None",
      },
    ],
    deadlineDays: 2,
    supporters: 9,
    supportTypes: ["financial", "amplification"],
    status: "verified",
    checks: { identity: true, studentStatus: true, documents: true, humanReview: true },
    createdAt: "2026-12-11",
    disclosureLevel: "public-verified",
    audienceScope: "full-network",
    disbursementMode: "direct-bursar",
    aliasLabel: "David K. (CEDAT Year 3)",
    yearOfStudy: "Year 3",
    displayPhotoUrl: "/assets/edbridge/student_3.jpg",
    updates: [
      {
        id: "u-518-c1",
        authorLabel: "Peter M.",
        date: "3 hours ago",
        milestoneTag: "Supporter note",
        message: "You are almost there David! Sharing with our WhatsApp hall group tonight.",
        authorVerifiedTick: true,
        isComment: true,
      },
      {
        id: "u-518-1",
        authorLabel: "Student #EB-518",
        date: "Yesterday",
        milestoneTag: "Under 48h left",
        message:
          "9 coursemates and alumni pitched in within 48 hours. UGX 170,000 left to clear the portal balance before exam permits close.",
        isGratitude: true,
      },
    ],
  },
  {
    id: "r-chuss-tuition",
    personId: "p-esther",
    title: "UGX 220,000 functional fees for Semester 2",
    category: "Tuition",
    need: "Remaining functional fee balance required to register coursework and finals.",
    why: "Family harvest payout shifted by three weeks. Small contributions from fellow students and hall alumni keep me from deferring the semester.",
    amountNeeded: 220000,
    amountRaised: 145000,
    goalUGX: 220000,
    raisedUGX: 145000,
    payoutRecipient: "institution",
    fundingStatus: "open",
    ledger: [
      {
        id: "g-604-1",
        kind: "gift",
        channel: "MTN MoMo",
        reference: "EB-604-0001",
        amount: 95000,
        time: "2026-12-13 13:20",
      },
      {
        id: "g-604-2",
        kind: "gift",
        channel: "Airtel Money",
        reference: "EB-604-0002",
        amount: 50000,
        time: "2026-12-15 16:05",
      },
      {
        id: "p-604-1",
        kind: "payout",
        recipient: "institution",
        reference: "EB-604-PAYOUT",
        amount: 145000,
        time: "Planned (simulated)",
        simulated: true,
      },
      {
        id: "s-604-1",
        kind: "surplus",
        policy: "platform",
        reference: "EB-604-SURPLUS",
        amount: 0,
        time: "None",
      },
    ],
    deadlineDays: 11,
    supporters: 7,
    supportTypes: ["financial", "amplification"],
    status: "verified",
    checks: { identity: true, studentStatus: true, documents: true, humanReview: true },
    createdAt: "2026-12-12",
    disclosureLevel: "shielded-alias",
    audienceScope: "my-communities",
    disbursementMode: "direct-bursar",
    aliasLabel: "Verified CHUSS Year 2 Student · #EB-604",
    yearOfStudy: "Year 2",
    updates: [
      {
        id: "u-604-1",
        authorLabel: "Student #EB-604",
        date: "2 days ago",
        milestoneTag: "65% Reached",
        message:
          "Thank you to everyone in my circle who shared this privately. Only UGX 75,000 remains.",
        isGratitude: true,
      },
    ],
  },
  {
    id: "r-caes-tuition",
    personId: "p-fatuma",
    title: "UGX 290,000 tuition instalment for practicals",
    category: "Tuition",
    need: "Final Semester 2 tuition instalment to clear registration before field assessments.",
    why: "With help from surrounding students in my college and alumni circle, this balance reached its goal — any extra follows our disclosed surplus policy.",
    amountNeeded: 290000,
    amountRaised: 310000,
    goalUGX: 290000,
    raisedUGX: 310000,
    payoutRecipient: "institution",
    fundingStatus: "goal_reached",
    ledger: [
      {
        id: "g-712-1",
        kind: "gift",
        channel: "MTN MoMo",
        reference: "EB-712-0001",
        amount: 160000,
        time: "2026-12-10 08:30",
        maskedPhone: "0774 *** 229",
        prn: "209712",
        otpReceipt: "815423",
        donorName: "Hassan L.",
        donorVerifiedTick: true,
      },
      {
        id: "g-712-2",
        kind: "gift",
        channel: "Bank",
        reference: "EB-712-0002",
        amount: 150000,
        time: "2026-12-11 14:10",
        prn: "209712",
        donorName: "Alumni Network (demo)",
        donorVerifiedTick: true,
      },
      {
        id: "p-712-1",
        kind: "payout",
        recipient: "institution",
        reference: "EB-712-PAYOUT",
        amount: 290000,
        time: "Planned (simulated)",
        simulated: true,
      },
      {
        id: "s-712-1",
        kind: "surplus",
        policy: "platform",
        reference: "EB-712-SURPLUS",
        amount: 20000,
        time: "Calculated",
      },
    ],
    deadlineDays: 4,
    supporters: 11,
    supportTypes: ["financial", "amplification"],
    status: "verified",
    checks: { identity: true, studentStatus: true, documents: true, humanReview: true },
    createdAt: "2026-12-09",
    disclosureLevel: "public-verified",
    audienceScope: "my-communities",
    disbursementMode: "direct-bursar",
    aliasLabel: "Fatuma B. (CAES Year 2)",
    yearOfStudy: "Year 2",
    displayPhotoUrl: "/assets/edbridge/student_4.jpg",
    updates: [
      {
        id: "u-712-1",
        authorLabel: "Ed-Bridge Milestone",
        date: "1 day ago",
        milestoneTag: "Goal reached",
        message:
          "Goal reached with 11 supporters. Any extra above the goal stays with Ed-Bridge to cover running costs.",
      },
    ],
  },
  {
    id: "r-joel-laptop",
    personId: "p-joel",
    title: "Loaner laptop or equipment grant for coding labs",
    category: "Laptop / Equipment",
    need: "Access to a refurbished 8GB RAM laptop (or semester loan) for software practicals.",
    why: "Currently sharing a lab workstation with three peers during restricted evening hours. Even a temporary semester loan from an alumnus or lab scheme solves this.",
    resourceNeeded: "Refurbished laptop (loan or grant)",
    amountNeeded: 900000,
    amountRaised: 300000,
    goalUGX: 900000,
    raisedUGX: 300000,
    payoutRecipient: "vendor",
    fundingStatus: "open",
    ledger: [
      {
        id: "g-joe-1",
        kind: "gift",
        channel: "Bank",
        reference: "EB-JOE-0001",
        amount: 200000,
        time: "2026-11-04 11:05",
      },
      {
        id: "g-joe-2",
        kind: "gift",
        channel: "Card",
        reference: "EB-JOE-0002",
        amount: 100000,
        time: "2026-11-06 18:30",
      },
      {
        id: "p-joe-1",
        kind: "payout",
        recipient: "vendor",
        reference: "EB-JOE-PAYOUT",
        amount: 300000,
        time: "Planned (simulated)",
        simulated: true,
      },
      {
        id: "s-joe-1",
        kind: "surplus",
        policy: "platform",
        reference: "EB-JOE-SURPLUS",
        amount: 0,
        time: "None",
      },
    ],
    deadlineDays: 21,
    supporters: 4,
    supportTypes: ["resource", "financial", "mentorship", "amplification"],
    status: "verified",
    checks: { identity: true, studentStatus: true, documents: true, humanReview: true },
    createdAt: "2026-11-02",
    disclosureLevel: "circle-trusted",
    audienceScope: "my-communities",
    disbursementMode: "direct-vendor",
    aliasLabel: "Joel T. (CoCIS Year 1)",
    matchingSponsor: "Eastern Uganda Laptop Fund contributes hardware match",
    matchingSponsorPartnerId: "org-laptop-fund",
    matchingSponsorOffer: "contributes hardware match",
    updates: [
      {
        id: "u-2",
        authorLabel: "Joel T.",
        date: "Yesterday",
        milestoneTag: "Equipment Check",
        message:
          "Completed Data Structures lab 3 using borrowed workshop hours — grateful for the mentorship check-in from Sarah M.!",
      },
    ],
  },
  {
    id: "r-esther-sustenance",
    personId: "p-esther",
    title: "One month hostel & campus sustenance voucher",
    category: "Accommodation",
    need: "UGX 280,000 hostel & meal support while district support processes.",
    why: "Payment date shifted by 4 weeks. Hostel support prevents a 3-hour daily commute during coursework weeks.",
    amountNeeded: 280000,
    amountRaised: 145000,
    goalUGX: 280000,
    raisedUGX: 145000,
    payoutRecipient: "vendor",
    fundingStatus: "open",
    ledger: [
      {
        id: "g-189-1",
        kind: "gift",
        channel: "MTN MoMo",
        reference: "EB-189-0001",
        amount: 95000,
        time: "2026-11-11 10:15",
      },
      {
        id: "g-189-2",
        kind: "gift",
        channel: "Airtel Money",
        reference: "EB-189-0002",
        amount: 50000,
        time: "2026-11-12 15:40",
      },
      {
        id: "p-189-1",
        kind: "payout",
        recipient: "vendor",
        reference: "EB-189-PAYOUT",
        amount: 145000,
        time: "Planned (simulated)",
        simulated: true,
      },
      {
        id: "s-189-1",
        kind: "surplus",
        policy: "platform",
        reference: "EB-189-SURPLUS",
        amount: 0,
        time: "None",
      },
    ],
    deadlineDays: 6,
    supporters: 5,
    supportTypes: ["financial", "referral", "amplification"],
    status: "verified",
    checks: { identity: true, studentStatus: true, documents: true, humanReview: true },
    createdAt: "2026-11-10",
    disclosureLevel: "shielded-alias",
    audienceScope: "alumni-mentors-only",
    disbursementMode: "direct-vendor",
    aliasLabel: "Verified CHUSS Year 2 Student · #EB-189",
    updates: [
      {
        id: "u-3",
        authorLabel: "Student #EB-189",
        date: "3 days ago",
        milestoneTag: "50% Funded",
        message:
          "Half of the hostel goal is covered. Thank you for protecting my privacy while helping me stay near campus.",
        isGratitude: true,
      },
    ],
  },
  {
    id: "r-books-goal-reached",
    personId: "p-hassan",
    title: "Data structures textbooks & lab manual printing",
    category: "Academic Resources",
    need: "UGX 120,000 for required Year 3 algorithms textbooks and lab manuals.",
    why: "Shared department copies are booked out before continuous assessments; owning a core set keeps study group sessions on track.",
    amountNeeded: 120000,
    amountRaised: 140000,
    goalUGX: 120000,
    raisedUGX: 140000,
    payoutRecipient: "student",
    fundingStatus: "goal_reached",
    ledger: [
      {
        id: "g-305-1",
        kind: "gift",
        channel: "MTN MoMo",
        reference: "EB-305-0001",
        amount: 70000,
        time: "2026-11-09 08:50",
      },
      {
        id: "g-305-2",
        kind: "gift",
        channel: "Card",
        reference: "EB-305-0002",
        amount: 70000,
        time: "2026-11-10 19:20",
      },
      {
        id: "p-305-1",
        kind: "payout",
        recipient: "student",
        reference: "EB-305-PAYOUT",
        amount: 120000,
        time: "Planned (simulated)",
        simulated: true,
      },
      {
        id: "s-305-1",
        kind: "surplus",
        policy: "platform",
        reference: "EB-305-SURPLUS",
        amount: 20000,
        time: "Calculated",
      },
    ],
    deadlineDays: 4,
    supporters: 2,
    supportTypes: ["financial", "resource"],
    status: "verified",
    checks: { identity: true, studentStatus: true, documents: true, humanReview: true },
    createdAt: "2026-11-07",
    disclosureLevel: "shielded-alias",
    audienceScope: "my-communities",
    disbursementMode: "milestone-stipend",
    aliasLabel: "Verified CoCIS Year 3 Student · #EB-305",
    updates: [
      {
        id: "u-4",
        authorLabel: "Ed-Bridge Milestone",
        date: "1 day ago",
        milestoneTag: "Goal reached",
        message:
          "Goal reached. Any further gifts are handled under the surplus policy: stays with Ed-Bridge to cover running costs.",
      },
    ],
  },
  {
    id: "r-fatuma-mentor",
    personId: "p-fatuma",
    title: "Field mentor for agribusiness maize research",
    category: "Mentorship",
    need: "2-hour review of research methodology & field contacts in Eastern Uganda.",
    why: "Researching smallholder maize value chains; looking for an alumnus in agribusiness or NGO research for guidance — no funding needed.",
    goalUGX: 0,
    raisedUGX: 0,
    payoutRecipient: "student",
    fundingStatus: "open",
    ledger: [],
    deadlineDays: 30,
    supporters: 2,
    supportTypes: ["mentorship", "opportunity", "referral"],
    status: "verified",
    checks: { identity: true, studentStatus: true, documents: true, humanReview: true },
    createdAt: "2026-10-28",
    disclosureLevel: "public-verified",
    audienceScope: "full-network",
    disbursementMode: "milestone-stipend",
    aliasLabel: "Fatuma B. (CAES Year 2)",
    updates: [],
  },
  {
    id: "r-collins-intern",
    personId: "p-collins",
    title: "Industrial training placement in power systems",
    category: "Career / Internship",
    need: "Recess-term electrical engineering internship or referral near Kampala.",
    why: "Compulsory industrial training starts next month. Seeking a referral from CEDAT alumni working in energy or telecoms.",
    goalUGX: 0,
    raisedUGX: 0,
    payoutRecipient: "student",
    fundingStatus: "open",
    ledger: [],
    deadlineDays: 18,
    supporters: 1,
    supportTypes: ["opportunity", "referral", "mentorship"],
    status: "pending",
    checks: { identity: true, studentStatus: true, documents: true, humanReview: false },
    createdAt: "2026-11-12",
    disclosureLevel: "circle-trusted",
    audienceScope: "my-communities",
    disbursementMode: "milestone-stipend",
    aliasLabel: "Collins B. (CEDAT Year 2)",
    updates: [],
  },
];

export const REQUEST_ID_ALIAS: Record<string, string> = {
  "r-amina-tuition": "r-shielded-tuition",
  "r-esther-accom": "r-esther-sustenance",
};

export const STANDARD_NON_GUARANTEE_NOTICE =
  "Applying or registering on Ed-Bridge does not automatically guarantee financial assistance. Awards follow transparent, non-discriminatory eligibility review and verified need.";

export const opportunities: Opportunity[] = [
  {
    id: "o-1",
    title: "Kintu & Co. Laptop Diagnostics & Repair",
    org: "Student Venture · CoCIS Block B",
    fundingPartner: "Daniel Kintu (BSc CS, Yr 3)",
    founderLabel: "Daniel Kintu · BSc CS Yr 3",
    businessCategory: "Tech & Repairs",
    kind: "Student Business",
    location: "CoCIS Courtyard",
    compensation: "From UGX 15,000",
    closesInDays: 30,
    deadlineDate: "2026-12-28",
    patronsCount: 28,
    boostedCount: 19,
    hiringStudents: true,
    hiringNote: "Training & paying 2 Year-1 CoCIS peers on weekend setups.",
    productsOrServices: ["SSD & RAM Upgrade", "OS Recovery", "Keyboard Swap"],
    whatsappContact: "demo",
    imageUrl: "/assets/edbridge/biz_tech_repair.jpg",
    summary:
      "Fast campus laptop repairs & upgrades — keeping classmates exam-ready while employing Year-1 peers.",
    matchReason: "Matched from CoCIS · 28 students backed this desk.",
    communities: ["cocis", "cs", "conas"],
    eligibilityCriteria: ["Open to students, staff & alumni", "Upfront quote before repair"],
    applicationSteps: [
      "Tap Support / Order to book diagnostics",
      "Tap Boost to Circle so classmates find this desk",
    ],
    fairAccessNotice:
      "Verified student venture. Patronage helps founders stay enrolled and hire classmates.",
  },
  {
    id: "o-biz-2",
    title: "Amina's Fresh Bites & Study Meal Packs",
    org: "Student Venture · Mitchell–Mary Stuart",
    fundingPartner: "Amina Namagembe (BSc CS, Yr 2)",
    founderLabel: "Amina Namagembe · CoCIS Yr 2",
    businessCategory: "Food & Catering",
    kind: "Student Business",
    location: "Mitchell & Mary Stuart",
    compensation: "UGX 4,500 – 12,000",
    closesInDays: 25,
    deadlineDate: "2026-12-20",
    patronsCount: 46,
    boostedCount: 31,
    hiringStudents: true,
    hiringNote: "Hires 2 student runners for evening hall deliveries.",
    productsOrServices: ["Fresh Wraps", "Passion Juice", "Study Snack Box"],
    whatsappContact: "demo",
    imageUrl: "/assets/edbridge/biz_fresh_bites.jpg",
    summary:
      "Fresh campus wraps, juices & study boxes funding hostel rent and paying 2 peer delivery runners.",
    matchReason: "Popular across CoCIS & Mary Stuart study circles.",
    communities: ["cocis", "chuss", "busia-alumni"],
    eligibilityCriteria: ["Single packs or group study orders", "Same-evening hall delivery"],
    applicationSteps: [
      "Tap Support / Order to book or sponsor a peer meal",
      "Boost to your hall circle",
    ],
    fairAccessNotice: "Community-verified student enterprise supporting self-reliance & peer jobs.",
  },
  {
    id: "o-biz-3",
    title: "BridgePrint & Thesis Binding Studio",
    org: "Student Venture · Library Perimeter",
    fundingPartner: "Isaac Okello & Team (CEDAT / CoCIS)",
    founderLabel: "Isaac Okello · CEDAT Yr 3",
    businessCategory: "Design & Print",
    kind: "Student Business",
    location: "Kikoni / Library Gate",
    compensation: "UGX 200/pg · Binding 18k",
    closesInDays: 28,
    deadlineDate: "2026-12-24",
    patronsCount: 34,
    boostedCount: 22,
    hiringStudents: true,
    hiringNote: "Seeking 1 peer graphic designer for evening shifts.",
    productsOrServices: ["Thesis Binding", "Event Posters", "Coursework Print"],
    whatsappContact: "demo",
    imageUrl: "/assets/edbridge/biz_print_studio.jpg",
    summary:
      "Student-run design, printing & thesis binding saving town queues while hiring peer designers.",
    matchReason: "Matches CEDAT & CoCIS final-year cohorts.",
    communities: ["cedat", "cocis", "cs"],
    eligibilityCriteria: [
      "Student rates on proposals, theses & club flyers",
      "Open to student graphic design collaborators",
    ],
    applicationSteps: [
      "Tap Support / Order to send print files",
      "Tap Refer / Team Up for evening shifts",
    ],
    fairAccessNotice:
      "Verified student-led enterprise keeping tuition-sustaining revenue on campus.",
  },
  {
    id: "o-2",
    title: "Nakasero Stitch & Lab-Coat Tailoring",
    org: "Student Venture · Makerere West",
    fundingPartner: "Grace Nabirye (CHUSS, Yr 3)",
    founderLabel: "Grace Nabirye · CHUSS Yr 3",
    businessCategory: "Tailoring & Crafts",
    kind: "Student Business",
    location: "Makerere West",
    compensation: "Lab Coats UGX 35,000",
    closesInDays: 22,
    deadlineDate: "2026-12-16",
    patronsCount: 19,
    boostedCount: 14,
    hiringStudents: false,
    productsOrServices: ["Lab Coats", "Grad Sashes", "Express Mending"],
    whatsappContact: "demo",
    imageUrl: "/assets/edbridge/biz_tailoring_studio.jpg",
    summary:
      "Custom science lab coats, embroidered sashes & fast garment repairs crafted by a student designer.",
    matchReason: "Recommended for CoNAS, CEDAT & club gear.",
    communities: ["chuss", "conas", "cedat"],
    eligibilityCriteria: ["Association bulk discounts available", "48-hour exam-week alterations"],
    applicationSteps: [
      "Tap Support / Order for sizing or bulk quotes",
      "Boost so Year-1 students discover her studio",
    ],
    fairAccessNotice: "Verified student business — contact the founder directly to arrange orders.",
  },
  {
    id: "o-3",
    title: "Equitable Tuition & Exam-Permit Tuition Pool",
    org: "Makerere Alumni Network",
    fundingPartner: "Mak Alumni & Welfare Circles",
    partnerId: "org-mak-alumni",
    kind: "Scholarship",
    location: "Makerere University",
    compensation: "Up to UGX 800,000 / sem",
    closesInDays: 20,
    deadlineDate: "2026-12-13",
    imageUrl: "/assets/edbridge/story_campus_circle.jpg",
    summary:
      "Partial tuition scholarships planned for continuing students (planned: subject to agreement with the institution).",
    matchReason: "Matched via CoCIS & verified alumni circles.",
    communities: ["cocis", "cedat", "chuss"],
    eligibilityCriteria: ["Valid Makerere ID & current registration", "Official fee invoice"],
    applicationSteps: [
      "Pick Private by default or Circle members",
      "Attach fee invoice for verification",
    ],
    fairAccessNotice: STANDARD_NON_GUARANTEE_NOTICE,
  },
  {
    id: "o-sch-2",
    title: "Continuing Student Fee-Relief Award",
    org: "Student Guild Welfare Desk",
    fundingPartner: "Student Guild & Alumni Pool",
    partnerId: "org-cedat-guild",
    kind: "Scholarship",
    location: "Makerere University",
    compensation: "Up to UGX 500,000 / sem",
    closesInDays: 12,
    deadlineDate: "2026-12-31",
    imageUrl: "/assets/edbridge/hero_student.jpg",
    summary:
      "Need-based partial tuition relief supporting continuing undergraduates ahead of final exams.",
    matchReason: "Open across Makerere colleges.",
    communities: ["cocis", "cedat", "chuss", "caes"],
    eligibilityCriteria: [
      "Enrolled continuing student with active portal balance",
      "Official fee statement verified privately",
    ],
    applicationSteps: [
      "Review eligibility criteria",
      "Save your checklist and prepare your portal statement",
    ],
    fairAccessNotice: STANDARD_NON_GUARANTEE_NOTICE,
  },
  {
    id: "o-sch-3",
    title: "Campus Continuity Bursary Pool",
    org: "Community Support Fund",
    fundingPartner: "Community Education Fund",
    partnerId: "org-laptop-fund",
    kind: "Scholarship",
    location: "Makerere · All Colleges",
    compensation: "Partial tuition bursary",
    closesInDays: 24,
    deadlineDate: "2027-01-12",
    imageUrl: "/assets/edbridge/story_campus_circle.jpg",
    summary:
      "Community-backed bursary window helping students stay registered through temporary family shortfalls.",
    matchReason: "Matched for students with verified tuition appeals.",
    communities: ["cocis", "conas", "caes", "busia-alumni"],
    eligibilityCriteria: [
      "Current Makerere student ID",
      "Clear tuition breakdown verified by reviewers",
    ],
    applicationSteps: [
      "Check your deadline window",
      "Complete the application checklist before closing",
    ],
    fairAccessNotice: STANDARD_NON_GUARANTEE_NOTICE,
  },
  {
    id: "o-4",
    title: "Alumni Mentorship Cohort — Semester 2",
    org: "Mak Alumni Network",
    fundingPartner: "Mak Alumni Network",
    partnerId: "org-mak-alumni",
    kind: "Mentorship",
    location: "Online · Fortnightly",
    compensation: "6 Sessions + CV Review",
    closesInDays: 8,
    deadlineDate: "2026-12-01",
    imageUrl: "/assets/edbridge/student_3.jpg",
    summary: "1-on-1 pairing with Makerere alumni in software, engineering & product roles.",
    matchReason: "3 mentors in your communities are open.",
    communities: ["mak-alumni", "cocis"],
    eligibilityCriteria: ["Active Makerere student", "6 fortnightly 45-min sessions"],
    applicationSteps: ["Pick 2 career focus areas", "Apply with Verified Profile"],
    fairAccessNotice: STANDARD_NON_GUARANTEE_NOTICE,
  },
  {
    id: "o-5",
    title: "East Africa Civic Tech Hackathon",
    org: "Regional Student Tech Network",
    fundingPartner: "Regional Student Tech Network",
    partnerId: "org-tech-network",
    kind: "Hackathon",
    location: "Kampala · 48 hours",
    compensation: "UGX 1.5M Prize + Stipend",
    closesInDays: 15,
    deadlineDate: "2026-12-08",
    imageUrl: "/assets/edbridge/hero_student.jpg",
    summary: "48-hour campus & civic innovation sprint with meal & travel support.",
    matchReason: "Matches React & Python skills.",
    communities: ["cs", "cedat"],
    eligibilityCriteria: ["Teams of 2–4 students", "Working prototype built in 48 hours"],
    applicationSteps: ["Register solo or with teammates", "Submit 1-line problem brief"],
    fairAccessNotice: STANDARD_NON_GUARANTEE_NOTICE,
  },
  {
    id: "o-6",
    title: "Financial Literacy & Tuition Planning Clinic",
    org: "Ed-Bridge × Welfare Partners",
    fundingPartner: "Ed-Bridge Capacity Desk",
    partnerId: "org-mumsa",
    kind: "Training",
    location: "Main Campus & Live",
    compensation: "Free + Bursary Toolkit",
    closesInDays: 10,
    deadlineDate: "2026-12-03",
    imageUrl: "/assets/edbridge/student_5.jpg",
    summary:
      "Hands-on clinic on semester budgeting, ethical emergency planning & bursary readiness.",
    matchReason: "Open campus capacity-building session.",
    communities: ["cocis", "chuss", "cedat", "mak-alumni"],
    eligibilityCriteria: ["Open to all Makerere students", "Zero cost · Certificate included"],
    applicationSteps: ["Reserve seat with Verified Profile", "Receive room or stream link"],
    fairAccessNotice: "Open capacity clinic; attendance does not obligate any partner financially.",
  },
  {
    id: "o-7",
    title: "Scholarship Essay & CV Readiness Workshop",
    org: "Campus Career Alliance",
    fundingPartner: "Mak Alumni Career Mentors",
    partnerId: "org-career-alliance",
    kind: "Training",
    location: "CoCIS Auditorium",
    compensation: "Free 1-on-1 Review",
    closesInDays: 14,
    deadlineDate: "2026-12-07",
    imageUrl: "/assets/edbridge/student_6.jpg",
    summary:
      "Craft compelling CVs & scholarship statements without over-exposing personal hardship.",
    matchReason: "Matches scholarship & mentorship interests.",
    communities: ["cocis", "cedat", "mak-alumni"],
    eligibilityCriteria: ["Enrolled Makerere student", "Bring draft CV or template"],
    applicationSteps: ["Reserve seat with Verified Profile", "Join 90-min clinic + mentor review"],
    fairAccessNotice: STANDARD_NON_GUARANTEE_NOTICE,
  },
];

export const organizations: Organization[] = [
  {
    id: "org-mak-alumni",
    name: "Makerere Alumni Network",
    kind: "Alumni Association",
    studentsReached: 412,
    campaigns: 6,
    mentorshipSessions: 132,
    opportunitiesCreated: 47,
    blurb: "Coordinates alumni tuition matching pools and mentorship cohorts.",
    planTier: "Ed-Bridge Enterprise",
  },
  {
    id: "org-laptop-fund",
    name: "Eastern Uganda Laptop Fund",
    kind: "Education Non-Profit",
    studentsReached: 96,
    campaigns: 3,
    mentorshipSessions: 12,
    opportunitiesCreated: 5,
    blurb:
      "Refurbishes and lends laptops to computing students from eastern Uganda with full tracking.",
    planTier: "Ed-Bridge Pro",
  },
  {
    id: "org-cedat-guild",
    name: "CEDAT Students' Guild",
    kind: "Student Organization",
    studentsReached: 188,
    campaigns: 4,
    mentorshipSessions: 34,
    opportunitiesCreated: 16,
    blurb:
      "Runs emergency sustenance grants and workshop-resource sharing for engineering students.",
    planTier: "Campus Partner",
  },
];

export const STAKEHOLDER_SAFEGUARDS = [
  {
    id: "sg-liability",
    title: "Zero Automatic Financial Liability",
    detail:
      "Partner associations are never automatically responsible for Ed-Bridge operations, development, or payouts unless separately agreed in writing.",
  },
  {
    id: "sg-branding",
    title: "Strict Name, Logo & Database Protection",
    detail:
      "Ed-Bridge never uses a partner's name, emblem, student database, or institutional identity without explicit prior written authorization.",
  },
  {
    id: "sg-no-guarantee",
    title: "No Automatic Aid Guarantee",
    detail:
      "Registering, referring, or submitting an application never promises funding; awards follow transparent, verified eligibility review.",
  },
  {
    id: "sg-joint-funds",
    title: "Governed Joint Funds & Verifiable Records",
    detail:
      "Any jointly held or distributed resources follow written procedures, dual focal sign-off, and verifiable payout records.",
  },
  {
    id: "sg-consent",
    title: "Voluntary Informed Student Consent",
    detail:
      "Students are told what information is collected, why it is needed, and who accesses it before any referral or verification occurs.",
  },
  {
    id: "sg-independence",
    title: "Independent Leadership & Programmes Respected",
    detail:
      "Collaboration complements existing student association welfare desks without interfering in internal governance or decision-making.",
  },
] as const;

export function createStandardCommitments(): PartnerCommitment[] {
  return [
    {
      area: "Transparency",
      mutualCommitment:
        "Open communication on eligibility, deadlines, procedures, and funding partners.",
      platformControl: "Structured eligibility & deadline cards on every listed opportunity.",
    },
    {
      area: "Accountability",
      mutualCommitment: "Clear reporting on jointly implemented activities, referrals, and funds.",
      platformControl: "Aggregated cohort ledger & dual focal sign-off receipts.",
    },
    {
      area: "Student welfare and dignity",
      mutualCommitment:
        "Prioritising students' educational continuity, dignity, and best interests.",
      platformControl: "Private by default (#EB-xxx) keeps classmate privacy intact.",
    },
    {
      area: "Data protection and consent",
      mutualCommitment:
        "Safeguarding academic & financial records; sharing only with lawful consent.",
      platformControl: "Consent-gated referrals & zero partner database scraping.",
    },
    {
      area: "Fair access",
      mutualCommitment: "Consistent, non-discriminatory eligibility and referral processes.",
      platformControl: "Reviewable verification checklist & mandatory non-guarantee notice.",
    },
    {
      area: "Institutional respect",
      mutualCommitment:
        "Respecting both parties' independence, identity, and leadership structures.",
      platformControl: "Partner branding authorization lock & independent governance flag.",
    },
    {
      area: "Sustainability",
      mutualCommitment: "Building practical, long-term financial literacy & student self-reliance.",
      platformControl:
        "Capacity-development clinics, student small-business support & alumni circles.",
    },
  ];
}

export function createStandardNextSteps(initialDoneCount = 1): PartnerNextStep[] {
  const labels = [
    "Hold joint review meeting to refine proposed expectations",
    "Agree on initial pilot scope, target colleges/halls & activities",
    "Designate official focal persons & communication/referral channels",
    "Approve data-protection, student-consent, safeguarding & branding protocols",
    "Prepare and execute formal Memorandum of Understanding (MoU)",
  ];
  return labels.map((label, idx) => ({
    id: `step-${idx + 1}`,
    label,
    done: idx < initialDoneCount,
  }));
}

export const PARTNER_CHARTER_HEADER = "Draft for discussion: not a signed agreement";

export const seedPartnerCharters: PartnerCharter[] = [
  {
    id: "charter-default",
    partnerId: "org-mumsa",
    headerNotice: PARTNER_CHARTER_HEADER,
    status: "proposed-framework",
    commitments: createStandardCommitments(),
  },
];

export const seedStakeholderPartners: StakeholderPartner[] = [
  {
    id: "org-mumsa",
    name: "Makerere University Muslim Students Association",
    shortName: "MUMSA (Proposed Pilot)",
    kind: "Student Welfare & Faith Association",
    blurb:
      "Proposed collaboration framework from the Office of the Chairman to connect Muslim students across halls and colleges with verified tuition aid, bursaries, mentorship, and financial literacy while upholding strict consent and privacy.",
    planTier: "Pilot Charter Framework",
    status: "proposed-framework",
    authorization: {
      nameAndLogoAuthorized: PARTNER_BRANDING_AUTHORIZED["org-mumsa"],
      databaseAccessProhibited: true,
      zeroFinancialLiability: true,
      independentGovernancePreserved: true,
      voluntaryConsentRequired: true,
    },
    focalPersons: {
      partnerFocal: "Office of the Chairman / Welfare Desk (Pending Assignment)",
      partnerRole: "Institutional Coordination & Consented Referrals",
      edBridgeFocal: "Kizito Fahad — Platform & Pilot Lead",
      lastJointMeeting: "Discussion Framework Received · Ready for Joint Review",
    },
    hallsAndColleges: [
      "Mary Stuart",
      "Lumumba",
      "Mitchell",
      "Nsibirwa",
      "Africa",
      "Livingstone",
      "CoCIS",
      "CEDAT",
      "CHUSS",
      "CHS",
    ],
    metrics: {
      studentsReached: 148,
      referralsSubmitted: 3,
      verificationsConfirmed: 2,
      bursariesMatched: 2,
      capacitySessions: 2,
      campaigns: 2,
      mentorshipSessions: 14,
    },
    commitments: createStandardCommitments(),
    nextSteps: createStandardNextSteps(1),
  },
  {
    id: "org-mak-alumni",
    name: "Makerere Alumni Network",
    shortName: "Mak Alumni",
    kind: "Alumni Association",
    blurb:
      "Coordinates alumni tuition matching pools and mentorship cohorts across Makerere colleges.",
    planTier: "Ed-Bridge Enterprise",
    status: "mou-signed",
    authorization: {
      nameAndLogoAuthorized: PARTNER_BRANDING_AUTHORIZED["org-mak-alumni"],
      databaseAccessProhibited: true,
      zeroFinancialLiability: true,
      independentGovernancePreserved: true,
      voluntaryConsentRequired: true,
    },
    focalPersons: {
      partnerFocal: "Brian O. — Alumni Chapters Coordinator",
      partnerRole: "Matching Pool & Alumni Outreach Lead",
      edBridgeFocal: "Ed-Bridge Partner Desk",
      lastJointMeeting: "2026-10-18 · MoU Active",
    },
    hallsAndColleges: ["CoCIS", "CEDAT", "COBAMS", "CHUSS"],
    metrics: {
      studentsReached: 412,
      referralsSubmitted: 18,
      verificationsConfirmed: 16,
      bursariesMatched: 14,
      capacitySessions: 6,
      campaigns: 6,
      mentorshipSessions: 132,
    },
    commitments: createStandardCommitments(),
    nextSteps: createStandardNextSteps(5),
  },
  {
    id: "org-laptop-fund",
    name: "Eastern Uganda Laptop Fund",
    shortName: "Eastern Laptop Fund",
    kind: "Education Non-Profit",
    blurb:
      "Refurbishes and lends laptops to computing and engineering students with tracked semester custody and academic check-ins.",
    planTier: "Ed-Bridge Pro",
    status: "pilot-active",
    authorization: {
      nameAndLogoAuthorized: PARTNER_BRANDING_AUTHORIZED["org-laptop-fund"],
      databaseAccessProhibited: true,
      zeroFinancialLiability: true,
      independentGovernancePreserved: true,
      voluntaryConsentRequired: true,
    },
    focalPersons: {
      partnerFocal: "Collins B. — Hardware Custody Steward",
      partnerRole: "Equipment Verification & Loan Tracking",
      edBridgeFocal: "CoCIS Lab Liaison",
      lastJointMeeting: "2026-11-01 · Pilot Active",
    },
    hallsAndColleges: ["CoCIS", "CEDAT", "Busia SS Alumni"],
    metrics: {
      studentsReached: 96,
      referralsSubmitted: 9,
      verificationsConfirmed: 8,
      bursariesMatched: 11,
      capacitySessions: 2,
      campaigns: 3,
      mentorshipSessions: 12,
    },
    commitments: createStandardCommitments(),
    nextSteps: createStandardNextSteps(4),
  },
  {
    id: "org-cedat-guild",
    name: "CEDAT Students' Guild",
    shortName: "CEDAT Guild",
    kind: "Student Organization",
    blurb:
      "Runs emergency sustenance vouchers, industrial training referrals, and workshop-resource sharing for engineering students.",
    planTier: "Campus Partner",
    status: "pilot-active",
    authorization: {
      nameAndLogoAuthorized: PARTNER_BRANDING_AUTHORIZED["org-cedat-guild"],
      databaseAccessProhibited: true,
      zeroFinancialLiability: true,
      independentGovernancePreserved: true,
      voluntaryConsentRequired: true,
    },
    focalPersons: {
      partnerFocal: "David K. — CEDAT Welfare Secretary",
      partnerRole: "Hall & Workshop Referral Focal",
      edBridgeFocal: "Ed-Bridge Campus Liaison",
      lastJointMeeting: "2026-10-29 · Pilot Active",
    },
    hallsAndColleges: ["CEDAT", "Nsibirwa", "Lumumba", "Mitchell"],
    metrics: {
      studentsReached: 188,
      referralsSubmitted: 11,
      verificationsConfirmed: 9,
      bursariesMatched: 7,
      capacitySessions: 3,
      campaigns: 4,
      mentorshipSessions: 34,
    },
    commitments: createStandardCommitments(),
    nextSteps: createStandardNextSteps(4),
  },
];

export const seedReferrals: StudentReferral[] = [
  {
    id: "ref-mum-1",
    partnerId: "org-mumsa",
    aliasLabel: "Verified CoCIS Year 2 Student · #EB-402",
    hallOrCollege: "Mary Stuart / CoCIS",
    courseAndYear: "BSc Computer Science · Year 2",
    category: "Tuition",
    shielded: true,
    consentConfirmed: true,
    nonGuaranteeAcknowledged: true,
    consentScopeNote:
      "Student explicitly consented to share enrollment confirmation & fee invoice with verified alumni reviewers only.",
    referralSummary:
      "Consistent 4.2 GPA standing; temporary family cash-flow gap ahead of Semester 2 exam permits.",
    membershipVerificationStatus: "routed-to-aid",
    referredByFocal: "Welfare Desk Focal (Pilot Preview)",
    createdAt: "2026-11-10",
    linkedRequestId: "r-shielded-tuition",
  },
  {
    id: "ref-mum-2",
    partnerId: "org-mumsa",
    aliasLabel: "Verified CHS Year 3 Student · #EB-514",
    hallOrCollege: "Mitchell Hall / CHS",
    courseAndYear: "MBChB Medicine · Year 3",
    category: "Accommodation",
    shielded: true,
    consentConfirmed: true,
    nonGuaranteeAcknowledged: true,
    consentScopeNote:
      "Voluntary referral consent signed; student requested Private by default to protect privacy from peers.",
    referralSummary:
      "Clinical rotation hostel fee gap while external support processes; planned vendor payout subject to agreement with the institution.",
    membershipVerificationStatus: "pending-partner-check",
    referredByFocal: "Hall Representative (Mitchell)",
    createdAt: "2026-11-18",
  },
  {
    id: "ref-ced-1",
    partnerId: "org-cedat-guild",
    aliasLabel: "Collins B. (CEDAT Year 2)",
    hallOrCollege: "Lumumba / CEDAT",
    courseAndYear: "Electrical Engineering · Year 2",
    category: "Career / Internship",
    shielded: false,
    consentConfirmed: true,
    nonGuaranteeAcknowledged: true,
    consentScopeNote:
      "Student consented to Circle Trusted visibility for alumni internship referrals.",
    referralSummary: "Seeking compulsory industrial training placement in Kampala power systems.",
    membershipVerificationStatus: "confirmed-with-consent",
    referredByFocal: "David K. — CEDAT Welfare Secretary",
    createdAt: "2026-11-12",
    linkedRequestId: "r-collins-intern",
  },
];

export const seedJointFundLedger: JointFundRecord[] = [
  {
    id: "jfl-1",
    partnerId: "org-mak-alumni",
    referenceCode: "EB-MAK-2026-041",
    title: "Tuition Support Pilot Record (Demo)",
    beneficiaryAlias: "Student #EB-402 (Shielded)",
    settlementChannel: "Institution (planned: subject to agreement with the institution)",
    amountVerified: 210000,
    partnerSignOff: "Brian O. (Alumni Focal)",
    edBridgeSignOff: "Ed-Bridge Verification Desk",
    date: "2026-11-10",
    verified: true,
  },
  {
    id: "jfl-2",
    partnerId: "org-mumsa",
    referenceCode: "EB-MUM-2026-009",
    title: "Hostel Clearance Pilot Record (Demo)",
    beneficiaryAlias: "Student #EB-189 (Shielded)",
    settlementChannel: "Vendor (planned: subject to agreement with the institution)",
    amountVerified: 145000,
    partnerSignOff: "Pending Joint MoU Focal",
    edBridgeSignOff: "Ed-Bridge Verification Desk",
    date: "2026-11-11",
    verified: true,
  },
];

export const recommendations: Recommendation[] = [
  {
    personId: "p-sarah",
    relevance: 94,
    reasons: ["CoCIS Alumna (2019)", "Mentors Year 2 CS students", "3 mentorship slots open"],
  },
  {
    personId: "p-brian",
    relevance: 88,
    reasons: ["Same secondary school — Busia SS", "Coordinates Busia tuition circle"],
  },
  {
    personId: "p-amina",
    relevance: 85,
    reasons: ["Same college — CoCIS", "Same course — Computer Science"],
  },
  {
    personId: "p-david",
    relevance: 81,
    reasons: ["Same secondary school — Busia SS", "Active in district association"],
  },
  {
    personId: "p-hassan",
    relevance: 76,
    reasons: ["Same course — Computer Science", "Android & Kotlin mentor"],
  },
  {
    personId: "p-joel",
    relevance: 69,
    reasons: ["Same secondary school", "First-year peer you mentor"],
  },
];

export const seedImpact: ImpactEvent[] = [
  {
    id: "i-1",
    date: "2026-11-12",
    type: "financial",
    label: "Contributed to shielded tuition goal",
    detail: "Student #EB-402 — Tuition goal contribution (demo)",
    privacy: "recognized",
  },
  {
    id: "i-2",
    date: "2026-11-08",
    type: "mentorship",
    label: "Mentored a first-year CS student",
    detail: "Data structures study session with Joel T.",
    privacy: "recognized",
  },
  {
    id: "i-3",
    date: "2026-11-03",
    type: "opportunity",
    label: "Referred a paid campus data role",
    detail: "Shared Makerere Research Group job with CoCIS circle",
    privacy: "public",
  },
  {
    id: "i-4",
    date: "2026-10-24",
    type: "resource",
    label: "Lent lab equipment",
    detail: "Loaned spare laptop charger to CEDAT share pool",
    privacy: "private",
  },
  {
    id: "i-5",
    date: "2026-10-14",
    type: "amplification",
    label: "Amplified verified request to alumni",
    detail: "Shared shielded hostel request with Busia SS Alumni",
    privacy: "public",
  },
];

export const seedNotifications: AppNotification[] = [
  {
    id: "n-1",
    title: "50% Milestone & Thank-You Note",
    body: "Student #EB-402 posted a gratitude update: over half of the fee goal is covered!",
    at: "2h ago",
    read: false,
    tone: "impact",
  },
  {
    id: "n-2",
    title: "New mentorship match in CoCIS",
    body: "Sarah M. (Software Engineer, CoCIS '19) opened one mentorship slot.",
    at: "5h ago",
    read: false,
    tone: "match",
  },
  {
    id: "n-3",
    title: "Paid campus role matched to you",
    body: "Part-time Campus Data Assistant (UGX 220,000/mo) closes in 6 days.",
    at: "Yesterday",
    read: false,
    tone: "opportunity",
  },
  {
    id: "n-4",
    title: "Your student verification passed",
    body: "Makerere University enrollment & shielded alias #EB-219 are now verified.",
    at: "2 days ago",
    read: true,
    tone: "verification",
  },
];

export const communityActivity = [
  {
    id: "ca-1",
    community: "cocis",
    label: "Laptop lending pool updated",
    detail: "CoCIS Laptop Support reached 14 of 20 students this semester",
    when: "2 days ago",
  },
  {
    id: "ca-2",
    community: "cs",
    label: "Peer mentorship cohort",
    detail: "8 career & code-review sessions logged this month by CS alumni",
    when: "4 days ago",
  },
  {
    id: "ca-3",
    community: "busia-alumni",
    label: "Private tuition circle",
    detail: "Busia SS Alumni quietly supported 2 exam-permit tuition goals",
    when: "1 week ago",
  },
  {
    id: "ca-4",
    community: "cedat",
    label: "Internship referral pipeline",
    detail: "CEDAT alumni placed 5 students in compulsory industrial training",
    when: "1 week ago",
  },
];

export const seedProofItems: ProofOfImpactRecord[] = [
  {
    id: "p1",
    studentId: "p-amina",
    studentName: "Student #EB-402 (Shielded)",
    type: "fee_receipt",
    title: "Tuition goal — Exam permit proof (demo)",
    date: "2026-11-10",
    fileLabel: "Fee_Invoice_402.pdf",
    amountVerified: 210000,
    note: "Planned: subject to agreement with the institution. Student identity kept shielded.",
    verified: true,
  },
  {
    id: "p2",
    studentId: "p-david",
    studentName: "David K.",
    type: "academic_report",
    title: "CEDAT Civil Engineering Year 2 Transcript",
    date: "2026-10-28",
    fileLabel: "David_CEDAT_Transcript.pdf",
    note: "CGPA 4.1 / 5.0 — First class honours standing.",
    verified: true,
  },
  {
    id: "p3",
    studentId: "p-fatuma",
    studentName: "Fatuma B.",
    type: "progress_update",
    title: "Agribusiness maize value chain field report",
    date: "2026-11-04",
    fileLabel: "Maize_Price_Field_Study.pdf",
    note: "Survey completed across 12 smallholder farmers in eastern Uganda.",
    verified: true,
  },
  {
    id: "p4",
    studentId: "p-esther",
    studentName: "Student #EB-189 (Shielded)",
    type: "fee_receipt",
    title: "Hostel invoice proof (demo)",
    date: "2026-11-11",
    fileLabel: "Hostel_Direct_Receipt_189.pdf",
    amountVerified: 145000,
    note: "Demo hostel support record for 1 month accommodation.",
    verified: true,
  },
];

export const ALLY_CERT_THRESHOLD = 10;

export const seedBroadcastShares: BroadcastShareRecord[] = [
  {
    id: "bs-1",
    targetId: "r-shielded-tuition",
    targetKind: "support-request",
    targetTitle: "Final Semester Exam Permit Balance (#EB-402)",
    platform: "whatsapp",
    disclosureMode: "shielded-alias",
    cardFormat: "story-9x16",
    date: "2026-11-19",
    estimatedReachLabel: "CoCIS & Busia SS WhatsApp Status",
  },
  {
    id: "bs-2",
    targetId: "biz-1",
    targetKind: "student-business",
    targetTitle: "Kikoni Laptop & Code-Lab Fix",
    platform: "instagram",
    disclosureMode: "business-spotlight",
    cardFormat: "story-9x16",
    date: "2026-11-22",
    estimatedReachLabel: "Instagram Story · Campus Founders",
  },
  {
    id: "bs-3",
    targetId: "r-hostel-shielded",
    targetKind: "support-request",
    targetTitle: "Clinical Rotation Hostel Clearance (#EB-514)",
    platform: "facebook",
    disclosureMode: "shielded-alias",
    cardFormat: "square-1x1",
    date: "2026-11-25",
    estimatedReachLabel: "Makerere Alumni Circle Group",
  },
];

export const campaign = {
  name: "CoCIS Laptop & Tuition Shield",
  goalStudents: 20,
  supportedStudents: 14,
  laptops: 11,
  tablets: 3,
  mentorshipSessions: 8,
};

export function ugx(n: number) {
  return `UGX ${n.toLocaleString("en-US")}`;
}
