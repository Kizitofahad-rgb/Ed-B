import { useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Camera,
  Check,
  EyeOff,
  GraduationCap,
  Handshake,
  Loader2,
  LogIn,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { EdBridgeMonogram } from "@/components/edbridge/BrandMark";
import { UserAvatar } from "@/components/edbridge/pieces";
import { Button } from "@/components/ui/button";
import { compressAvatarToDataUrl } from "@/lib/edbridge/imageUpload";
import { useEdBridge, type DemoRole } from "@/lib/edbridge/store";
import {
  COURSES_BY_FIELD,
  EDUCATION_LEVELS,
  STUDY_FIELD_LABEL,
  UGANDA_UNIVERSITIES,
  findUniversity,
  getYearOptionsForLevel,
  inferStudyFieldFromCourse,
  normalizeCourseKey,
  type StudyFieldKey,
} from "@/lib/edbridge/ugandaUniversities";
import { cn } from "@/lib/utils";

const ROLE_OPTIONS: {
  id: DemoRole;
  title: string;
  hint: string;
  icon: typeof GraduationCap;
}[] = [
  {
    id: "student",
    title: "Student",
    hint: "Connect with classmates, discover scholarships, request quiet support, or share your venture.",
    icon: GraduationCap,
  },
  {
    id: "supporter",
    title: "Alumni / Supporter",
    hint: "Back verified student needs, patronize student businesses, and lift peers from your campus.",
    icon: Handshake,
  },
  {
    id: "community",
    title: "Mentor",
    hint: "Guide students with career advice, CV reviews, or equipment loans.",
    icon: Users,
  },
  {
    id: "organization",
    title: "Partner Desk",
    hint: "Publish transparent opportunities and coordinate consented student referrals.",
    icon: Building2,
  },
];

type ScreenKey =
  "role" | "university" | "faculty" | "level" | "course" | "year" | "identity" | "privacy";

const SCREENS: ScreenKey[] = [
  "role",
  "university",
  "faculty",
  "level",
  "course",
  "year",
  "identity",
  "privacy",
];

function slugifyId(val: string): string {
  return val
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32);
}

function defaultRoleFromCloud(r?: string): DemoRole {
  if (r === "alumni" || r === "supporter") return "supporter";
  if (r === "mentor") return "community";
  if (r === "organization") return "organization";
  return "student";
}

export interface ProfileOnboardingFlowProps {
  mode: "page" | "modal";
  onCompleted?: () => void;
  onDismiss?: () => void;
}

