import type { FirestoreUserProfile } from "./firestoreRepo";
import type { Person, SupportRequest } from "./types";

export type FeedBucket = "in-network" | "trending-cross-campus" | "discover";

export interface RankedAppealItem {
  request: SupportRequest;
  bucket: FeedBucket;
  affinityScore: number;
  momentumScore: number;
  totalScore: number;
  reasonText: string;
}

export interface SuggestedPersonCard {
  id: string;
  name: string;
  username?: string;
  photoUrl?: string;
  photoKey?: string;
  universityLabel: string;
  collegeLabel: string;
  headline: string;
  sharedReason: string;
  score: number;
  isRealUser: boolean;
  offersFinancial: boolean;
}

/**
 * Formats large support/impact numbers into calm, scannable figures (e.g., 12, 420, 1,000+, 2.4k+).
 */
export function formatCompactCount(count: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(count) ? count : 0));
  if (safe >= 10_000) {
    return `${(safe / 1000).toFixed(safe >= 100_000 ? 0 : 1)}k+`;
  }
  if (safe >= 1000) {
    const thousands = Math.floor(safe / 100) / 10;
    return Number.isInteger(thousands) ? `${thousands.toLocaleString()}k+` : `${thousands}k+`;
  }
  return safe.toLocaleString();
}

/**
 * Formats personal support standing clearly (e.g., "1,000+ students" when crossing a milestone).
 */
export function formatSupportMilestone(count: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(count) ? count : 0));
  if (safe >= 1000) {
    const floored = Math.floor(safe / 100) * 100;
    return `${floored.toLocaleString()}+`;
  }
  return safe.toLocaleString();
}

function norm(value: string | undefined | null): string {
  return (value ?? "").trim().toLowerCase();
}

function computeMomentumScore(
  request: SupportRequest,
  repostedIds: string[],
  boostedIds: string[],
): number {
  const reposts =
    (request.repostCount ?? 0) +
    (repostedIds.includes(request.id) ? 1 : 0) +
    Math.floor((request.supporters ?? 0) / 4);
  const boosts = (request.boostCount ?? 0) + (boostedIds.includes(request.id) ? 1 : 0);
  const supporters = Math.max(0, request.supporters ?? 0);

  const goal = Math.max(0, request.goalUGX ?? request.amountNeeded ?? 0);
  const raised = Math.max(0, request.raisedUGX ?? request.amountRaised ?? 0);
  const fundingRatio = goal > 0 ? Math.min(1, raised / goal) : 0;

  // Shares/reposts carry the strongest cross-campus viral weight, mirroring real social feeds.
  const viralShares = Math.log1p(reposts) * 20;
  const boostSignal = Math.log1p(boosts) * 10;
  const backerSignal = Math.log1p(supporters) * 14;
  const fundingMomentum = fundingRatio * 14;
  const urgencySignal =
    request.deadlineDays <= 2
      ? 12
      : request.deadlineDays <= 5
        ? 7
        : request.deadlineDays <= 10
          ? 3
          : 0;

  return viralShares + boostSignal + backerSignal + fundingMomentum + urgencySignal;
}

interface ViewerTraits {
  universityId: string;
  universityName: string;
  college: string;
  studyField: string;
  courseNormalized: string;
  educationLevel: string;
  communities: string[];
}

function extractViewerTraits(
  profile: FirestoreUserProfile | null,
  fallbackUser: Person | null,
  viewerCircles: string[],
): ViewerTraits {
  return {
    universityId: norm(profile?.universityId || "mak"),
    universityName: norm(profile?.universityName || "Makerere University"),
    college: norm(profile?.college || fallbackUser?.college || ""),
    studyField: norm(profile?.studyField || ""),
    courseNormalized: norm(
      profile?.courseNormalized || profile?.course || fallbackUser?.course || "",
    ),
    educationLevel: norm(profile?.educationLevel || ""),
    communities: Array.from(new Set([...viewerCircles, ...(fallbackUser?.communities ?? [])])).map(
      norm,
    ),
  };
}

/**
 * Ranks tuition appeals using a two-stage Gather -> Score -> Interleave algorithm:
 * 1) In-network appeals (shared university, school/college, course/field, accepted connections, circles)
 *    appear first so students see their real campus community primarily.
 * 2) Appeals with strong out-of-network momentum (reposts, boosts, supporters, urgency)
 *    break across campus borders and are interleaved cleanly (~every 3rd slot).
 */
