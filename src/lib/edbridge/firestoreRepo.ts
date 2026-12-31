import type { User } from "firebase/auth";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  deleteDoc,
} from "firebase/firestore";
import { db, isBootstrapAdminUser } from "../../firebase";
import { opportunities as seedOpportunities, supportRequests as seedRequests } from "./data";
import { handleFirestoreError, OperationType } from "./firestoreErrors";
import type {
  AppNotification,
  AudienceScope,
  ConnectionEdge,
  ConnectionStatus,
  DisbursementMode,
  DisclosureLevel,
  FundingStatus,
  GiftChannel,
  GiftLedgerEntry,
  Opportunity,
  PayoutRecipient,
  Privacy,
  RequestCategory,
  RequestUpdate,
  SupportRequest,
  SupportType,
  VerificationState,
} from "./types";

export interface FirestoreUserProfile {
  uid: string;
  displayName: string;
  username?: string;
  aliasLabel: string;
  role: "student" | "supporter" | "mentor" | "alumni" | "organization";
  universityId?: string;
  universityName?: string;
  college?: string;
  educationLevel?: string;
  course?: string;
  courseNormalized?: string;
  studyField?: string;
  year?: string;
  headline?: string;
  bio?: string;
  circles?: string[];
  profileCompleted?: boolean;
  verifiedSupporterTick: boolean;
  totalDonatedUGX: number;
  repostCount: number;
  photoURL?: string;
  avatarDataUrl?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserProfilePatch {
  displayName?: string;
  username?: string;
  role?: FirestoreUserProfile["role"];
  universityId?: string;
  universityName?: string;
  college?: string;
  educationLevel?: string;
  course?: string;
  courseNormalized?: string;
  studyField?: string;
  year?: string;
  headline?: string;
  bio?: string;
  circles?: string[];
  profileCompleted?: boolean;
  avatarDataUrl?: string;
  defaultDisclosure?: DisclosureLevel;
}

export interface EvidenceMetaInput {
  realName?: string;
  studentNumber?: string;
  portalPrn?: string;
  evidenceNote?: string;
  fileLabel?: string;
}

export interface SeedResult {
  seeded: boolean;
  requestsCount: number;
  opportunitiesCount: number;
  alreadySeeded: boolean;
}

function safeStr(val: string | undefined, maxLen: number): string {
  return (val ?? "").trim().slice(0, maxLen);
}

function safeDocId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 120) || "item";
}

function safeUrl(raw: string | undefined): string | undefined {
  const clean = (raw ?? "").trim();
  if (!clean) return undefined;
  if (clean.startsWith("https://") || clean.startsWith("/assets/")) {
    return clean.slice(0, 512);
  }
  return undefined;
}

function safeAvatarDataUrl(raw: string | undefined): string | undefined {
  if (raw === undefined) return undefined;
  const clean = raw.trim();
  if (clean === "") return "";
  if (
    clean.length <= 89_000 &&
    /^data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+/=]+$/.test(clean)
  ) {
    return clean;
  }
  return undefined;
}

function toDateStr(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString().slice(0, 10);
  if (typeof val === "string" && val.length >= 10) return val.slice(0, 10);
  return new Date().toISOString().slice(0, 10);
}

function toTimeLabel(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString().slice(0, 16).replace("T", " ");
  if (typeof val === "string") return val;
  return "Just now";
}

export function mapDocToSupportRequest(
  id: string,
  data: Record<string, unknown>,
  updates: RequestUpdate[] = [],
  gifts: GiftLedgerEntry[] = [],
): SupportRequest {
  const goalUGX = typeof data.goalUGX === "number" ? data.goalUGX : 0;
  const raisedUGX = typeof data.raisedUGX === "number" ? data.raisedUGX : 0;
  const gate = (data.verificationGate as SupportRequest["verificationGate"]) ?? {
    enrolmentVerified: data.status === "verified",
    needDocumented: data.status === "verified",
    recipientDetailsVerified: data.status === "verified",
  };
  const status = (data.status as VerificationState) ?? "pending";
  return {
    id,
    personId: typeof data.personId === "string" ? data.personId : String(data.ownerId ?? "student"),
    title: String(data.title ?? "Student Support Appeal"),
    category: (data.category as RequestCategory) ?? "Tuition",
    need: String(data.need ?? ""),
    why: String(data.why ?? ""),
    amountNeeded: goalUGX,
    amountRaised: raisedUGX,
    goalUGX,
    raisedUGX,
    payoutRecipient: (data.payoutRecipient as PayoutRecipient) ?? "institution",
    fundingStatus: (data.fundingStatus as FundingStatus) ?? "open",
    ledger: gifts,
    deadlineDays: typeof data.deadlineDays === "number" ? data.deadlineDays : 14,
    supporters: typeof data.supporters === "number" ? data.supporters : 0,
    boostCount: typeof data.boostCount === "number" ? data.boostCount : undefined,
    repostCount: typeof data.repostCount === "number" ? data.repostCount : undefined,
    supportTypes: Array.isArray(data.supportTypes)
      ? (data.supportTypes as SupportType[])
      : ["financial"],
    status,
    checks: {
      identity: Boolean(gate.recipientDetailsVerified || status === "verified"),
      studentStatus: Boolean(gate.enrolmentVerified || status === "verified"),
      documents: Boolean(gate.needDocumented || status === "verified"),
      humanReview: status === "verified",
    },
    verificationGate: gate,
    prnProvided: Boolean(data.prnProvided),
    createdAt: toDateStr(data.createdAt),
    disclosureLevel: (data.disclosureLevel as DisclosureLevel) ?? "shielded-alias",
    audienceScope: (data.audienceScope as AudienceScope) ?? "full-network",
    disbursementMode: (data.disbursementMode as DisbursementMode) ?? "direct-bursar",
    aliasLabel: String(data.aliasLabel ?? "Verified Makerere Student"),
    yearOfStudy: typeof data.yearOfStudy === "string" ? data.yearOfStudy : undefined,
    displayPhotoUrl: safeUrl(
      typeof data.displayPhotoUrl === "string" ? data.displayPhotoUrl : undefined,
    ),
    updates,
    consentRecord: data.consentRecord as SupportRequest["consentRecord"],
  };
}

