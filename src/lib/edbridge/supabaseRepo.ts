import { isBootstrapAdminUser, supabase, type AppAuthUser } from "../../supabase";
import { opportunities as seedOpportunities, supportRequests as seedRequests } from "./data";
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

export interface AppUserProfile {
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
  role?: AppUserProfile["role"];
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

function logDbError(action: string, path: string, error: unknown): void {
  const msg =
    error instanceof Error
      ? error.message
      : typeof error === "object" && error !== null && "message" in error
        ? String((error as { message?: unknown }).message)
        : String(error);
  console.error(`Supabase ${action} error at ${path}:`, msg);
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
  if (typeof val === "string" && val.length >= 10) return val.slice(0, 10);
  return new Date().toISOString().slice(0, 10);
}

function toTimeLabel(val: unknown): string {
  if (typeof val === "string" && val.length >= 16) return val.slice(0, 16).replace("T", " ");
  if (typeof val === "string" && val.length > 0) return val;
  return "Just now";
}

function mapRowToProfile(row: Record<string, unknown>): AppUserProfile {
  return {
    uid: String(row.uid ?? ""),
    displayName: String(row.display_name ?? "Member"),
    username: typeof row.username === "string" ? row.username : undefined,
    aliasLabel: String(row.alias_label ?? "Ed-Bridge Member"),
    role: (row.role as AppUserProfile["role"]) ?? "student",
    universityId: typeof row.university_id === "string" ? row.university_id : undefined,
    universityName: typeof row.university_name === "string" ? row.university_name : undefined,
    college: typeof row.college === "string" ? row.college : undefined,
    educationLevel: typeof row.education_level === "string" ? row.education_level : undefined,
    course: typeof row.course === "string" ? row.course : undefined,
    courseNormalized: typeof row.course_normalized === "string" ? row.course_normalized : undefined,
    studyField: typeof row.study_field === "string" ? row.study_field : undefined,
    year: typeof row.year === "string" ? row.year : undefined,
    headline: typeof row.headline === "string" ? row.headline : undefined,
    bio: typeof row.bio === "string" ? row.bio : undefined,
    circles: Array.isArray(row.circles) ? (row.circles as string[]) : undefined,
    profileCompleted: Boolean(row.profile_completed),
    verifiedSupporterTick: Boolean(row.verified_supporter_tick),
    totalDonatedUGX: typeof row.total_donated_ugx === "number" ? row.total_donated_ugx : 0,
    repostCount: typeof row.repost_count === "number" ? row.repost_count : 0,
    photoURL: typeof row.photo_url === "string" ? row.photo_url : undefined,
    avatarDataUrl: typeof row.avatar_data_url === "string" ? row.avatar_data_url : undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapRowToSupportRequest(
  data: Record<string, unknown>,
  updates: RequestUpdate[] = [],
  gifts: GiftLedgerEntry[] = [],
): SupportRequest {
  const id = String(data.id ?? "");
  const goalUGX = typeof data.goal_ugx === "number" ? data.goal_ugx : 0;
  const raisedUGX = typeof data.raised_ugx === "number" ? data.raised_ugx : 0;
  const status = (data.status as VerificationState) ?? "pending";
  const gate = (data.verification_gate as SupportRequest["verificationGate"]) ?? {
    enrolmentVerified: status === "verified",
    needDocumented: status === "verified",
    recipientDetailsVerified: status === "verified",
  };
  return {
    id,
    personId:
      typeof data.person_id === "string" ? data.person_id : String(data.owner_id ?? "student"),
    title: String(data.title ?? "Student Support Appeal"),
    category: (data.category as RequestCategory) ?? "Tuition",
    need: String(data.need ?? ""),
    why: String(data.why ?? ""),
    amountNeeded: goalUGX,
    amountRaised: raisedUGX,
    goalUGX,
    raisedUGX,
    payoutRecipient: (data.payout_recipient as PayoutRecipient) ?? "institution",
    fundingStatus: (data.funding_status as FundingStatus) ?? "open",
    ledger: gifts,
    deadlineDays: typeof data.deadline_days === "number" ? data.deadline_days : 14,
    supporters: typeof data.supporters === "number" ? data.supporters : 0,
    boostCount: typeof data.boost_count === "number" ? data.boost_count : undefined,
    repostCount: typeof data.repost_count === "number" ? data.repost_count : undefined,
    supportTypes: Array.isArray(data.support_types)
      ? (data.support_types as SupportType[])
      : ["financial"],
    status,
    checks: {
      identity: Boolean(gate.recipientDetailsVerified || status === "verified"),
      studentStatus: Boolean(gate.enrolmentVerified || status === "verified"),
      documents: Boolean(gate.needDocumented || status === "verified"),
      humanReview: status === "verified",
    },
    verificationGate: gate,
    prnProvided: Boolean(data.prn_provided),
    createdAt: toDateStr(data.created_at),
    disclosureLevel: (data.disclosure_level as DisclosureLevel) ?? "shielded-alias",
    audienceScope: (data.audience_scope as AudienceScope) ?? "full-network",
    disbursementMode: (data.disbursement_mode as DisbursementMode) ?? "direct-bursar",
    aliasLabel: String(data.alias_label ?? "Verified Makerere Student"),
    yearOfStudy: typeof data.year_of_study === "string" ? data.year_of_study : undefined,
    displayPhotoUrl: safeUrl(
      typeof data.display_photo_url === "string" ? data.display_photo_url : undefined,
    ),
    updates,
    consentRecord: data.consent_record as SupportRequest["consentRecord"],
  };
}

export async function checkIsAdmin(user: AppAuthUser | null): Promise<boolean> {
  if (!user || !supabase) return false;
  if (isBootstrapAdminUser(user)) return true;
  try {
    const { data, error } = await supabase
      .from("admins")
      .select("uid")
      .eq("uid", user.uid)
      .maybeSingle();
    if (error) return false;
    return Boolean(data);
  } catch {
    return false;
  }
}

export async function ensureUserProfile(user: AppAuthUser): Promise<AppUserProfile | null> {
  if (!supabase || !user.emailVerified) return null;
  try {
    const { data: existing, error: fetchErr } = await supabase
      .from("profiles")
      .select("*")
      .eq("uid", user.uid)
      .maybeSingle();

    if (fetchErr) {
      logDbError("select", `profiles/${user.uid}`, fetchErr);
      return null;
    }

    const displayName = safeStr(user.displayName || user.email?.split("@")[0] || "Student", 80);
    const shortTag = user.uid.slice(0, 4).toUpperCase();

    if (!existing) {
      const photoURL = safeUrl(user.photoURL ?? undefined);
      const insertRow: Record<string, unknown> = {
        uid: user.uid,
        display_name: displayName,
        username: "",
        alias_label: `Verified Member · #EB-${shortTag}`,
        role: "student",
        university_id: "",
        university_name: "",
        college: "",
        education_level: "",
        course: "",
        course_normalized: "",
        study_field: "",
        year: "",
        headline: "Complete your campus profile",
        bio: "",
        circles: [],
        profile_completed: false,
        verified_supporter_tick: false,
        total_donated_ugx: 0,
        repost_count: 0,
        photo_url: photoURL ?? null,
      };
      const { error: insErr } = await supabase.from("profiles").insert(insertRow);
      if (insErr) {
        logDbError("insert", `profiles/${user.uid}`, insErr);
        return null;
      }

      await supabase.from("user_private_info").upsert(
        {
          uid: user.uid,
          email: safeStr(user.email ?? "", 180),
          default_disclosure: "shielded-alias",
          consent_accepted_at: new Date().toISOString().slice(0, 10),
          non_guarantee_acknowledged: true,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "uid" },
      );

      return mapRowToProfile(insertRow);
    }

    const { data: privRow } = await supabase
      .from("user_private_info")
      .select("uid")
      .eq("uid", user.uid)
      .maybeSingle();

    if (!privRow && user.email) {
      await supabase.from("user_private_info").upsert(
        {
          uid: user.uid,
          email: safeStr(user.email, 180),
          default_disclosure: "shielded-alias",
          consent_accepted_at: new Date().toISOString().slice(0, 10),
          non_guarantee_acknowledged: true,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "uid" },
      );
    }

    return mapRowToProfile(existing as Record<string, unknown>);
  } catch (err) {
    logDbError("write", `profiles/${user.uid}`, err);
    return null;
  }
}

export async function updateUserProfileInDb(
  user: AppAuthUser,
  patch: UserProfilePatch,
): Promise<boolean> {
  if (!supabase || !user.emailVerified) return false;
  const payload: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };

  if (patch.displayName !== undefined) {
    const cleanName = safeStr(patch.displayName, 80);
    if (cleanName) payload.display_name = cleanName;
  }
  if (patch.username !== undefined) {
    payload.username = patch.username
      .toLowerCase()
      .replace(/^@+/, "")
      .replace(/[^a-z0-9._]/g, "")
      .slice(0, 32);
  }
  if (patch.role !== undefined) payload.role = patch.role;
  if (patch.universityId !== undefined) payload.university_id = safeStr(patch.universityId, 64);
  if (patch.universityName !== undefined) {
    payload.university_name = safeStr(patch.universityName, 120);
  }
  if (patch.college !== undefined) payload.college = safeStr(patch.college, 120);
  if (patch.educationLevel !== undefined) {
    payload.education_level = safeStr(patch.educationLevel, 48);
  }
  if (patch.course !== undefined) payload.course = safeStr(patch.course, 120);
  if (patch.courseNormalized !== undefined) {
    payload.course_normalized = safeStr(patch.courseNormalized, 80);
  }
  if (patch.studyField !== undefined) payload.study_field = safeStr(patch.studyField, 64);
  if (patch.year !== undefined) payload.year = safeStr(patch.year, 40);
  if (patch.headline !== undefined) payload.headline = safeStr(patch.headline, 160);
  if (patch.bio !== undefined) payload.bio = safeStr(patch.bio, 240);
  if (patch.circles !== undefined) payload.circles = patch.circles.slice(0, 20);
  if (patch.profileCompleted !== undefined) payload.profile_completed = patch.profileCompleted;

  const cleanAvatar = safeAvatarDataUrl(patch.avatarDataUrl);
  if (cleanAvatar !== undefined) {
    payload.avatar_data_url = cleanAvatar;
  }

  try {
    const { error } = await supabase.from("profiles").update(payload).eq("uid", user.uid);
    if (error) {
      logDbError("update", `profiles/${user.uid}`, error);
      return false;
    }

    if (patch.defaultDisclosure) {
      await supabase.from("user_private_info").upsert(
        {
          uid: user.uid,
          email: safeStr(user.email ?? "", 180),
          default_disclosure: patch.defaultDisclosure,
          consent_accepted_at: new Date().toISOString().slice(0, 10),
          non_guarantee_acknowledged: true,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "uid" },
      );
    }
    return true;
  } catch (err) {
    logDbError("update", `profiles/${user.uid}`, err);
    return false;
  }
}

export async function fetchSeedStatus(): Promise<boolean> {
  if (!supabase) return false;
  try {
    const { data, error } = await supabase
      .from("meta")
      .select("seeded")
      .eq("key", "seedStatus")
      .maybeSingle();
    if (error) return false;
    return Boolean(data?.seeded);
  } catch {
    return false;
  }
}

export async function seedStarterCampusData(adminUser: AppAuthUser): Promise<SeedResult> {
  if (!supabase) {
    throw new Error("Supabase is not configured yet.");
  }
  if (!adminUser.emailVerified) {
    throw new Error("Admin email must be verified before seeding data.");
  }

  const already = await fetchSeedStatus();
  if (already) {
    return { seeded: false, requestsCount: 0, opportunitiesCount: 0, alreadySeeded: true };
  }

  try {
    const nowIso = new Date().toISOString();
    const selectedRequests = seedRequests.slice(0, 6);
    const reqRows = selectedRequests.map((r) => ({
      id: safeDocId(r.id),
      owner_id: adminUser.uid,
      person_id: safeStr(r.personId, 128),
      alias_label: safeStr(r.aliasLabel, 120),
      title: safeStr(r.title, 140),
      category: r.category,
      need: safeStr(r.need, 800),
      why: safeStr(r.why, 1200),
      year_of_study: safeStr(r.yearOfStudy ?? "Year 2", 32),
      disclosure_level: r.disclosureLevel,
      audience_scope: r.audienceScope,
      disbursement_mode: r.disbursementMode,
      payout_recipient: r.payoutRecipient,
      status: r.status,
      funding_status: r.fundingStatus,
      goal_ugx: Math.round(r.goalUGX ?? r.amountNeeded ?? 0),
      raised_ugx: Math.round(r.raisedUGX ?? r.amountRaised ?? 0),
      supporters: Math.round(r.supporters ?? 0),
      deadline_days: Math.max(1, Math.min(365, Math.round(r.deadlineDays ?? 14))),
      boost_count: 12,
      repost_count: 4,
      prn_provided: Boolean(r.prnProvided),
      support_types: (r.supportTypes ?? ["financial"]).slice(0, 6),
      verification_gate: r.verificationGate ?? {
        enrolmentVerified: r.status === "verified",
        needDocumented: r.status === "verified",
        recipientDetailsVerified: r.status === "verified",
      },
      consent_record: r.consentRecord ?? {
        informedOfPurpose: true,
        nonGuaranteeAcknowledged: true,
        consentedAt: r.createdAt,
      },
      display_photo_url:
        r.disclosureLevel !== "shielded-alias" ? (safeUrl(r.displayPhotoUrl) ?? null) : null,
      created_at: nowIso,
      updated_at: nowIso,
    }));

    const { error: reqErr } = await supabase
      .from("support_requests")
      .upsert(reqRows, { onConflict: "id" });
    if (reqErr) throw reqErr;

    const updateRows = selectedRequests
      .map((r) => {
        const firstUpdate = r.updates?.[0];
        if (!firstUpdate) return null;
        return {
          id: safeDocId(firstUpdate.id),
          request_id: safeDocId(r.id),
          author_id: adminUser.uid,
          author_label: safeStr(firstUpdate.authorLabel, 100),
          author_verified_tick: Boolean(firstUpdate.authorVerifiedTick),
          milestone_tag: safeStr(firstUpdate.milestoneTag, 48),
          message: safeStr(firstUpdate.message, 600),
          is_gratitude: Boolean(firstUpdate.isGratitude),
          is_comment: Boolean(firstUpdate.isComment),
          date_label: safeStr(firstUpdate.date, 40),
          created_at: nowIso,
        };
      })
      .filter((row): row is NonNullable<typeof row> => Boolean(row));

    if (updateRows.length > 0) {
      await supabase.from("request_updates").upsert(updateRows, { onConflict: "id" });
    }

    const selectedOpps = seedOpportunities.slice(0, 6);
    const oppRows = selectedOpps.map((o) => ({
      id: safeDocId(o.id),
      owner_id: adminUser.uid,
      title: safeStr(o.title, 140),
      org: safeStr(o.org, 120),
      kind: o.kind,
      location: safeStr(o.location, 120),
      compensation: safeStr(o.compensation, 120),
      closes_in_days: Math.max(0, Math.min(365, Math.round(o.closesInDays ?? 30))),
      deadline_date: safeStr(o.deadlineDate, 24) || null,
      summary: safeStr(o.summary, 1000),
      match_reason: safeStr(o.matchReason, 300),
      communities: (o.communities ?? []).slice(0, 12),
      funding_partner: safeStr(o.fundingPartner, 120) || null,
      business_category: safeStr(o.businessCategory, 64) || null,
      founder_label: safeStr(o.founderLabel, 100) || null,
      patrons_count: Math.max(0, Math.round(o.patronsCount ?? 0)),
      boosted_count: Math.max(0, Math.round(o.boostedCount ?? 0)),
      hiring_students: Boolean(o.hiringStudents),
      hiring_note: safeStr(o.hiringNote, 240) || null,
      products_or_services: (o.productsOrServices ?? []).slice(0, 12),
      image_url: safeUrl(o.imageUrl) ?? null,
      eligibility_criteria: (o.eligibilityCriteria ?? []).slice(0, 10),
      application_steps: (o.applicationSteps ?? []).slice(0, 10),
      fair_access_notice: safeStr(o.fairAccessNotice, 400) || null,
      created_at: nowIso,
      updated_at: nowIso,
    }));

    const { error: oppErr } = await supabase
      .from("opportunities")
      .upsert(oppRows, { onConflict: "id" });
    if (oppErr) throw oppErr;

    const { error: metaErr } = await supabase.from("meta").upsert(
      {
        key: "seedStatus",
        seeded: true,
        seeded_by: adminUser.uid,
        seeded_at: nowIso,
      },
      { onConflict: "key" },
    );
    if (metaErr) throw metaErr;

    return {
      seeded: true,
      requestsCount: selectedRequests.length,
      opportunitiesCount: selectedOpps.length,
      alreadySeeded: false,
    };
  } catch (err) {
    logDbError("seed", "meta/seedStatus", err);
    throw err;
  }
}

export async function fetchSupportRequestsForUser(
  user: AppAuthUser | null,
  isAdmin: boolean,
): Promise<SupportRequest[]> {
  if (!supabase) return [];
  const byId = new Map<string, SupportRequest>();

  try {
    if (isAdmin) {
      const { data, error } = await supabase
        .from("support_requests")
        .select("*")
        .order("updated_at", { ascending: false })
        .limit(40);
      if (error) throw error;
      for (const row of data ?? []) {
        const mapped = mapRowToSupportRequest(row as Record<string, unknown>);
        byId.set(mapped.id, mapped);
      }
    } else {
      const { data: verifiedData, error: verifiedErr } = await supabase
        .from("support_requests")
        .select("*")
        .eq("status", "verified")
        .order("updated_at", { ascending: false })
        .limit(30);
      if (verifiedErr) throw verifiedErr;
      for (const row of verifiedData ?? []) {
        const mapped = mapRowToSupportRequest(row as Record<string, unknown>);
        byId.set(mapped.id, mapped);
      }

      if (user) {
        const { data: ownData } = await supabase
          .from("support_requests")
          .select("*")
          .eq("owner_id", user.uid)
          .limit(20);
        for (const row of ownData ?? []) {
          const mapped = mapRowToSupportRequest(row as Record<string, unknown>);
          byId.set(mapped.id, mapped);
        }
      }
    }
  } catch (err) {
    logDbError("list", "support_requests", err);
    return [];
  }

  return Array.from(byId.values());
}

export async function fetchRequestActivity(requestId: string): Promise<{
  updates: RequestUpdate[];
  gifts: GiftLedgerEntry[];
}> {
  if (!supabase) return { updates: [], gifts: [] };
  const updates: RequestUpdate[] = [];
  const gifts: GiftLedgerEntry[] = [];
  try {
    const [{ data: upData }, { data: giftData }, { data: sessionData }] = await Promise.all([
      supabase
        .from("request_updates")
        .select("*")
        .eq("request_id", requestId)
        .order("created_at", { ascending: false })
        .limit(25),
      supabase
        .from("request_gifts")
        .select(
          "id, request_id, simulated, donor_name, donor_verified_tick, channel, amount, platform_tip_ugx, reference, visibility, time_label, encouragement_note, created_at",
        )
        .eq("request_id", requestId)
        .order("created_at", { ascending: false })
        .limit(25),
      supabase.auth.getSession(),
    ]);

    const receiptsByGiftId = new Map<
      string,
      { prn?: string; maskedPhone?: string; otpReceipt?: string }
    >();
    if (sessionData.session?.user) {
      const { data: receiptData, error: receiptErr } = await supabase
        .from("request_gift_receipts")
        .select("gift_id, prn, masked_phone, otp_receipt")
        .eq("request_id", requestId)
        .limit(25);
      if (!receiptErr && receiptData) {
        for (const r of receiptData) {
          const rec = r as Record<string, unknown>;
          const giftId = String(rec.gift_id ?? "");
          if (!giftId) continue;
          receiptsByGiftId.set(giftId, {
            prn: typeof rec.prn === "string" ? rec.prn : undefined,
            maskedPhone: typeof rec.masked_phone === "string" ? rec.masked_phone : undefined,
            otpReceipt: typeof rec.otp_receipt === "string" ? rec.otp_receipt : undefined,
          });
        }
      }
    }

    for (const row of upData ?? []) {
      const data = row as Record<string, unknown>;
      updates.push({
        id: String(data.id ?? ""),
        authorLabel: String(data.author_label ?? "Member"),
        date: typeof data.date_label === "string" ? data.date_label : toTimeLabel(data.created_at),
        milestoneTag: String(data.milestone_tag ?? "Update"),
        message: String(data.message ?? ""),
        isGratitude: Boolean(data.is_gratitude),
        isComment: Boolean(data.is_comment),
        authorVerifiedTick: Boolean(data.author_verified_tick),
      });
    }

    for (const row of giftData ?? []) {
      const data = row as Record<string, unknown>;
      const id = String(data.id ?? "");
      const receipt = receiptsByGiftId.get(id);
      gifts.push({
        id,
        kind: "gift",
        channel: (data.channel as GiftChannel) ?? "MTN MoMo",
        reference: String(data.reference ?? id),
        amount: typeof data.amount === "number" ? data.amount : 0,
        time: typeof data.time_label === "string" ? data.time_label : toTimeLabel(data.created_at),
        maskedPhone: receipt?.maskedPhone,
        otpReceipt: receipt?.otpReceipt,
        platformTipUGX:
          typeof data.platform_tip_ugx === "number" ? data.platform_tip_ugx : undefined,
        prn: receipt?.prn,
        donorName:
          String(data.visibility ?? "") === "private" ||
          String(data.visibility ?? "") === "anonymous"
            ? "Private Supporter"
            : typeof data.donor_name === "string"
              ? data.donor_name
              : undefined,
        donorVerifiedTick: Boolean(data.donor_verified_tick),
        encouragementNote:
          typeof data.encouragement_note === "string" ? data.encouragement_note : undefined,
      });
    }
  } catch (err) {
    logDbError("list", `support_requests/${requestId}/activity`, err);
  }
  return { updates, gifts };
}

export async function fetchOpportunities(): Promise<Opportunity[]> {
  if (!supabase) return [];
  try {
    const { data, error } = await supabase.from("opportunities").select("*").limit(40);
    if (error) throw error;
    return (data ?? []).map((row) => {
      const d = row as Record<string, unknown>;
      return {
        id: String(d.id ?? ""),
        title: String(d.title ?? ""),
        org: String(d.org ?? ""),
        kind: (d.kind as Opportunity["kind"]) ?? "Scholarship",
        location: String(d.location ?? "Makerere Campus"),
        compensation: String(d.compensation ?? ""),
        closesInDays: typeof d.closes_in_days === "number" ? d.closes_in_days : 30,
        deadlineDate: typeof d.deadline_date === "string" ? d.deadline_date : undefined,
        summary: String(d.summary ?? ""),
        matchReason: String(d.match_reason ?? ""),
        communities: Array.isArray(d.communities) ? (d.communities as string[]) : [],
        fundingPartner: typeof d.funding_partner === "string" ? d.funding_partner : undefined,
        businessCategory: typeof d.business_category === "string" ? d.business_category : undefined,
        founderLabel: typeof d.founder_label === "string" ? d.founder_label : undefined,
        patronsCount: typeof d.patrons_count === "number" ? d.patrons_count : 0,
        boostedCount: typeof d.boosted_count === "number" ? d.boosted_count : 0,
        hiringStudents: Boolean(d.hiring_students),
        hiringNote: typeof d.hiring_note === "string" ? d.hiring_note : undefined,
        productsOrServices: Array.isArray(d.products_or_services)
          ? (d.products_or_services as string[])
          : undefined,
        imageUrl: safeUrl(typeof d.image_url === "string" ? d.image_url : undefined),
        eligibilityCriteria: Array.isArray(d.eligibility_criteria)
          ? (d.eligibility_criteria as string[])
          : undefined,
        applicationSteps: Array.isArray(d.application_steps)
          ? (d.application_steps as string[])
          : undefined,
        fairAccessNotice:
          typeof d.fair_access_notice === "string" ? d.fair_access_notice : undefined,
      };
    });
  } catch (err) {
    logDbError("list", "opportunities", err);
    return [];
  }
}

export async function createSupportRequestInDb(
  user: AppAuthUser,
  req: SupportRequest,
  evidence?: EvidenceMetaInput,
): Promise<void> {
  if (!supabase) return;
  const reqId = safeDocId(req.id);
  const safePhoto =
    req.disclosureLevel !== "shielded-alias" ? safeUrl(req.displayPhotoUrl) : undefined;
  const nowIso = new Date().toISOString();

  try {
    const { error } = await supabase.from("support_requests").insert({
      id: reqId,
      owner_id: user.uid,
      person_id: user.uid,
      alias_label: safeStr(req.aliasLabel, 120),
      title: safeStr(req.title, 140),
      category: req.category,
      need: safeStr(req.need, 800),
      why: safeStr(req.why, 1200),
      year_of_study: safeStr(req.yearOfStudy ?? "Year 2", 32),
      disclosure_level: req.disclosureLevel,
      audience_scope: req.audienceScope,
      disbursement_mode: req.disbursementMode,
      payout_recipient: req.payoutRecipient,
      status: "pending",
      funding_status: "open",
      goal_ugx: Math.max(0, Math.min(50000000, Math.round(req.goalUGX ?? 0))),
      raised_ugx: 0,
      supporters: 0,
      deadline_days: Math.max(1, Math.min(365, Math.round(req.deadlineDays ?? 14))),
      boost_count: 0,
      repost_count: 0,
      prn_provided: Boolean(req.prnProvided),
      support_types: (req.supportTypes ?? ["financial"]).slice(0, 6),
      verification_gate: {
        enrolmentVerified: false,
        needDocumented: false,
        recipientDetailsVerified: false,
      },
      consent_record: req.consentRecord ?? {
        informedOfPurpose: true,
        nonGuaranteeAcknowledged: true,
        consentedAt: nowIso.slice(0, 10),
      },
      display_photo_url: safePhoto ?? null,
      created_at: nowIso,
      updated_at: nowIso,
    });
    if (error) throw error;

    await supabase.from("support_request_evidence").insert({
      request_id: reqId,
      owner_id: user.uid,
      real_name: safeStr(evidence?.realName ?? user.displayName ?? "", 120),
      student_number: safeStr(evidence?.studentNumber, 40),
      portal_prn: safeStr(evidence?.portalPrn, 40),
      evidence_note: safeStr(evidence?.evidenceNote ?? "Pending human review", 500),
      file_label: safeStr(evidence?.fileLabel ?? "Metadata only (no raw image stored)", 120),
      verification_code: `EB-${Math.floor(1000 + Math.random() * 8999)}`,
      submitted_at: nowIso,
    });
  } catch (err) {
    logDbError("create", `support_requests/${reqId}`, err);
    throw err;
  }
}

export async function updateSupportRequestVerificationInDb(
  requestId: string,
  status: VerificationState,
  verificationGate: NonNullable<SupportRequest["verificationGate"]>,
): Promise<void> {
  if (!supabase) return;
  const reqId = safeDocId(requestId);
  try {
    const { error } = await supabase
      .from("support_requests")
      .update({
        status,
        verification_gate: verificationGate,
        updated_at: new Date().toISOString(),
      })
      .eq("id", reqId);
    if (error) throw error;
  } catch (err) {
    logDbError("update", `support_requests/${reqId}`, err);
    throw err;
  }
}

export async function recordDemoGiftInDb(params: {
  user: AppAuthUser;
  requestId: string;
  gift: GiftLedgerEntry;
  visibility: Privacy;
  nextTotalDonatedUGX: number;
  nextVerifiedTick: boolean;
  nextFundingStatus: FundingStatus;
}): Promise<void> {
  if (!supabase) return;
  const reqId = safeDocId(params.requestId);
  const giftId = safeDocId(params.gift.id);
  try {
    const { error } = await supabase.rpc("record_demo_gift", {
      p_request_id: reqId,
      p_gift_id: giftId,
      p_donor_name: safeStr(params.gift.donorName ?? params.user.displayName ?? "Supporter", 100),
      p_donor_verified_tick: params.nextVerifiedTick,
      p_channel: params.gift.channel,
      p_amount: Math.max(500, Math.min(50000000, Math.round(params.gift.amount))),
      p_platform_tip_ugx: Math.max(
        0,
        Math.min(500000, Math.round(params.gift.platformTipUGX ?? 0)),
      ),
      p_reference: safeStr(params.gift.reference, 64),
      p_visibility: params.visibility,
      p_time_label: safeStr(params.gift.time, 40),
      p_prn: params.gift.prn ? safeStr(params.gift.prn, 32) : "",
      p_masked_phone: params.gift.maskedPhone ? safeStr(params.gift.maskedPhone, 32) : "",
      p_otp_receipt: params.gift.otpReceipt ? safeStr(params.gift.otpReceipt, 16) : "",
      p_encouragement_note: params.gift.encouragementNote
        ? safeStr(params.gift.encouragementNote, 400)
        : "",
      p_next_total_donated_ugx: Math.round(params.nextTotalDonatedUGX),
      p_next_verified_tick: params.nextVerifiedTick,
      p_next_funding_status: params.nextFundingStatus,
    });
    if (error) throw error;
  } catch (err) {
    logDbError("rpc:record_demo_gift", `support_requests/${reqId}/gifts/${giftId}`, err);
    throw err;
  }
}

export async function addRequestUpdateInDb(
  user: AppAuthUser,
  requestId: string,
  entry: RequestUpdate,
): Promise<void> {
  if (!supabase) return;
  const reqId = safeDocId(requestId);
  const updateId = safeDocId(entry.id);
  try {
    const { error } = await supabase.from("request_updates").insert({
      id: updateId,
      request_id: reqId,
      author_id: user.uid,
      author_label: safeStr(entry.authorLabel, 100),
      author_verified_tick: Boolean(entry.authorVerifiedTick),
      milestone_tag: safeStr(entry.milestoneTag, 48),
      message: safeStr(entry.message, 600),
      is_gratitude: Boolean(entry.isGratitude),
      is_comment: Boolean(entry.isComment),
      date_label: safeStr(entry.date, 40),
    });
    if (error) throw error;
  } catch (err) {
    logDbError("create", `request_updates/${updateId}`, err);
  }
}

export async function toggleReactionInDb(
  _user: AppAuthUser,
  requestId: string,
  field: "boosted" | "reposted",
  nextValue: boolean,
  otherValue: boolean,
): Promise<void> {
  if (!supabase) return;
  const reqId = safeDocId(requestId);
  try {
    const { error } = await supabase.rpc("toggle_request_reaction", {
      p_request_id: reqId,
      p_field: field,
      p_next_value: nextValue,
      p_other_value: otherValue,
    });
    if (error) throw error;
  } catch (err) {
    logDbError("rpc:toggle_request_reaction", `support_requests/${reqId}`, err);
  }
}

export async function createOpportunityInDb(user: AppAuthUser, opp: Opportunity): Promise<void> {
  if (!supabase) return;
  const oppId = safeDocId(opp.id);
  try {
    const { error } = await supabase.from("opportunities").insert({
      id: oppId,
      owner_id: user.uid,
      title: safeStr(opp.title, 140),
      org: safeStr(opp.org, 120),
      kind: opp.kind,
      location: safeStr(opp.location, 120),
      compensation: safeStr(opp.compensation, 120),
      closes_in_days: Math.max(0, Math.min(365, Math.round(opp.closesInDays ?? 30))),
      deadline_date: safeStr(opp.deadlineDate, 24) || null,
      summary: safeStr(opp.summary, 1000),
      match_reason: safeStr(opp.matchReason, 300),
      communities: (opp.communities ?? []).slice(0, 12),
      funding_partner: safeStr(opp.fundingPartner, 120) || null,
      business_category: safeStr(opp.businessCategory, 64) || null,
      founder_label: safeStr(opp.founderLabel, 100) || null,
      patrons_count: Math.max(0, Math.round(opp.patronsCount ?? 0)),
      boosted_count: Math.max(0, Math.round(opp.boostedCount ?? 0)),
      hiring_students: Boolean(opp.hiringStudents),
      hiring_note: safeStr(opp.hiringNote, 240) || null,
      products_or_services: (opp.productsOrServices ?? []).slice(0, 12),
      image_url: safeUrl(opp.imageUrl) ?? null,
      eligibility_criteria: (opp.eligibilityCriteria ?? []).slice(0, 10),
      application_steps: (opp.applicationSteps ?? []).slice(0, 10),
      fair_access_notice: safeStr(opp.fairAccessNotice, 400) || null,
    });
    if (error) throw error;
  } catch (err) {
    logDbError("create", `opportunities/${oppId}`, err);
  }
}

export async function bumpOpportunityCounterInDb(
  oppId: string,
  field: "patronsCount" | "boostedCount",
): Promise<void> {
  if (!supabase) return;
  const safeId = safeDocId(oppId);
  try {
    const { error } = await supabase.rpc("bump_opportunity_counter", {
      p_opp_id: safeId,
      p_field: field,
    });
    if (error) throw error;
  } catch (err) {
    logDbError("rpc:bump_opportunity_counter", `opportunities/${safeId}`, err);
  }
}

export async function fetchUserState(user: AppAuthUser): Promise<{
  joinedCommunities?: string[];
  savedOpportunities?: string[];
  appliedOpportunities?: string[];
  mentorships?: string[];
} | null> {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase
      .from("user_state")
      .select("*")
      .eq("user_id", user.uid)
      .maybeSingle();
    if (error || !data) return null;
    const row = data as Record<string, unknown>;
    return {
      joinedCommunities: Array.isArray(row.joined_communities)
        ? (row.joined_communities as string[])
        : undefined,
      savedOpportunities: Array.isArray(row.saved_opportunities)
        ? (row.saved_opportunities as string[])
        : undefined,
      appliedOpportunities: Array.isArray(row.applied_opportunities)
        ? (row.applied_opportunities as string[])
        : undefined,
      mentorships: Array.isArray(row.mentorships) ? (row.mentorships as string[]) : undefined,
    };
  } catch (err) {
    logDbError("get", `user_state/${user.uid}`, err);
    return null;
  }
}

export async function saveUserState(
  user: AppAuthUser,
  partial: {
    joinedCommunities: string[];
    savedOpportunities: string[];
    appliedOpportunities: string[];
    mentorships: string[];
  },
): Promise<void> {
  if (!supabase) return;
  try {
    const { error } = await supabase.from("user_state").upsert(
      {
        user_id: user.uid,
        joined_communities: partial.joinedCommunities.slice(0, 30),
        saved_opportunities: partial.savedOpportunities.slice(0, 100),
        applied_opportunities: partial.appliedOpportunities.slice(0, 100),
        mentorships: partial.mentorships.slice(0, 50),
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" },
    );
    if (error) throw error;
  } catch (err) {
    logDbError("write", `user_state/${user.uid}`, err);
  }
}

export async function fetchDirectoryUsers(limitCount = 30): Promise<AppUserProfile[]> {
  if (!supabase) return [];
  try {
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .limit(Math.min(Math.max(limitCount, 1), 50));
    if (error) throw error;
    return (data ?? []).map((row) => mapRowToProfile(row as Record<string, unknown>));
  } catch (err) {
    logDbError("list", "profiles", err);
    return [];
  }
}

export async function fetchConnectionEdges(user: AppAuthUser): Promise<ConnectionEdge[]> {
  if (!supabase) return [];
  try {
    const [{ data: outData }, { data: inData }] = await Promise.all([
      supabase.from("connections").select("*").eq("owner_id", user.uid).limit(50),
      supabase.from("connections").select("*").eq("target_id", user.uid).limit(50),
    ]);
    const byId = new Map<string, ConnectionEdge>();
    const pushRow = (row: Record<string, unknown>) => {
      const id = String(row.id ?? "");
      const rawStatus = row.status;
      const status: ConnectionStatus =
        rawStatus === "pending" || rawStatus === "accepted" || rawStatus === "declined"
          ? rawStatus
          : "accepted";
      byId.set(id, {
        id,
        ownerId: String(row.owner_id ?? ""),
        targetId: String(row.target_id ?? ""),
        status,
        createdAt: toDateStr(row.created_at),
        updatedAt: row.updated_at ? toDateStr(row.updated_at) : undefined,
      });
    };
    for (const r of outData ?? []) pushRow(r as Record<string, unknown>);
    for (const r of inData ?? []) pushRow(r as Record<string, unknown>);
    return Array.from(byId.values());
  } catch (err) {
    logDbError("list", "connections", err);
    return [];
  }
}

export async function sendConnectionInviteInDb(user: AppAuthUser, targetId: string): Promise<void> {
  if (!supabase) return;
  const edgeId = safeDocId(`${user.uid}__${targetId}`);
  const nowIso = new Date().toISOString();
  try {
    const { error } = await supabase.from("connections").upsert(
      {
        id: edgeId,
        owner_id: user.uid,
        target_id: safeStr(targetId, 128),
        status: "pending",
        created_at: nowIso,
        updated_at: nowIso,
      },
      { onConflict: "id" },
    );
    if (error) throw error;
  } catch (err) {
    logDbError("create", `connections/${edgeId}`, err);
  }
}

export async function respondConnectionInviteInDb(
  user: AppAuthUser,
  ownerId: string,
  status: "accepted" | "declined",
): Promise<void> {
  if (!supabase) return;
  const edgeId = safeDocId(`${ownerId}__${user.uid}`);
  try {
    const { error } = await supabase
      .from("connections")
      .update({
        status,
        updated_at: new Date().toISOString(),
      })
      .eq("id", edgeId);
    if (error) throw error;
  } catch (err) {
    logDbError("update", `connections/${edgeId}`, err);
  }
}

export async function deleteConnectionEdgeInDb(user: AppAuthUser, otherId: string): Promise<void> {
  if (!supabase) return;
  const outId = safeDocId(`${user.uid}__${otherId}`);
  const inId = safeDocId(`${otherId}__${user.uid}`);
  try {
    await Promise.allSettled([
      supabase.from("connections").delete().eq("id", outId),
      supabase.from("connections").delete().eq("id", inId),
    ]);
  } catch (err) {
    logDbError("delete", `connections/${outId}`, err);
  }
}

export async function toggleConnectionInDb(
  user: AppAuthUser,
  targetId: string,
  connected: boolean,
): Promise<void> {
  if (connected) {
    await sendConnectionInviteInDb(user, targetId);
  } else {
    await deleteConnectionEdgeInDb(user, targetId);
  }
}

export async function fetchUserNotifications(user: AppAuthUser): Promise<AppNotification[]> {
  if (!supabase) return [];
  try {
    const { data, error } = await supabase
      .from("notifications")
      .select("*")
      .eq("recipient_id", user.uid)
      .order("created_at", { ascending: false })
      .limit(30);
    if (error) throw error;
    return (data ?? []).map((row) => {
      const d = row as Record<string, unknown>;
      return {
        id: String(d.id ?? ""),
        title: String(d.title ?? ""),
        body: String(d.body ?? ""),
        at: typeof d.at_label === "string" ? d.at_label : toTimeLabel(d.created_at),
        read: Boolean(d.read),
        tone: (d.tone as AppNotification["tone"]) ?? "impact",
      };
    });
  } catch (err) {
    logDbError("list", "notifications", err);
    return [];
  }
}

export async function fetchEvidenceMetaForAdmin(
  requestId: string,
): Promise<Record<string, unknown> | null> {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase
      .from("support_request_evidence")
      .select("*")
      .eq("request_id", safeDocId(requestId))
      .maybeSingle();
    if (error || !data) return null;
    const row = data as Record<string, unknown>;
    return {
      realName: row.real_name,
      studentNumber: row.student_number,
      portalPrn: row.portal_prn,
      evidenceNote: row.evidence_note,
      fileLabel: row.file_label,
      verificationCode: row.verification_code,
      submittedAt: row.submitted_at,
    };
  } catch {
    return null;
  }
}

export async function submitAbuseReportInDb(params: {
  user: AppAuthUser;
  targetId: string;
  targetKind: "request" | "opportunity" | "comment" | "user";
  reason: string;
}): Promise<void> {
  if (!supabase) return;
  const reportId = safeDocId(`rep_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
  try {
    const { error } = await supabase.from("abuse_reports").insert({
      id: reportId,
      reporter_id: params.user.uid,
      target_id: safeStr(params.targetId, 128),
      target_kind: params.targetKind,
      reason: safeStr(params.reason, 600),
      status: "open",
    });
    if (error) throw error;
  } catch (err) {
    logDbError("create", `abuse_reports/${reportId}`, err);
    throw err;
  }
}