export function rankTuitionAppeals(params: {
  requests: SupportRequest[];
  viewerProfile: FirestoreUserProfile | null;
  fallbackViewer: Person | null;
  viewerCircles: string[];
  acceptedConnectionIds: string[];
  repostedIds: string[];
  boostedIds: string[];
  seedPeopleById: Record<string, Person>;
  directoryById: Record<string, FirestoreUserProfile>;
}): RankedAppealItem[] {
  const {
    requests,
    viewerProfile,
    fallbackViewer,
    viewerCircles,
    acceptedConnectionIds,
    repostedIds,
    boostedIds,
    seedPeopleById,
    directoryById,
  } = params;

  const viewer = extractViewerTraits(viewerProfile, fallbackViewer, viewerCircles);
  const connSet = new Set(acceptedConnectionIds);

  const scored: RankedAppealItem[] = requests.map((request) => {
    const authorDir = directoryById[request.personId];
    const authorSeed = seedPeopleById[request.personId];

    const authorUniId = norm(authorDir?.universityId || (authorSeed ? "mak" : ""));
    const authorUniName = norm(
      authorDir?.universityName || (authorSeed ? "Makerere University" : ""),
    );
    const authorCollege = norm(authorDir?.college || authorSeed?.college || "");
    const authorField = norm(authorDir?.studyField || "");
    const authorCourse = norm(
      authorDir?.courseNormalized || authorDir?.course || authorSeed?.course || "",
    );
    const authorLevel = norm(authorDir?.educationLevel || "");
    const authorCommunities = (authorSeed?.communities ?? []).map(norm);

    const isConnected = connSet.has(request.personId);
    const sameUniversity = Boolean(
      (viewer.universityId && authorUniId && viewer.universityId === authorUniId) ||
      (viewer.universityName && authorUniName && viewer.universityName === authorUniName),
    );
    const sameCollege = Boolean(
      viewer.college && authorCollege && viewer.college === authorCollege,
    );
    const sameCourse = Boolean(
      viewer.courseNormalized &&
      authorCourse &&
      (viewer.courseNormalized === authorCourse ||
        viewer.courseNormalized.includes(authorCourse) ||
        authorCourse.includes(viewer.courseNormalized)),
    );
    const sameField = Boolean(
      viewer.studyField && authorField && viewer.studyField === authorField,
    );
    const sameLevel = Boolean(
      viewer.educationLevel && authorLevel && viewer.educationLevel === authorLevel,
    );
    const sharedCircleCount = authorCommunities.filter((c) =>
      viewer.communities.includes(c),
    ).length;

    let affinityScore = 0;
    if (isConnected) affinityScore += 35;
    if (sameUniversity) affinityScore += 40;
    if (sameCollege) affinityScore += 28;
    if (sameCourse || sameField) affinityScore += 22;
    if (sameLevel) affinityScore += 8;
    affinityScore += Math.min(30, sharedCircleCount * 15);

    const momentumScore = computeMomentumScore(request, repostedIds, boostedIds);
    const totalScore = affinityScore + momentumScore;

    const strongViralVelocity =
      momentumScore >= 52 ||
      (request.repostCount ?? 0) >= 6 ||
      (request.supporters ?? 0) >= 12 ||
      request.deadlineDays <= 2;

    let bucket: FeedBucket = "discover";
    let reasonText = "Verified campus appeal";

    if (isConnected) {
      bucket = "in-network";
      reasonText = "From your circle";
    } else if (sameUniversity && sameCollege && (sameCourse || sameField)) {
      bucket = "in-network";
      const col = authorDir?.college || authorSeed?.college || "Same school";
      reasonText = `Shared network · ${col}`;
    } else if (sameUniversity && sameCollege) {
      bucket = "in-network";
      const col = authorDir?.college || authorSeed?.college || "Same school";
      reasonText = `Same university · ${col}`;
    } else if (sameUniversity && sharedCircleCount > 0) {
      bucket = "in-network";
      reasonText = "Same university · Shared circle";
    } else if (sameUniversity) {
      bucket = "in-network";
      const uni = authorDir?.universityName || "Makerere";
      reasonText = `From ${uni}`;
    } else if (strongViralVelocity) {
      bucket = "trending-cross-campus";
      reasonText =
        request.deadlineDays <= 2
          ? "Trending across campuses · Urgent"
          : "Trending across campuses";
    } else if (sameField || sameCourse) {
      bucket = "in-network";
      reasonText = "Same field of study";
    } else {
      bucket = "discover";
      const uni = authorDir?.universityName || "";
      reasonText = uni ? `Across campuses · ${uni}` : "Across campuses";
    }

    return {
      request,
      bucket,
      affinityScore,
      momentumScore,
      totalScore,
      reasonText,
    };
  });

  const inNetwork = scored
    .filter((item) => item.bucket === "in-network")
    .sort((a, b) => b.totalScore - a.totalScore);
  const trending = scored
    .filter((item) => item.bucket === "trending-cross-campus")
    .sort((a, b) => b.momentumScore - a.momentumScore);
  const discover = scored
    .filter((item) => item.bucket === "discover")
    .sort((a, b) => b.totalScore - a.totalScore);

  // Interleave ~2–3 in-network posts per 1 trending cross-campus post for balanced discovery.
  const interleaved: RankedAppealItem[] = [];
  let inIdx = 0;
  let trIdx = 0;
  let disIdx = 0;

  while (inIdx < inNetwork.length || trIdx < trending.length || disIdx < discover.length) {
    let addedInBlock = 0;
    while (addedInBlock < 2 && inIdx < inNetwork.length) {
      interleaved.push(inNetwork[inIdx++]);
      addedInBlock++;
    }
    if (trIdx < trending.length) {
      interleaved.push(trending[trIdx++]);
    } else if (inIdx < inNetwork.length) {
      interleaved.push(inNetwork[inIdx++]);
    } else if (disIdx < discover.length) {
      interleaved.push(discover[disIdx++]);
    }
    if (inIdx >= inNetwork.length && trIdx >= trending.length && disIdx < discover.length) {
      interleaved.push(discover[disIdx++]);
    }
  }

  return interleaved;
}