export function ProfileOnboardingFlow({
  mode,
  onCompleted,
  onDismiss,
}: ProfileOnboardingFlowProps) {
  const prefersReduced = useReducedMotion();
  const { authUser, cloudProfile, completeOnboarding, signInWithGoogle, authError } = useEdBridge();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [idx, setIdx] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Answers initialized strictly from REAL auth/cloud state (never fake fallbacks)
  const [role, setRole] = useState<DemoRole>(() => defaultRoleFromCloud(cloudProfile?.role));
  const [uniQuery, setUniQuery] = useState("");
  const [universityId, setUniversityId] = useState(cloudProfile?.universityId ?? "");
  const [customUniName, setCustomUniName] = useState(
    cloudProfile?.universityId === "other-ug" ? (cloudProfile?.universityName ?? "") : "",
  );
  const [facultyId, setFacultyId] = useState("");
  const [customFacultyName, setCustomFacultyName] = useState("");
  const [educationLevel, setEducationLevel] = useState(cloudProfile?.educationLevel ?? "");
  const [courseQuery, setCourseQuery] = useState("");
  const [selectedCourse, setSelectedCourse] = useState(cloudProfile?.course ?? "");
  const [useCustomCourse, setUseCustomCourse] = useState(false);
  const [customCourseText, setCustomCourseText] = useState("");
  const [year, setYear] = useState(cloudProfile?.year ?? "");

  const [displayName, setDisplayName] = useState(
    cloudProfile?.displayName || authUser?.displayName || "",
  );
  const [username, setUsername] = useState(cloudProfile?.username ?? "");
  const [bio, setBio] = useState(cloudProfile?.bio ?? "");
  const [avatarDataUrl, setAvatarDataUrl] = useState<string | undefined>(
    cloudProfile?.avatarDataUrl || undefined,
  );
  const [useGooglePhoto, setUseGooglePhoto] = useState(
    !cloudProfile?.avatarDataUrl && Boolean(authUser?.photoURL),
  );
  const [defaultShielded, setDefaultShielded] = useState(true);
  const [consentAccepted, setConsentAccepted] = useState(false);

  const activeScreen = SCREENS[idx];
  const progressPct = Math.round(((idx + 1) / SCREENS.length) * 100);

  const selectedUni = useMemo(() => findUniversity(universityId), [universityId]);
  const resolvedUniName =
    universityId === "other-ug"
      ? customUniName.trim() || "Other Institution"
      : (selectedUni?.name ?? "");
  const resolvedUniShort =
    universityId === "other-ug"
      ? customUniName.trim() || "Uganda Campus"
      : (selectedUni?.shortName ?? "");

  const filteredUniversities = useMemo(() => {
    const q = uniQuery.trim().toLowerCase();
    if (!q) return UGANDA_UNIVERSITIES;
    return UGANDA_UNIVERSITIES.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.shortName.toLowerCase().includes(q) ||
        u.city.toLowerCase().includes(q) ||
        u.category.toLowerCase().includes(q),
    );
  }, [uniQuery]);

  const selectedFaculty = useMemo(() => {
    if (!selectedUni) return undefined;
    return selectedUni.faculties.find((f) => f.id === facultyId);
  }, [selectedUni, facultyId]);

  const resolvedFacultyName =
    facultyId === "__other__"
      ? customFacultyName.trim() || "General Studies"
      : (selectedFaculty?.name ?? cloudProfile?.college ?? "");
  const resolvedFacultyShort =
    facultyId === "__other__"
      ? customFacultyName.trim() || "General"
      : (selectedFaculty?.shortName ?? resolvedFacultyName);

  const activeFieldKey: StudyFieldKey = useMemo(() => {
    if (selectedFaculty) return selectedFaculty.field;
    if (useCustomCourse && customCourseText.trim()) {
      return inferStudyFieldFromCourse(customCourseText, "general");
    }
    if (selectedCourse) return inferStudyFieldFromCourse(selectedCourse, "general");
    return "general";
  }, [selectedFaculty, useCustomCourse, customCourseText, selectedCourse]);

  const availableCourses = useMemo(() => {
    const base = COURSES_BY_FIELD[activeFieldKey] ?? COURSES_BY_FIELD.general;
    const extra = activeFieldKey === "general" ? Object.values(COURSES_BY_FIELD).flat() : [];
    const merged = Array.from(new Set([...base, ...extra]));
    const q = courseQuery.trim().toLowerCase();
    if (!q) return merged.slice(0, 18);
    return merged.filter((c) => c.toLowerCase().includes(q)).slice(0, 20);
  }, [activeFieldKey, courseQuery]);

  const resolvedCourse = useCustomCourse ? customCourseText.trim() : selectedCourse.trim();
  const normalizedCourseKey = resolvedCourse ? normalizeCourseKey(resolvedCourse) : "";
  const inferredField = resolvedCourse
    ? inferStudyFieldFromCourse(resolvedCourse, activeFieldKey)
    : activeFieldKey;
  const yearOptions = useMemo(() => getYearOptionsForLevel(educationLevel), [educationLevel]);

  const previewAvatarUrl = avatarDataUrl || (useGooglePhoto ? authUser?.photoURL : undefined);

  const goTo = (nextIdx: number) => {
    setError(null);
    setDirection(nextIdx > idx ? 1 : -1);
    setIdx(Math.max(0, Math.min(SCREENS.length - 1, nextIdx)));
  };

  const handlePhotoPick = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setUploadingPhoto(true);
    try {
      const dataUrl = await compressAvatarToDataUrl(file);
      setAvatarDataUrl(dataUrl);
      setUseGooglePhoto(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not process photo.");
    } finally {
      setUploadingPhoto(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const buildCircles = (): string[] => {
    const circles: string[] = [];
    if (universityId && universityId !== "other-ug") circles.push(universityId);
    if (universityId === "makerere" && selectedFaculty?.id) {
      circles.push(selectedFaculty.id);
    } else if (selectedFaculty?.id && selectedFaculty.id !== "__other__") {
      circles.push(slugifyId(`${universityId}-${selectedFaculty.id}`));
    }
    if (inferredField && inferredField !== "general") {
      circles.push(`field-${inferredField}`);
    }
    if (role === "supporter" && !circles.includes("mak-alumni") && universityId === "makerere") {
      circles.push("mak-alumni");
    }
    return Array.from(new Set(circles.filter(Boolean))).slice(0, 12);
  };

  const handleNext = async () => {
    setError(null);

    if (activeScreen === "university") {
      if (!universityId) {
        setError("Pick your university or choose Other to continue.");
        return;
      }
      if (universityId === "other-ug" && customUniName.trim().length < 2) {
        setError("Type the name of your university or institute.");
        return;
      }
    }

    if (activeScreen === "faculty") {
      if (!facultyId) {
        setError("Select your college, school, or faculty.");
        return;
      }
      if (facultyId === "__other__" && customFacultyName.trim().length < 2) {
        setError("Enter your faculty, school, or department.");
        return;
      }
    }

    if (activeScreen === "level" && !educationLevel) {
      setError("Pick your current study level.");
      return;
    }

    if (activeScreen === "course" && !resolvedCourse) {
      setError("Select your course or choose Other to type it manually.");
      return;
    }

    if (activeScreen === "year" && !year) {
      setError("Pick your year or stage.");
      return;
    }

    if (activeScreen === "identity" && displayName.trim().length < 2) {
      setError("Please add your display name.");
      return;
    }

    if (activeScreen !== "privacy") {
      goTo(idx + 1);
      return;
    }

    if (!consentAccepted) {
      setError("Tick the consent box to confirm you understand how your profile is used.");
      return;
    }

    setSaving(true);
    try {
      const cleanUsername = username
        .toLowerCase()
        .replace(/^@+/, "")
        .replace(/[^a-z0-9._]/g, "")
        .slice(0, 32);

      const saved = await completeOnboarding({
        name: displayName.trim(),
        username: cleanUsername,
        bio: bio.trim().slice(0, 240),
        avatarDataUrl: avatarDataUrl ?? (useGooglePhoto ? undefined : ""),
        role,
        universityId,
        universityName: resolvedUniShort || resolvedUniName,
        college: resolvedFacultyShort || resolvedFacultyName,
        educationLevel,
        course: resolvedCourse,
        courseNormalized: normalizedCourseKey,
        studyField: inferredField,
        year,
        communities: buildCircles(),
        defaultShielded,
      });

      if (saved) {
        toast.success("Your real campus profile is live.");
      } else {
        toast.message("Saved locally — sign in with a verified email to sync across devices.");
      }
      onCompleted?.();
    } catch {
      setError("Could not save right now. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const slideVariants = {
    enter: (dir: number) =>
      prefersReduced ? { opacity: 0 } : { opacity: 0, x: dir > 0 ? 36 : -36 },
    center: prefersReduced ? { opacity: 1 } : { opacity: 1, x: 0 },
    exit: (dir: number) =>
      prefersReduced ? { opacity: 0 } : { opacity: 0, x: dir > 0 ? -36 : 36 },
  };

  return (
    <div
      className={cn(
        "relative flex flex-col overflow-hidden bg-[#FAF8F5] text-[#1A1715]",
        mode === "modal"
          ? "min-h-[100dvh] w-full sm:min-h-[620px] sm:max-h-[90vh] sm:rounded-[32px] sm:border sm:border-[#E8E1D9] sm:shadow-[0_32px_90px_-24px_rgba(26,23,21,0.28)]"
          : "min-h-[calc(100dvh-4rem)] w-full",
      )}
    >
      {/* Subtle sunlit Claude orange aura */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full bg-[#EB6424]/16 blur-[90px]"
      />

      {/* Top chrome: Back, Brand mark, Skip — NO "Question X of Y" counter */}
      <div className="relative z-10 flex items-center justify-between gap-3 px-4 pt-4 sm:px-6 sm:pt-5">
        <button
          type="button"
          onClick={() => (idx > 0 ? goTo(idx - 1) : onDismiss?.())}
          aria-label={idx > 0 ? "Go back" : "Close"}
          className={cn(
            "inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#E8E1D9] bg-white text-[#1A1715] shadow-xs transition-colors hover:border-[#EB6424]/45 hover:bg-[#FFF6F0] cursor-pointer",
            idx === 0 && !onDismiss && "invisible",
          )}
        >
          <ArrowLeft className="h-4.5 w-4.5" />
        </button>

        <div className="flex items-center gap-2">
          <EdBridgeMonogram size={24} />
          <span className="font-display text-sm font-bold tracking-tight text-[#1A1715]">
            Ed-Bridge
          </span>
        </div>

        {onDismiss ? (
          <button
            type="button"
            onClick={onDismiss}
            className="inline-flex h-10 items-center gap-1 rounded-full px-3 text-xs font-semibold text-[#6B625A] transition-colors hover:bg-[#F3EFEA] hover:text-[#1A1715] cursor-pointer"
          >
            <span className="hidden sm:inline">Later</span>
            <X className="h-4 w-4" />
          </button>
        ) : (
          <div className="h-10 w-10" />
        )}
      </div>

      {/* Gliding Bright Orange Progress Ribbon — NO numeric counts */}
      <div className="relative z-10 px-4 pt-3 sm:px-6">
        <div className="h-[3px] w-full overflow-hidden rounded-full bg-[#E8E1D9]">
          <motion.div
            className="h-full rounded-full bg-[#EB6424] shadow-[0_0_12px_rgba(235,100,36,0.55)]"
            initial={false}
            animate={{ width: `${progressPct}%` }}
            transition={{ duration: prefersReduced ? 0 : 0.38, ease: [0.22, 1, 0.36, 1] }}
          />
        </div>
      </div>

      {/* Center Single-Question Canvas */}
      <div className="relative z-10 mx-auto flex w-full max-w-lg flex-1 flex-col justify-between px-5 py-6 sm:px-7 sm:py-7">
        <div className="flex-1 overflow-y-auto pr-0.5">
          {!authUser && idx === 0 ? (
            <div className="mb-5 rounded-2xl border border-[#EB6424]/25 bg-[#FFF6F0] p-3.5 text-left">
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <p className="min-w-0 flex-1 text-xs leading-relaxed text-[#4F4740]">
                  New here? Sign in with Google to create your real account and save your campus
                  profile across devices.
                </p>
                <Button
                  type="button"
                  size="sm"
                  onClick={async () => {
                    const ok = await signInWithGoogle();
                    if (ok) toast.success("Account connected with Google.");
                  }}
                  className="min-h-9 shrink-0 rounded-full px-3.5 text-xs font-bold"
                >
                  <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                  Continue with Google
                </Button>
              </div>
              {authError ? (
                <p className="mt-2 text-xs leading-relaxed text-destructive">{authError}</p>
              ) : null}
            </div>
          ) : null}
          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={activeScreen}
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: prefersReduced ? 0 : 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-5"
            >
              {/* SCREEN 1: ROLE */}
              {activeScreen === "role" && (
                <div className="space-y-5">
                  <div className="space-y-1.5">
                    <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#1A1715] sm:text-3xl">
                      How are you showing up on Ed-Bridge?
                    </h1>
                    <p className="text-sm text-[#6B625A]">
                      This shapes the peers, scholarships, and support circles you see first.
                    </p>
                  </div>

                  <div className="space-y-2.5">
                    {ROLE_OPTIONS.map((opt) => {
                      const Icon = opt.icon;
                      const active = role === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            setRole(opt.id);
                            setError(null);
                          }}
                          className={cn(
                            "flex w-full items-start gap-3.5 rounded-2xl border p-4 text-left transition-all cursor-pointer",
                            active
                              ? "border-[#EB6424] bg-[#FFF4EC] shadow-[0_8px_24px_-12px_rgba(235,100,36,0.45)]"
                              : "border-[#E8E1D9] bg-white hover:border-[#D9C7BA] hover:bg-[#FFFBF7]",
                          )}
                        >
                          <span
                            className={cn(
                              "mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors",
                              active ? "bg-[#EB6424] text-white" : "bg-[#FFF1E7] text-[#EB6424]",
                            )}
                          >
                            <Icon className="h-5 w-5" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-sm font-bold text-[#1A1715]">
                              {opt.title}
                            </span>
                            <span className="mt-0.5 block text-xs leading-relaxed text-[#6B625A]">
                              {opt.hint}
                            </span>
                          </span>
                          <span
                            className={cn(
                              "mt-2 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border",
                              active
                                ? "border-[#EB6424] bg-[#EB6424] text-white"
                                : "border-[#D5C9BE] bg-white",
                            )}
                          >
                            {active ? <Check className="h-3 w-3 stroke-[3]" /> : null}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* SCREEN 2: UNIVERSITY */}
              {activeScreen === "university" && (
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#1A1715] sm:text-3xl">
                      Which university are you part of?
                    </h1>
                    <p className="text-sm text-[#6B625A]">
                      Search accredited universities across Uganda so we place you in the right
                      campus network.
                    </p>
                  </div>

                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8C8076]" />
                    <input
                      type="text"
                      value={uniQuery}
                      onChange={(e) => setUniQuery(e.target.value)}
                      placeholder="Search Makerere, Kyambogo, MUBS, MUST, UCU…"
                      className="h-12 w-full rounded-2xl border border-[#DED5CB] bg-white pl-10 pr-4 text-sm text-[#1A1715] placeholder:text-[#8C8076] focus:border-[#EB6424] focus:outline-none"
                    />
                  </div>

                  <div className="max-h-[290px] space-y-2 overflow-y-auto pr-1">
                    {filteredUniversities.map((uni) => {
                      const active = universityId === uni.id;
                      return (
                        <button
                          key={uni.id}
                          type="button"
                          onClick={() => {
                            setUniversityId(uni.id);
                            setFacultyId("");
                            setError(null);
                          }}
                          className={cn(
                            "flex w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left transition-all cursor-pointer",
                            active
                              ? "border-[#EB6424] bg-[#FFF4EC]"
                              : "border-[#E8E1D9] bg-white hover:border-[#D9C7BA] hover:bg-[#FFFBF7]",
                          )}
                        >
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-bold text-[#1A1715]">{uni.name}</p>
                            <p className="text-[11px] text-[#6B625A]">
                              {uni.category} · {uni.city}
                            </p>
                          </div>
                          {active ? (
                            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#EB6424] text-white">
                              <Check className="h-3 w-3 stroke-[3]" />
                            </span>
                          ) : null}
                        </button>
                      );
                    })}
                    {filteredUniversities.length === 0 ? (
                      <button
                        type="button"
                        onClick={() => {
                          setUniversityId("other-ug");
                          setCustomUniName(uniQuery.trim());
                          setFacultyId("");
                          setError(null);
                        }}
                        className="w-full rounded-2xl border border-dashed border-[#EB6424]/50 bg-[#FFF4EC] px-4 py-3.5 text-left text-xs text-[#C84B10] cursor-pointer"
                      >
                        Not listed? Tap to add <strong>&ldquo;{uniQuery.trim()}&rdquo;</strong>
                      </button>
                    ) : null}
                  </div>

                  {universityId === "other-ug" ? (
                    <input
                      type="text"
                      value={customUniName}
                      onChange={(e) => {
                        setCustomUniName(e.target.value);
                        setError(null);
                      }}
                      placeholder="Type your university or tertiary institute name"
                      className="h-12 w-full rounded-2xl border border-[#EB6424]/60 bg-white px-4 text-sm text-[#1A1715] placeholder:text-[#8C8076] focus:border-[#EB6424] focus:outline-none"
                    />
                  ) : null}
                </div>
              )}

              {/* SCREEN 3: COLLEGE / SCHOOL / FACULTY */}
              {activeScreen === "faculty" && (
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold text-[#C84B10]">
                      {resolvedUniShort || "Your campus"}
                    </p>
                    <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#1A1715] sm:text-3xl">
                      Which college, school, or faculty?
                    </h1>
                    <p className="text-sm text-[#6B625A]">
                      This automatically narrows your course list and peer circle.
                    </p>
                  </div>

                  <div className="max-h-[300px] space-y-2 overflow-y-auto pr-1">
                    {(selectedUni?.faculties ?? []).map((fac) => {
                      const active = facultyId === fac.id;
                      return (
                        <button
                          key={fac.id}
                          type="button"
                          onClick={() => {
                            setFacultyId(fac.id);
                            setSelectedCourse("");
                            setUseCustomCourse(false);
                            setError(null);
                          }}
                          className={cn(
                            "flex w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left transition-all cursor-pointer",
                            active
                              ? "border-[#EB6424] bg-[#FFF4EC]"
                              : "border-[#E8E1D9] bg-white hover:border-[#D9C7BA] hover:bg-[#FFFBF7]",
                          )}
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold text-[#1A1715]">{fac.name}</p>
                            <p className="text-[11px] text-[#6B625A]">
                              {STUDY_FIELD_LABEL[fac.field]}
                            </p>
                          </div>
                          {active ? (
                            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#EB6424] text-white">
                              <Check className="h-3 w-3 stroke-[3]" />
                            </span>
                          ) : null}
                        </button>
                      );
                    })}

                    <button
                      type="button"
                      onClick={() => {
                        setFacultyId("__other__");
                        setError(null);
                      }}
                      className={cn(
                        "flex w-full items-center justify-between gap-3 rounded-2xl border border-dashed px-4 py-3 text-left text-sm transition-all cursor-pointer",
                        facultyId === "__other__"
                          ? "border-[#EB6424] bg-[#FFF4EC] text-[#C84B10]"
                          : "border-[#D5C9BE] bg-white/70 text-[#5C534B] hover:border-[#EB6424]/50",
                      )}
                    >
                      <span>Other school / faculty (type manually)</span>
                    </button>
                  </div>

                  {facultyId === "__other__" ? (
                    <input
                      type="text"
                      value={customFacultyName}
                      onChange={(e) => {
                        setCustomFacultyName(e.target.value);
                        setError(null);
                      }}
                      placeholder="e.g., School of Aviation or Department of Music"
                      className="h-12 w-full rounded-2xl border border-[#EB6424]/60 bg-white px-4 text-sm text-[#1A1715] placeholder:text-[#8C8076] focus:border-[#EB6424] focus:outline-none"
                    />
                  ) : null}
                </div>
              )}

              {/* SCREEN 4: EDUCATION LEVEL */}
              {activeScreen === "level" && (
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#1A1715] sm:text-3xl">
                      What level are you currently in?
                    </h1>
                    <p className="text-sm text-[#6B625A]">
                      Helps match bursaries, internships, and mentorship tailored to your stage.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {EDUCATION_LEVELS.map((lvl) => {
                      const active = educationLevel === lvl.id;
                      return (
                        <button
                          key={lvl.id}
                          type="button"
                          onClick={() => {
                            setEducationLevel(lvl.id);
                            setYear("");
                            setError(null);
                          }}
                          className={cn(
                            "flex flex-col items-start rounded-2xl border px-4 py-3.5 text-left transition-all cursor-pointer",
                            active
                              ? "border-[#EB6424] bg-[#FFF4EC] shadow-[0_6px_20px_-10px_rgba(235,100,36,0.45)]"
                              : "border-[#E8E1D9] bg-white hover:border-[#D9C7BA] hover:bg-[#FFFBF7]",
                          )}
                        >
                          <span className="text-sm font-bold text-[#1A1715]">{lvl.label}</span>
                          <span className="mt-0.5 text-[11px] text-[#6B625A]">{lvl.hint}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* SCREEN 5: COURSE / PROGRAMME */}
              {activeScreen === "course" && (
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold text-[#C84B10]">
                      {resolvedFacultyShort} · {STUDY_FIELD_LABEL[activeFieldKey]}
                    </p>
                    <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#1A1715] sm:text-3xl">
                      What course are you studying?
                    </h1>
                    <p className="text-sm text-[#6B625A]">
                      Pick from the list or enter your own — we still connect you with peers in your
                      field.
                    </p>
                  </div>

                  {!useCustomCourse ? (
                    <>
                      <div className="relative">
                        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8C8076]" />
                        <input
                          type="text"
                          value={courseQuery}
                          onChange={(e) => setCourseQuery(e.target.value)}
                          placeholder="Search courses (e.g., Computer Science, Nursing, LLB…)"
                          className="h-12 w-full rounded-2xl border border-[#DED5CB] bg-white pl-10 pr-4 text-sm text-[#1A1715] placeholder:text-[#8C8076] focus:border-[#EB6424] focus:outline-none"
                        />
                      </div>

                      <div className="flex max-h-[225px] flex-wrap gap-2 overflow-y-auto pr-1">
                        {availableCourses.map((courseName) => {
                          const active = selectedCourse === courseName;
                          return (
                            <button
                              key={courseName}
                              type="button"
                              onClick={() => {
                                setSelectedCourse(courseName);
                                setError(null);
                              }}
                              className={cn(
                                "rounded-full border px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer",
                                active
                                  ? "border-[#EB6424] bg-[#EB6424] text-white shadow-[0_6px_18px_-6px_rgba(235,100,36,0.55)]"
                                  : "border-[#E8E1D9] bg-white text-[#1A1715] hover:border-[#EB6424]/45 hover:bg-[#FFF6F0]",
                              )}
                            >
                              {courseName}
                            </button>
                          );
                        })}
                      </div>
                    </>
                  ) : (
                    <div className="space-y-3">
                      <input
                        type="text"
                        value={customCourseText}
                        onChange={(e) => {
                          setCustomCourseText(e.target.value);
                          setError(null);
                        }}
                        placeholder="Type your exact course (e.g., BSc Cyber Forensics)"
                        autoFocus
                        className="h-12 w-full rounded-2xl border border-[#EB6424]/60 bg-white px-4 text-sm text-[#1A1715] placeholder:text-[#8C8076] focus:border-[#EB6424] focus:outline-none"
                      />
                      {customCourseText.trim().length > 2 ? (
                        <div className="flex items-start gap-2 rounded-2xl border border-[#EB6424]/25 bg-[#FFF4EC] p-3 text-xs text-[#5C534B]">
                          <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#EB6424]" />
                          <span>
                            Peers typing similar titles will match with you inside{" "}
                            <strong className="text-[#C84B10]">
                              {STUDY_FIELD_LABEL[inferredField]}
                            </strong>{" "}
                            <span className="text-[#8C8076]">({normalizedCourseKey})</span>
                          </span>
                        </div>
                      ) : null}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setUseCustomCourse((prev) => {
                        const next = !prev;
                        if (next && courseQuery.trim()) setCustomCourseText(courseQuery.trim());
                        return next;
                      });
                      setError(null);
                    }}
                    className="inline-flex min-h-10 items-center text-xs font-semibold text-[#C84B10] hover:underline cursor-pointer"
                  >
                    {useCustomCourse
                      ? "← Back to course list"
                      : "Other — my course isn't listed, let me type it"}
                  </button>
                </div>
              )}

              {/* SCREEN 6: YEAR + LIVE NETWORK PREVIEW */}
              {activeScreen === "year" && (
                <div className="space-y-5">
                  <div className="space-y-1.5">
                    <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#1A1715] sm:text-3xl">
                      {educationLevel === "Alumni"
                        ? "When did you graduate?"
                        : "Which year are you in?"}
                    </h1>
                    <p className="text-sm text-[#6B625A]">
                      Almost done — here is the campus network forming around you.
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2.5">
                    {yearOptions.map((yr) => {
                      const active = year === yr;
                      return (
                        <button
                          key={yr}
                          type="button"
                          onClick={() => {
                            setYear(yr);
                            setError(null);
                          }}
                          className={cn(
                            "min-h-11 rounded-full border px-5 text-sm font-bold transition-all cursor-pointer",
                            active
                              ? "border-[#EB6424] bg-[#EB6424] text-white shadow-[0_8px_20px_-6px_rgba(235,100,36,0.55)]"
                              : "border-[#E8E1D9] bg-white text-[#1A1715] hover:border-[#EB6424]/45 hover:bg-[#FFF6F0]",
                          )}
                        >
                          {yr}
                        </button>
                      );
                    })}
                  </div>

                  {/* Live Academic Network Sieve Preview */}
                  <div className="rounded-3xl border border-[#EB6424]/25 bg-gradient-to-br from-[#FFF8F3] via-[#FFF1E7] to-[#FCE5D6] p-4 shadow-xs">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#C84B10]">
                      Your network circle preview
                    </p>
                    <div className="mt-2.5 space-y-1.5 text-sm">
                      <p className="font-bold text-[#1A1715]">{resolvedUniName}</p>
                      <p className="text-xs text-[#5C534B]">
                        {resolvedFacultyName} · {STUDY_FIELD_LABEL[inferredField]}
                      </p>
                      <p className="text-xs text-[#6B625A]">
                        {educationLevel}
                        {resolvedCourse ? ` · ${resolvedCourse}` : ""}
                        {year ? ` · ${year}` : ""}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* SCREEN 7: PHOTO, @USERNAME & BIO */}
              {activeScreen === "identity" && (
                <div className="space-y-5">
                  <div className="space-y-1.5">
                    <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#1A1715] sm:text-3xl">
                      Add your face &amp; voice
                    </h1>
                    <p className="text-sm text-[#6B625A]">
                      Upload a profile photo and quick bio. Remember — support requests still hide
                      your identity whenever you choose Private.
                    </p>
                  </div>

                  {/* Avatar upload ring */}
                  <div className="flex flex-col items-center gap-3">
                    <div className="relative">
                      <div className="rounded-full p-1 ring-2 ring-[#EB6424]/50 shadow-[0_10px_28px_-10px_rgba(235,100,36,0.48)]">
                        <UserAvatar
                          name={displayName || "Student"}
                          size={88}
                          photoUrl={previewAvatarUrl ?? null}
                        />
                      </div>
                      <button
                        type="button"
                        disabled={uploadingPhoto}
                        onClick={() => fileInputRef.current?.click()}
                        aria-label="Upload profile photo"
                        className="absolute bottom-0 right-0 flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#FAF8F5] bg-[#EB6424] text-white shadow-md transition-transform hover:scale-105 cursor-pointer"
                      >
                        {uploadingPhoto ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Camera className="h-4 w-4" />
                        )}
                      </button>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={(e) => void handlePhotoPick(e.target.files?.[0])}
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="font-semibold text-[#C84B10] hover:underline cursor-pointer"
                      >
                        {previewAvatarUrl ? "Change photo" : "Upload photo"}
                      </button>
                      {authUser?.photoURL && avatarDataUrl ? (
                        <button
                          type="button"
                          onClick={() => {
                            setAvatarDataUrl(undefined);
                            setUseGooglePhoto(true);
                          }}
                          className="text-[#6B625A] hover:text-[#1A1715] cursor-pointer"
                        >
                          · Use Google photo
                        </button>
                      ) : null}
                      {previewAvatarUrl ? (
                        <button
                          type="button"
                          onClick={() => {
                            setAvatarDataUrl(undefined);
                            setUseGooglePhoto(false);
                          }}
                          className="inline-flex items-center gap-1 text-[#6B625A] hover:text-[#B91C1C] cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" /> Remove
                        </button>
                      ) : null}
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#5C534B]">
                        Display name
                      </label>
                      <input
                        type="text"
                        value={displayName}
                        onChange={(e) => {
                          setDisplayName(e.target.value);
                          setError(null);
                        }}
                        placeholder="Your real name"
                        maxLength={80}
                        className="h-11 w-full rounded-xl border border-[#DED5CB] bg-white px-3.5 text-sm text-[#1A1715] placeholder:text-[#8C8076] focus:border-[#EB6424] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#5C534B]">
                        Username (optional)
                      </label>
                      <div className="relative">
                        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-[#8C8076]">
                          @
                        </span>
                        <input
                          type="text"
                          value={username}
                          onChange={(e) =>
                            setUsername(
                              e.target.value
                                .toLowerCase()
                                .replace(/^@+/, "")
                                .replace(/[^a-z0-9._]/g, ""),
                            )
                          }
                          placeholder="e.g., amina.dev"
                          maxLength={32}
                          className="h-11 w-full rounded-xl border border-[#DED5CB] bg-white pl-8 pr-3.5 text-sm text-[#1A1715] placeholder:text-[#8C8076] focus:border-[#EB6424] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 flex items-center justify-between text-xs font-semibold text-[#5C534B]">
                        <span>Short bio (optional)</span>
                        <span className="font-normal text-[#8C8076]">{bio.length}/160</span>
                      </label>
                      <textarea
                        rows={2}
                        value={bio}
                        onChange={(e) => setBio(e.target.value.slice(0, 160))}
                        placeholder="What are you building, studying, or hoping to connect over?"
                        className="w-full rounded-xl border border-[#DED5CB] bg-white p-3 text-sm text-[#1A1715] placeholder:text-[#8C8076] focus:border-[#EB6424] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* SCREEN 8: PRIVACY & CONSENT */}
              {activeScreen === "privacy" && (
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#1A1715] sm:text-3xl">
                      Your privacy comes first
                    </h1>
                    <p className="text-sm text-[#6B625A]">
                      Review what is saved and how your dignity stays protected.
                    </p>
                  </div>

                  {/* Final mini profile card preview */}
                  <div className="flex items-center gap-3.5 rounded-2xl border border-[#E8E1D9] bg-white p-3.5 shadow-xs">
                    <UserAvatar
                      name={displayName || "Student"}
                      size={48}
                      photoUrl={previewAvatarUrl ?? null}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-[#1A1715]">
                        {displayName || "Your Name"}
                        {username ? (
                          <span className="ml-1.5 text-xs font-normal text-[#8C8076]">
                            @{username}
                          </span>
                        ) : null}
                      </p>
                      <p className="truncate text-xs font-semibold text-[#C84B10]">
                        {resolvedCourse || educationLevel || "Student"} · {resolvedUniShort}
                      </p>
                      <p className="truncate text-[11px] text-[#6B625A]">
                        {resolvedFacultyShort}
                        {year ? ` · ${year}` : ""}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2 rounded-2xl border border-[#E8E1D9] bg-white p-4 text-xs leading-relaxed text-[#5C534B]">
                    <p>
                      <strong className="text-[#1A1715]">What we save:</strong> your name,
                      university, college/school, level, course, year, bio, and profile photo. Your
                      email stays strictly private.
                    </p>
                    <p>
                      <strong className="text-[#1A1715]">Why:</strong> to connect you with relevant
                      peers, scholarships, and verified campus circles.
                    </p>
                    <p>
                      <strong className="text-[#1A1715]">No guarantees:</strong> joining or applying
                      is voluntary and never guarantees financial aid.
                    </p>
                  </div>

                  <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-[#E8E1D9] bg-white p-3.5">
                    <span className="flex items-center gap-2.5 text-xs">
                      <EyeOff className="h-4.5 w-4.5 shrink-0 text-[#EB6424]" />
                      <span>
                        <strong className="block text-[#1A1715]">
                          Keep support requests private by default
                        </strong>
                        <span className="text-[#6B625A]">
                          Shows the Ed-Bridge logo instead of your photo and hides your name
                        </span>
                      </span>
                    </span>
                    <input
                      type="checkbox"
                      checked={defaultShielded}
                      onChange={(e) => setDefaultShielded(e.target.checked)}
                      className="h-5 w-5 shrink-0 accent-[#EB6424]"
                    />
                  </label>

                  <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-[#EB6424]/35 bg-[#FFF4EC] p-3.5 text-xs">
                    <input
                      type="checkbox"
                      checked={consentAccepted}
                      onChange={(e) => {
                        setConsentAccepted(e.target.checked);
                        setError(null);
                      }}
                      className="mt-0.5 h-5 w-5 shrink-0 accent-[#EB6424]"
                    />
                    <span className="leading-relaxed text-[#5C534B]">
                      <ShieldCheck className="mr-1 inline h-4 w-4 text-[#EB6424]" />
                      <strong className="text-[#1A1715]">I agree:</strong> my participation is
                      voluntary, I understand what is stored and who sees it, and joining does not
                      guarantee aid.
                    </span>
                  </label>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="pt-5">
          {error ? (
            <p className="mb-3 rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-xs font-medium text-[#B91C1C]">
              {error}
            </p>
          ) : null}

          <Button
            type="button"
            disabled={saving}
            onClick={() => void handleNext()}
            className="btn-glow-green h-12 w-full rounded-full text-sm font-extrabold text-white"
          >
            {saving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving profile…
              </>
            ) : activeScreen === "privacy" ? (
              <>
                Enter Ed-Bridge
                <Sparkles className="ml-1.5 h-4 w-4" />
              </>
            ) : (
              <>
                Next
                <ArrowRight className="ml-1.5 h-4 w-4" />
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}

export function ProfileOnboardingModal({
  open,
  onOpenChange,
  onCompleted,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCompleted?: () => void;
}) {
  if (!open) return null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Complete your Ed-Bridge profile"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A1715]/45 backdrop-blur-md sm:p-4"
    >
      <div className="w-full sm:max-w-xl">
        <ProfileOnboardingFlow
          mode="modal"
          onDismiss={() => onOpenChange(false)}
          onCompleted={() => {
            onOpenChange(false);
            onCompleted?.();
          }}
        />
      </div>
    </div>
  );
}