export async function checkIsAdmin(user: User | null): Promise<boolean> {
  if (!user) return false;
  if (isBootstrapAdminUser(user)) return true;
  try {
    const snap = await getDoc(doc(db, "admins", user.uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function ensureUserProfile(user: User): Promise<FirestoreUserProfile | null> {
  if (!user.emailVerified) return null;
  const userRef = doc(db, "users", user.uid);
  const privateRef = doc(db, "users", user.uid, "private", "info");
  try {
    const snap = await getDoc(userRef);
    const displayName = safeStr(user.displayName || user.email?.split("@")[0] || "Student", 80);
    const shortTag = user.uid.slice(0, 4).toUpperCase();
    if (!snap.exists()) {
      const photoURL = safeUrl(user.photoURL ?? undefined);
      const profile: Record<string, unknown> = {
        uid: user.uid,
        displayName,
        username: "",
        aliasLabel: `Verified Member · #EB-${shortTag}`,
        role: "student",
        universityId: "",
        universityName: "",
        college: "",
        educationLevel: "",
        course: "",
        courseNormalized: "",
        studyField: "",
        year: "",
        headline: "Complete your campus profile",
        bio: "",
        circles: [],
        profileCompleted: false,
        verifiedSupporterTick: false,
        totalDonatedUGX: 0,
        repostCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (photoURL) profile.photoURL = photoURL;
      await setDoc(userRef, profile);

      await setDoc(privateRef, {
        uid: user.uid,
        email: safeStr(user.email ?? "", 180),
        defaultDisclosure: "shielded-alias",
        consentAcceptedAt: new Date().toISOString().slice(0, 10),
        nonGuaranteeAcknowledged: true,
        updatedAt: serverTimestamp(),
      });

      return {
        uid: user.uid,
        displayName,
        username: "",
        aliasLabel: `Verified Member · #EB-${shortTag}`,
        role: "student",
        universityId: "",
        universityName: "",
        college: "",
        educationLevel: "",
        course: "",
        courseNormalized: "",
        studyField: "",
        year: "",
        headline: "Complete your campus profile",
        bio: "",
        circles: [],
        profileCompleted: false,
        verifiedSupporterTick: false,
        totalDonatedUGX: 0,
        repostCount: 0,
        photoURL,
      };
    }

    const existing = snap.data() as FirestoreUserProfile;
    const privSnap = await getDoc(privateRef);
    if (!privSnap.exists() && user.email) {
      await setDoc(privateRef, {
        uid: user.uid,
        email: safeStr(user.email, 180),
        defaultDisclosure: "shielded-alias",
        consentAcceptedAt: new Date().toISOString().slice(0, 10),
        nonGuaranteeAcknowledged: true,
        updatedAt: serverTimestamp(),
      });
    }
    return existing;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
    return null;
  }
}

export async function updateUserProfileInDb(user: User, patch: UserProfilePatch): Promise<boolean> {
  if (!user.emailVerified) return false;
  const userRef = doc(db, "users", user.uid);
  const privateRef = doc(db, "users", user.uid, "private", "info");
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (patch.displayName !== undefined) {
    const cleanName = safeStr(patch.displayName, 80);
    if (cleanName) payload.displayName = cleanName;
  }
  if (patch.username !== undefined) {
    payload.username = patch.username
      .toLowerCase()
      .replace(/^@+/, "")
      .replace(/[^a-z0-9._]/g, "")
      .slice(0, 32);
  }
  if (patch.role !== undefined) payload.role = patch.role;
  if (patch.universityId !== undefined) payload.universityId = safeStr(patch.universityId, 64);
  if (patch.universityName !== undefined)
    payload.universityName = safeStr(patch.universityName, 120);
  if (patch.college !== undefined) payload.college = safeStr(patch.college, 120);
  if (patch.educationLevel !== undefined)
    payload.educationLevel = safeStr(patch.educationLevel, 48);
  if (patch.course !== undefined) payload.course = safeStr(patch.course, 120);
  if (patch.courseNormalized !== undefined) {
    payload.courseNormalized = safeStr(patch.courseNormalized, 80);
  }
  if (patch.studyField !== undefined) payload.studyField = safeStr(patch.studyField, 64);
  if (patch.year !== undefined) payload.year = safeStr(patch.year, 40);
  if (patch.headline !== undefined) payload.headline = safeStr(patch.headline, 160);
  if (patch.bio !== undefined) payload.bio = safeStr(patch.bio, 240);
  if (patch.circles !== undefined) payload.circles = patch.circles.slice(0, 20);
  if (patch.profileCompleted !== undefined) payload.profileCompleted = patch.profileCompleted;

  const cleanAvatar = safeAvatarDataUrl(patch.avatarDataUrl);
  if (cleanAvatar !== undefined) {
    payload.avatarDataUrl = cleanAvatar;
  }

  try {
    await updateDoc(userRef, payload);
    if (patch.defaultDisclosure) {
      await setDoc(
        privateRef,
        {
          uid: user.uid,
          email: safeStr(user.email ?? "", 180),
          defaultDisclosure: patch.defaultDisclosure,
          consentAcceptedAt: new Date().toISOString().slice(0, 10),
          nonGuaranteeAcknowledged: true,
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      );
    }
    return true;
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
    return false;
  }
}

export async function fetchSeedStatus(): Promise<boolean> {
  try {
    const snap = await getDoc(doc(db, "meta", "seedStatus"));
    return snap.exists() && Boolean(snap.data()?.seeded);
  } catch {
    return false;
  }
}

export async function seedStarterCampusData(adminUser: User): Promise<SeedResult> {
  if (!adminUser.emailVerified) {
    throw new Error("Admin email must be verified before seeding data.");
  }
  const sentinelRef = doc(db, "meta", "seedStatus");
  const sentinelSnap = await getDoc(sentinelRef);
  if (sentinelSnap.exists() && sentinelSnap.data()?.seeded) {
    return { seeded: false, requestsCount: 0, opportunitiesCount: 0, alreadySeeded: true };
  }

  try {
    const batch = writeBatch(db);
    const selectedRequests = seedRequests.slice(0, 6);
    for (const r of selectedRequests) {
      const reqId = safeDocId(r.id);
      const reqRef = doc(db, "supportRequests", reqId);
      const safePhoto =
        r.disclosureLevel !== "shielded-alias" ? safeUrl(r.displayPhotoUrl) : undefined;
      const payload: Record<string, unknown> = {
        ownerId: adminUser.uid,
        personId: safeStr(r.personId, 128),
        aliasLabel: safeStr(r.aliasLabel, 120),
        title: safeStr(r.title, 140),
        category: r.category,
        need: safeStr(r.need, 800),
        why: safeStr(r.why, 1200),
        yearOfStudy: safeStr(r.yearOfStudy ?? "Year 2", 32),
        disclosureLevel: r.disclosureLevel,
        audienceScope: r.audienceScope,
        disbursementMode: r.disbursementMode,
        payoutRecipient: r.payoutRecipient,
        status: r.status,
        fundingStatus: r.fundingStatus,
        goalUGX: Math.round(r.goalUGX ?? r.amountNeeded ?? 0),
        raisedUGX: Math.round(r.raisedUGX ?? r.amountRaised ?? 0),
        supporters: Math.round(r.supporters ?? 0),
        deadlineDays: Math.max(1, Math.min(365, Math.round(r.deadlineDays ?? 14))),
        boostCount: 12,
        repostCount: 4,
        prnProvided: Boolean(r.prnProvided),
        supportTypes: (r.supportTypes ?? ["financial"]).slice(0, 6),
        verificationGate: r.verificationGate ?? {
          enrolmentVerified: r.status === "verified",
          needDocumented: r.status === "verified",
          recipientDetailsVerified: r.status === "verified",
        },
        consentRecord: r.consentRecord ?? {
          informedOfPurpose: true,
          nonGuaranteeAcknowledged: true,
          consentedAt: r.createdAt,
        },
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (safePhoto) payload.displayPhotoUrl = safePhoto;
      batch.set(reqRef, payload);

      const firstUpdate = r.updates?.[0];
      if (firstUpdate) {
        batch.set(doc(db, "supportRequests", reqId, "updates", safeDocId(firstUpdate.id)), {
          authorId: adminUser.uid,
          authorLabel: safeStr(firstUpdate.authorLabel, 100),
          authorVerifiedTick: Boolean(firstUpdate.authorVerifiedTick),
          milestoneTag: safeStr(firstUpdate.milestoneTag, 48),
          message: safeStr(firstUpdate.message, 600),
          isGratitude: Boolean(firstUpdate.isGratitude),
          isComment: Boolean(firstUpdate.isComment),
          dateLabel: safeStr(firstUpdate.date, 40),
          createdAt: serverTimestamp(),
        });
      }
    }

    const selectedOpps = seedOpportunities.slice(0, 6);
    for (const o of selectedOpps) {
      const oppId = safeDocId(o.id);
      const safeImg = safeUrl(o.imageUrl);
      const oppPayload: Record<string, unknown> = {
        ownerId: adminUser.uid,
        title: safeStr(o.title, 140),
        org: safeStr(o.org, 120),
        kind: o.kind,
        location: safeStr(o.location, 120),
        compensation: safeStr(o.compensation, 120),
        closesInDays: Math.max(0, Math.min(365, Math.round(o.closesInDays ?? 30))),
        deadlineDate: safeStr(o.deadlineDate, 24),
        summary: safeStr(o.summary, 1000),
        matchReason: safeStr(o.matchReason, 300),
        communities: (o.communities ?? []).slice(0, 12),
        fundingPartner: safeStr(o.fundingPartner, 120),
        businessCategory: safeStr(o.businessCategory, 64),
        founderLabel: safeStr(o.founderLabel, 100),
        patronsCount: Math.max(0, Math.round(o.patronsCount ?? 0)),
        boostedCount: Math.max(0, Math.round(o.boostedCount ?? 0)),
        hiringStudents: Boolean(o.hiringStudents),
        hiringNote: safeStr(o.hiringNote, 240),
        productsOrServices: (o.productsOrServices ?? []).slice(0, 12),
        eligibilityCriteria: (o.eligibilityCriteria ?? []).slice(0, 10),
        applicationSteps: (o.applicationSteps ?? []).slice(0, 10),
        fairAccessNotice: safeStr(o.fairAccessNotice, 400),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (safeImg) oppPayload.imageUrl = safeImg;
      batch.set(doc(db, "opportunities", oppId), oppPayload);
    }

    batch.set(sentinelRef, {
      seeded: true,
      seededBy: adminUser.uid,
      seededAt: serverTimestamp(),
    });

    await batch.commit();
    return {
      seeded: true,
      requestsCount: selectedRequests.length,
      opportunitiesCount: selectedOpps.length,
      alreadySeeded: false,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, "meta/seedStatus");
    throw err;
  }
}

export async function fetchSupportRequestsForUser(
  user: User | null,
  isAdmin: boolean,
): Promise<SupportRequest[]> {
  const byId = new Map<string, SupportRequest>();

  try {
    if (isAdmin) {
      const q = query(collection(db, "supportRequests"), orderBy("updatedAt", "desc"), limit(40));
      const snap = await getDocs(q);
      snap.forEach((d) => {
        byId.set(d.id, mapDocToSupportRequest(d.id, d.data() as Record<string, unknown>));
      });
    } else {
      const verifiedQ = query(
        collection(db, "supportRequests"),
        where("status", "==", "verified"),
        limit(30),
      );
      const verifiedSnap = await getDocs(verifiedQ);
      verifiedSnap.forEach((d) => {
        byId.set(d.id, mapDocToSupportRequest(d.id, d.data() as Record<string, unknown>));
      });

      if (user) {
        const ownQ = query(
          collection(db, "supportRequests"),
          where("ownerId", "==", user.uid),
          limit(20),
        );
        const ownSnap = await getDocs(ownQ);
        ownSnap.forEach((d) => {
          byId.set(d.id, mapDocToSupportRequest(d.id, d.data() as Record<string, unknown>));
        });
      }
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, "supportRequests");
    return [];
  }

  return Array.from(byId.values());
}

export async function fetchRequestActivity(requestId: string): Promise<{
  updates: RequestUpdate[];
  gifts: GiftLedgerEntry[];
}> {
  const updates: RequestUpdate[] = [];
  const gifts: GiftLedgerEntry[] = [];
  try {
    const upSnap = await getDocs(
      query(collection(db, "supportRequests", requestId, "updates"), limit(25)),
    );
    upSnap.forEach((d) => {
      const data = d.data() as Record<string, unknown>;
      updates.push({
        id: d.id,
        authorLabel: String(data.authorLabel ?? "Member"),
        date: typeof data.dateLabel === "string" ? data.dateLabel : toTimeLabel(data.createdAt),
        milestoneTag: String(data.milestoneTag ?? "Update"),
        message: String(data.message ?? ""),
        isGratitude: Boolean(data.isGratitude),
        isComment: Boolean(data.isComment),
        authorVerifiedTick: Boolean(data.authorVerifiedTick),
      });
    });

    const giftSnap = await getDocs(
      query(collection(db, "supportRequests", requestId, "gifts"), limit(25)),
    );
    giftSnap.forEach((d) => {
      const data = d.data() as Record<string, unknown>;
      gifts.push({
        id: d.id,
        kind: "gift",
        channel: (data.channel as GiftChannel) ?? "MTN MoMo",
        reference: String(data.reference ?? d.id),
        amount: typeof data.amount === "number" ? data.amount : 0,
        time: typeof data.timeLabel === "string" ? data.timeLabel : toTimeLabel(data.createdAt),
        maskedPhone: typeof data.maskedPhone === "string" ? data.maskedPhone : undefined,
        otpReceipt: typeof data.otpReceipt === "string" ? data.otpReceipt : undefined,
        platformTipUGX: typeof data.platformTipUGX === "number" ? data.platformTipUGX : undefined,
        prn: typeof data.prn === "string" ? data.prn : undefined,
        donorName: typeof data.donorName === "string" ? data.donorName : undefined,
        donorVerifiedTick: Boolean(data.donorVerifiedTick),
        encouragementNote:
          typeof data.encouragementNote === "string" ? data.encouragementNote : undefined,
      });
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `supportRequests/${requestId}/activity`);
  }
  return { updates, gifts };
}

export async function fetchOpportunities(): Promise<Opportunity[]> {
  try {
    const snap = await getDocs(query(collection(db, "opportunities"), limit(40)));
    const items: Opportunity[] = [];
    snap.forEach((d) => {
      const data = d.data() as Record<string, unknown>;
      items.push({
        id: d.id,
        title: String(data.title ?? ""),
        org: String(data.org ?? ""),
        kind: (data.kind as Opportunity["kind"]) ?? "Scholarship",
        location: String(data.location ?? "Makerere Campus"),
        compensation: String(data.compensation ?? ""),
        closesInDays: typeof data.closesInDays === "number" ? data.closesInDays : 30,
        deadlineDate: typeof data.deadlineDate === "string" ? data.deadlineDate : undefined,
        summary: String(data.summary ?? ""),
        matchReason: String(data.matchReason ?? ""),
        communities: Array.isArray(data.communities) ? (data.communities as string[]) : [],
        fundingPartner: typeof data.fundingPartner === "string" ? data.fundingPartner : undefined,
        businessCategory:
          typeof data.businessCategory === "string" ? data.businessCategory : undefined,
        founderLabel: typeof data.founderLabel === "string" ? data.founderLabel : undefined,
        patronsCount: typeof data.patronsCount === "number" ? data.patronsCount : 0,
        boostedCount: typeof data.boostedCount === "number" ? data.boostedCount : 0,
        hiringStudents: Boolean(data.hiringStudents),
        hiringNote: typeof data.hiringNote === "string" ? data.hiringNote : undefined,
        productsOrServices: Array.isArray(data.productsOrServices)
          ? (data.productsOrServices as string[])
          : undefined,
        imageUrl: safeUrl(typeof data.imageUrl === "string" ? data.imageUrl : undefined),
        eligibilityCriteria: Array.isArray(data.eligibilityCriteria)
          ? (data.eligibilityCriteria as string[])
          : undefined,
        applicationSteps: Array.isArray(data.applicationSteps)
          ? (data.applicationSteps as string[])
          : undefined,
        fairAccessNotice:
          typeof data.fairAccessNotice === "string" ? data.fairAccessNotice : undefined,
      });
    });
    return items;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, "opportunities");
    return [];
  }
}

export async function createSupportRequestInDb(
  user: User,
  req: SupportRequest,
  evidence?: EvidenceMetaInput,
): Promise<void> {
  const reqId = safeDocId(req.id);
  const reqRef = doc(db, "supportRequests", reqId);
  const safePhoto =
    req.disclosureLevel !== "shielded-alias" ? safeUrl(req.displayPhotoUrl) : undefined;
  const payload: Record<string, unknown> = {
    ownerId: user.uid,
    personId: user.uid,
    aliasLabel: safeStr(req.aliasLabel, 120),
    title: safeStr(req.title, 140),
    category: req.category,
    need: safeStr(req.need, 800),
    why: safeStr(req.why, 1200),
    yearOfStudy: safeStr(req.yearOfStudy ?? "Year 2", 32),
    disclosureLevel: req.disclosureLevel,
    audienceScope: req.audienceScope,
    disbursementMode: req.disbursementMode,
    payoutRecipient: req.payoutRecipient,
    status: "pending",
    fundingStatus: "open",
    goalUGX: Math.max(0, Math.min(50000000, Math.round(req.goalUGX ?? 0))),
    raisedUGX: 0,
    supporters: 0,
    deadlineDays: Math.max(1, Math.min(365, Math.round(req.deadlineDays ?? 14))),
    boostCount: 0,
    repostCount: 0,
    prnProvided: Boolean(req.prnProvided),
    supportTypes: (req.supportTypes ?? ["financial"]).slice(0, 6),
    verificationGate: {
      enrolmentVerified: false,
      needDocumented: false,
      recipientDetailsVerified: false,
    },
    consentRecord: req.consentRecord ?? {
      informedOfPurpose: true,
      nonGuaranteeAcknowledged: true,
      consentedAt: new Date().toISOString().slice(0, 10),
    },
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (safePhoto) payload.displayPhotoUrl = safePhoto;

  try {
    await setDoc(reqRef, payload);
    // Write strict owner/admin-only evidence metadata (never raw images/base64)
    await setDoc(doc(db, "supportRequests", reqId, "evidence", "meta"), {
      ownerId: user.uid,
      realName: safeStr(evidence?.realName ?? user.displayName ?? "", 120),
      studentNumber: safeStr(evidence?.studentNumber, 40),
      portalPrn: safeStr(evidence?.portalPrn, 40),
      evidenceNote: safeStr(evidence?.evidenceNote ?? "Pending human review", 500),
      fileLabel: safeStr(evidence?.fileLabel ?? "Metadata only (no raw image stored)", 120),
      verificationCode: `EB-${Math.floor(1000 + Math.random() * 8999)}`,
      submittedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `supportRequests/${reqId}`);
    throw err;
  }
}

export async function updateSupportRequestVerificationInDb(
  requestId: string,
  status: VerificationState,
  verificationGate: NonNullable<SupportRequest["verificationGate"]>,
): Promise<void> {
  const reqId = safeDocId(requestId);
  try {
    await updateDoc(doc(db, "supportRequests", reqId), {
      status,
      verificationGate,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `supportRequests/${reqId}`);
    throw err;
  }
}

export async function recordDemoGiftInDb(params: {
  user: User;
  requestId: string;
  gift: GiftLedgerEntry;
  visibility: Privacy;
  nextTotalDonatedUGX: number;
  nextVerifiedTick: boolean;
  nextFundingStatus: FundingStatus;
}): Promise<void> {
  const reqId = safeDocId(params.requestId);
  const giftId = safeDocId(params.gift.id);
  try {
    const batch = writeBatch(db);
    const giftPayload: Record<string, unknown> = {
      simulated: true,
      donorId: params.user.uid,
      donorName: safeStr(params.gift.donorName ?? params.user.displayName ?? "Supporter", 100),
      donorVerifiedTick: params.nextVerifiedTick,
      channel: params.gift.channel,
      amount: Math.max(500, Math.min(50000000, Math.round(params.gift.amount))),
      platformTipUGX: Math.max(0, Math.min(500000, Math.round(params.gift.platformTipUGX ?? 0))),
      reference: safeStr(params.gift.reference, 64),
      visibility: params.visibility,
      timeLabel: safeStr(params.gift.time, 40),
      createdAt: serverTimestamp(),
    };
    if (params.gift.prn) giftPayload.prn = safeStr(params.gift.prn, 32);
    if (params.gift.maskedPhone) giftPayload.maskedPhone = safeStr(params.gift.maskedPhone, 32);
    if (params.gift.otpReceipt) giftPayload.otpReceipt = safeStr(params.gift.otpReceipt, 16);
    if (params.gift.encouragementNote) {
      giftPayload.encouragementNote = safeStr(params.gift.encouragementNote, 400);
    }

    batch.set(doc(db, "supportRequests", reqId, "gifts", giftId), giftPayload);
    batch.update(doc(db, "supportRequests", reqId), {
      raisedUGX: increment(Math.round(params.gift.amount)),
      supporters: increment(1),
      fundingStatus: params.nextFundingStatus,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, "users", params.user.uid), {
      totalDonatedUGX: Math.round(params.nextTotalDonatedUGX),
      verifiedSupporterTick: params.nextVerifiedTick,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `supportRequests/${reqId}/gifts/${giftId}`);
    throw err;
  }
}

export async function addRequestUpdateInDb(
  user: User,
  requestId: string,
  entry: RequestUpdate,
): Promise<void> {
  const reqId = safeDocId(requestId);
  const updateId = safeDocId(entry.id);
  try {
    await setDoc(doc(db, "supportRequests", reqId, "updates", updateId), {
      authorId: user.uid,
      authorLabel: safeStr(entry.authorLabel, 100),
      authorVerifiedTick: Boolean(entry.authorVerifiedTick),
      milestoneTag: safeStr(entry.milestoneTag, 48),
      message: safeStr(entry.message, 600),
      isGratitude: Boolean(entry.isGratitude),
      isComment: Boolean(entry.isComment),
      dateLabel: safeStr(entry.date, 40),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `supportRequests/${reqId}/updates/${updateId}`);
  }
}

export async function toggleReactionInDb(
  user: User,
  requestId: string,
  field: "boosted" | "reposted",
  nextValue: boolean,
  otherValue: boolean,
): Promise<void> {
  const reqId = safeDocId(requestId);
  try {
    await setDoc(doc(db, "supportRequests", reqId, "reactions", user.uid), {
      userId: user.uid,
      boosted: field === "boosted" ? nextValue : otherValue,
      reposted: field === "reposted" ? nextValue : otherValue,
      updatedAt: serverTimestamp(),
    });
    await updateDoc(doc(db, "supportRequests", reqId), {
      [field === "boosted" ? "boostCount" : "repostCount"]: increment(nextValue ? 1 : -1),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(
      err,
      OperationType.WRITE,
      `supportRequests/${reqId}/reactions/${user.uid}`,
    );
  }
}

export async function createOpportunityInDb(user: User, opp: Opportunity): Promise<void> {
  const oppId = safeDocId(opp.id);
  const safeImg = safeUrl(opp.imageUrl);
  const payload: Record<string, unknown> = {
    ownerId: user.uid,
    title: safeStr(opp.title, 140),
    org: safeStr(opp.org, 120),
    kind: opp.kind,
    location: safeStr(opp.location, 120),
    compensation: safeStr(opp.compensation, 120),
    closesInDays: Math.max(0, Math.min(365, Math.round(opp.closesInDays ?? 30))),
    deadlineDate: safeStr(opp.deadlineDate, 24),
    summary: safeStr(opp.summary, 1000),
    matchReason: safeStr(opp.matchReason, 300),
    communities: (opp.communities ?? []).slice(0, 12),
    fundingPartner: safeStr(opp.fundingPartner, 120),
    businessCategory: safeStr(opp.businessCategory, 64),
    founderLabel: safeStr(opp.founderLabel, 100),
    patronsCount: Math.max(0, Math.round(opp.patronsCount ?? 0)),
    boostedCount: Math.max(0, Math.round(opp.boostedCount ?? 0)),
    hiringStudents: Boolean(opp.hiringStudents),
    hiringNote: safeStr(opp.hiringNote, 240),
    productsOrServices: (opp.productsOrServices ?? []).slice(0, 12),
    eligibilityCriteria: (opp.eligibilityCriteria ?? []).slice(0, 10),
    applicationSteps: (opp.applicationSteps ?? []).slice(0, 10),
    fairAccessNotice: safeStr(opp.fairAccessNotice, 400),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (safeImg) payload.imageUrl = safeImg;
  try {
    await setDoc(doc(db, "opportunities", oppId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `opportunities/${oppId}`);
  }
}

export async function bumpOpportunityCounterInDb(
  oppId: string,
  field: "patronsCount" | "boostedCount",
): Promise<void> {
  const safeId = safeDocId(oppId);
  try {
    await updateDoc(doc(db, "opportunities", safeId), {
      [field]: increment(1),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `opportunities/${safeId}`);
  }
}

export async function fetchUserState(user: User): Promise<{
  joinedCommunities?: string[];
  savedOpportunities?: string[];
  appliedOpportunities?: string[];
  mentorships?: string[];
} | null> {
  try {
    const snap = await getDoc(doc(db, "userState", user.uid));
    if (!snap.exists()) return null;
    return snap.data() as {
      joinedCommunities?: string[];
      savedOpportunities?: string[];
      appliedOpportunities?: string[];
      mentorships?: string[];
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `userState/${user.uid}`);
    return null;
  }
}

export async function saveUserState(
  user: User,
  partial: {
    joinedCommunities: string[];
    savedOpportunities: string[];
    appliedOpportunities: string[];
    mentorships: string[];
  },
): Promise<void> {
  try {
    await setDoc(
      doc(db, "userState", user.uid),
      {
        userId: user.uid,
        joinedCommunities: partial.joinedCommunities.slice(0, 30),
        savedOpportunities: partial.savedOpportunities.slice(0, 100),
        appliedOpportunities: partial.appliedOpportunities.slice(0, 100),
        mentorships: partial.mentorships.slice(0, 50),
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `userState/${user.uid}`);
  }
}

export async function fetchDirectoryUsers(limitCount = 30): Promise<FirestoreUserProfile[]> {
  try {
    const q = query(collection(db, "users"), limit(Math.min(Math.max(limitCount, 1), 50)));
    const snap = await getDocs(q);
    const items: FirestoreUserProfile[] = [];
    snap.forEach((d) => {
      const data = d.data() as Record<string, unknown>;
      items.push({
        uid: String(data.uid ?? d.id),
        displayName: String(data.displayName ?? "Member"),
        username: typeof data.username === "string" ? data.username : undefined,
        aliasLabel: String(data.aliasLabel ?? "Ed-Bridge Member"),
        role: (data.role as FirestoreUserProfile["role"]) ?? "student",
        universityId: typeof data.universityId === "string" ? data.universityId : undefined,
        universityName: typeof data.universityName === "string" ? data.universityName : undefined,
        college: typeof data.college === "string" ? data.college : undefined,
        educationLevel: typeof data.educationLevel === "string" ? data.educationLevel : undefined,
        course: typeof data.course === "string" ? data.course : undefined,
        courseNormalized:
          typeof data.courseNormalized === "string" ? data.courseNormalized : undefined,
        studyField: typeof data.studyField === "string" ? data.studyField : undefined,
        year: typeof data.year === "string" ? data.year : undefined,
        headline: typeof data.headline === "string" ? data.headline : undefined,
        bio: typeof data.bio === "string" ? data.bio : undefined,
        circles: Array.isArray(data.circles) ? (data.circles as string[]) : undefined,
        profileCompleted: Boolean(data.profileCompleted),
        verifiedSupporterTick: Boolean(data.verifiedSupporterTick),
        totalDonatedUGX: typeof data.totalDonatedUGX === "number" ? data.totalDonatedUGX : 0,
        repostCount: typeof data.repostCount === "number" ? data.repostCount : 0,
        photoURL: typeof data.photoURL === "string" ? data.photoURL : undefined,
        avatarDataUrl: typeof data.avatarDataUrl === "string" ? data.avatarDataUrl : undefined,
      });
    });
    return items;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, "users");
    return [];
  }
}

export async function fetchConnectionEdges(user: User): Promise<ConnectionEdge[]> {
  try {
    const outgoingQ = query(
      collection(db, "connections"),
      where("ownerId", "==", user.uid),
      limit(50),
    );
    const incomingQ = query(
      collection(db, "connections"),
      where("targetId", "==", user.uid),
      limit(50),
    );
    const [outSnap, inSnap] = await Promise.all([getDocs(outgoingQ), getDocs(incomingQ)]);
    const byId = new Map<string, ConnectionEdge>();
    const pushDoc = (id: string, data: Record<string, unknown>) => {
      const rawStatus = data.status;
      const status: ConnectionStatus =
        rawStatus === "pending" || rawStatus === "accepted" || rawStatus === "declined"
          ? rawStatus
          : "accepted";
      byId.set(id, {
        id,
        ownerId: String(data.ownerId ?? ""),
        targetId: String(data.targetId ?? ""),
        status,
        createdAt: toDateStr(data.createdAt),
        updatedAt: data.updatedAt ? toDateStr(data.updatedAt) : undefined,
      });
    };
    outSnap.forEach((d) => pushDoc(d.id, d.data() as Record<string, unknown>));
    inSnap.forEach((d) => pushDoc(d.id, d.data() as Record<string, unknown>));
    return Array.from(byId.values());
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, "connections");
    return [];
  }
}

export async function sendConnectionInviteInDb(user: User, targetId: string): Promise<void> {
  const edgeId = safeDocId(`${user.uid}__${targetId}`);
  try {
    await setDoc(doc(db, "connections", edgeId), {
      ownerId: user.uid,
      targetId: safeStr(targetId, 128),
      status: "pending",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `connections/${edgeId}`);
  }
}

export async function respondConnectionInviteInDb(
  user: User,
  ownerId: string,
  status: "accepted" | "declined",
): Promise<void> {
  const edgeId = safeDocId(`${ownerId}__${user.uid}`);
  try {
    await updateDoc(doc(db, "connections", edgeId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `connections/${edgeId}`);
  }
}

export async function deleteConnectionEdgeInDb(user: User, otherId: string): Promise<void> {
  const outId = safeDocId(`${user.uid}__${otherId}`);
  const inId = safeDocId(`${otherId}__${user.uid}`);
  try {
    await Promise.allSettled([
      deleteDoc(doc(db, "connections", outId)),
      deleteDoc(doc(db, "connections", inId)),
    ]);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `connections/${outId}`);
  }
}

export async function toggleConnectionInDb(
  user: User,
  targetId: string,
  connected: boolean,
): Promise<void> {
  if (connected) {
    await sendConnectionInviteInDb(user, targetId);
  } else {
    await deleteConnectionEdgeInDb(user, targetId);
  }
}

export async function fetchUserNotifications(user: User): Promise<AppNotification[]> {
  try {
    const q = query(
      collection(db, "notifications"),
      where("recipientId", "==", user.uid),
      limit(30),
    );
    const snap = await getDocs(q);
    const items: AppNotification[] = [];
    snap.forEach((d) => {
      const data = d.data() as Record<string, unknown>;
      items.push({
        id: d.id,
        title: String(data.title ?? ""),
        body: String(data.body ?? ""),
        at: typeof data.atLabel === "string" ? data.atLabel : toTimeLabel(data.createdAt),
        read: Boolean(data.read),
        tone: (data.tone as AppNotification["tone"]) ?? "impact",
      });
    });
    return items;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, "notifications");
    return [];
  }
}

export async function fetchEvidenceMetaForAdmin(
  requestId: string,
): Promise<Record<string, unknown> | null> {
  try {
    const snap = await getDoc(doc(db, "supportRequests", safeDocId(requestId), "evidence", "meta"));
    return snap.exists() ? (snap.data() as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export async function submitAbuseReportInDb(params: {
  user: User;
  targetId: string;
  targetKind: "request" | "opportunity" | "comment" | "user";
  reason: string;
}): Promise<void> {
  const reportId = safeDocId(`rep_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
  try {
    await setDoc(doc(db, "abuseReports", reportId), {
      reporterId: params.user.uid,
      targetId: safeStr(params.targetId, 128),
      targetKind: params.targetKind,
      reason: safeStr(params.reason, 600),
      status: "open",
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `abuseReports/${reportId}`);
    throw err;
  }
}