/**
 * Ranks "People you may know" candidates by real shared academic traits.
 * Prioritizes real Firestore member profiles first, supplementing with campus peers when fewer than 8 exist.
 */
export function rankSuggestedPeople(params: {
  viewerUid: string | null;
  viewerProfile: FirestoreUserProfile | null;
  fallbackViewer: Person | null;
  viewerCircles: string[];
  directoryUsers: FirestoreUserProfile[];
  seedPeople: Person[];
  excludedIds: string[];
  maxResults?: number;
}): SuggestedPersonCard[] {
  const {
    viewerUid,
    viewerProfile,
    fallbackViewer,
    viewerCircles,
    directoryUsers,
    seedPeople,
    excludedIds,
    maxResults = 10,
  } = params;

  const viewer = extractViewerTraits(viewerProfile, fallbackViewer, viewerCircles);
  const excludedSet = new Set(excludedIds);
  if (viewerUid) excludedSet.add(viewerUid);

  const candidates: SuggestedPersonCard[] = [];
  const seenIds = new Set<string>();

  for (const member of directoryUsers) {
    if (!member.uid || excludedSet.has(member.uid) || seenIds.has(member.uid)) continue;
    if (!member.displayName) continue;
    seenIds.add(member.uid);

    const sameUni = Boolean(
      (viewer.universityId && norm(member.universityId) === viewer.universityId) ||
      (viewer.universityName && norm(member.universityName) === viewer.universityName),
    );
    const sameCollege = Boolean(viewer.college && norm(member.college) === viewer.college);
    const sameCourse = Boolean(
      viewer.courseNormalized &&
      norm(member.courseNormalized || member.course) === viewer.courseNormalized,
    );
    const sameField = Boolean(viewer.studyField && norm(member.studyField) === viewer.studyField);

    let score = 20; // slight preference for real signed-up users
    if (sameUni) score += 35;
    if (sameCollege) score += 25;
    if (sameCourse) score += 25;
    else if (sameField) score += 16;

    const parts: string[] = [];
    if (sameUni && member.universityName) parts.push("Same university");
    else if (member.universityName) parts.push(member.universityName);
    if (sameCollege && member.college) parts.push(member.college);
    else if (sameField) parts.push("Same field");

    candidates.push({
      id: member.uid,
      name: member.displayName,
      username: member.username || undefined,
      photoUrl: member.avatarDataUrl || member.photoURL || undefined,
      universityLabel: member.universityName || "Ugandan University",
      collegeLabel: member.college || member.course || "",
      headline: member.headline || member.course || "Ed-Bridge Member",
      sharedReason: parts.slice(0, 2).join(" · ") || "Verified member",
      score,
      isRealUser: true,
      offersFinancial: Boolean((member.totalDonatedUGX ?? 0) > 0),
    });
  }

  // Supplement with campus peers so the ribbon always feels alive during early MVP rollout.
  for (const person of seedPeople) {
    if (excludedSet.has(person.id) || seenIds.has(person.id)) continue;
    seenIds.add(person.id);

    const sameUni = viewer.universityId === "mak" || viewer.universityName.includes("makerere");
    const sameCollege = Boolean(viewer.college && norm(person.college) === viewer.college);
    const sharedCircles = person.communities.filter((c) => viewer.communities.includes(norm(c)));

    let score = 0;
    if (sameUni) score += 25;
    if (sameCollege) score += 22;
    score += sharedCircles.length * 10;

    const parts: string[] = [];
    if (sameUni) parts.push("Makerere");
    if (person.college) parts.push(person.college);
    else if (sharedCircles.length > 0) parts.push("Shared circle");

    candidates.push({
      id: person.id,
      name: person.name,
      photoKey: person.photoKey,
      universityLabel: "Makerere University",
      collegeLabel: person.college || "",
      headline: person.headline,
      sharedReason: parts.slice(0, 2).join(" · ") || "Campus peer",
      score,
      isRealUser: false,
      offersFinancial: person.offers.includes("financial"),
    });
  }

  return candidates
    .sort((a, b) => b.score - a.score || Number(b.isRealUser) - Number(a.isRealUser))
    .slice(0, maxResults);
}
