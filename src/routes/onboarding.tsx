import { useMemo, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  Building2,
  Check,
  EyeOff,
  GraduationCap,
  Handshake,
  ShieldCheck,
  Users,
} from "lucide-react";
import { AppShell } from "@/components/edbridge/AppShell";
import { Button } from "@/components/ui/button";
import { communities, displayPartnerName } from "@/lib/edbridge/data";
import { useEdBridge, type DemoRole } from "@/lib/edbridge/store";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export const Route = createFileRoute("/onboarding")({
  head: () => ({
    meta: [{ title: "Quick Join — Ed-Bridge" }],
  }),
  component: OnboardingScreen,
});

const ROLE_CHOICES: {
  id: DemoRole;
  title: string;
  hint: string;
  icon: typeof GraduationCap;
}[] = [
  {
    id: "student",
    title: "Student",
    hint: "Find scholarships, request quiet peer support, or promote a student business.",
    icon: GraduationCap,
  },
  {
    id: "supporter",
    title: "Alumni / Supporter",
    hint: "Back verified student needs, follow student businesses, or sponsor gifts.",
    icon: Handshake,
  },
  {
    id: "community",
    title: "Mentor",
    hint: "Offer career guidance, CV reviews, or lend academic tools.",
    icon: Users,
  },
  {
    id: "organization",
    title: "Partner Desk",
    hint: "Coordinate consented student referrals and clear opportunity listings.",
    icon: Building2,
  },
];

const COLLEGES = [
  { id: "cocis", code: "CoCIS", label: "Computing & IS (CoCIS)" },
  { id: "cedat", code: "CEDAT", label: "Engineering & Design (CEDAT)" },
  { id: "chuss", code: "CHUSS", label: "Humanities & Social Sci (CHUSS)" },
  { id: "caes", code: "CAES", label: "Agriculture & Env (CAES)" },
  { id: "conas", code: "CONAS", label: "Natural Sciences (CONAS)" },
  { id: "cobams", code: "COBAMS", label: "Business & Management (COBAMS)" },
  { id: "chs", code: "CHS", label: "Health Sciences (CHS)" },
  { id: "alumni", code: "Alumni", label: "Alumni / External Partner" },
] as const;

const YEARS = ["Year 1", "Year 2", "Year 3", "Year 4+", "Graduate / Staff"] as const;

function OnboardingScreen() {
  const navigate = useNavigate();
  const { completeOnboarding } = useEdBridge();

  const [step, setStep] = useState(0);
  const [selectedRole, setSelectedRole] = useState<DemoRole>("student");
  const [collegeId, setCollegeId] = useState<string>("cocis");
  const [year, setYear] = useState<string>("Year 2");
  const [selectedCircles, setSelectedCircles] = useState<string[]>(["cocis", "cs"]);
  const [defaultShielded, setDefaultShielded] = useState(true);
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const suggestedCircles = useMemo(() => {
    return communities.filter((c) => c.kind !== "organization" || c.id === "mak-alumni");
  }, []);

  const toggleCircle = (id: string) => {
    setSelectedCircles((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleSelectCollege = (id: string, code: string) => {
    setCollegeId(id);
    if (communities.some((c) => c.id === id) && !selectedCircles.includes(id)) {
      setSelectedCircles((prev) => [id, ...prev]);
    }
    if (code === "Alumni" && !selectedCircles.includes("mak-alumni")) {
      setSelectedCircles((prev) => ["mak-alumni", ...prev]);
    }
    setError(null);
  };

  const handleNext = () => {
    if (step === 3 && !consentAccepted) {
      setError("Tick the consent box to confirm you understand how your data is used.");
      return;
    }
    setError(null);
    if (step < 3) {
      setStep((s) => s + 1);
      return;
    }

    const collegeObj = COLLEGES.find((c) => c.id === collegeId);
    completeOnboarding({
      role: selectedRole,
      institution: `Makerere University · ${collegeObj?.code ?? "CoCIS"}`,
      field: year,
      communities: selectedCircles,
      defaultShielded,
    });
    toast.success("You're in — welcome to your circle feed");
    navigate({ to: "/home" });
  };

  return (
    <AppShell>
      <div className="mx-auto flex w-full max-w-xl flex-col gap-4 px-4 py-6 sm:px-6 sm:py-8">
        {/* Progress indicator */}
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-primary">
              Quick Setup · Under 60 seconds
            </p>
            <h1 className="font-display text-2xl font-extrabold text-foreground">Join Ed-Bridge</h1>
          </div>
          <div className="flex items-center gap-1.5" aria-label={`Step ${step + 1} of 4`}>
            {[0, 1, 2, 3].map((dot) => (
              <span
                key={dot}
                className={cn(
                  "h-2.5 rounded-full transition-all",
                  dot === step
                    ? "w-7 bg-primary"
                    : dot < step
                      ? "w-2.5 bg-primary/60"
                      : "w-2.5 bg-border",
                )}
              />
            ))}
          </div>
        </div>

        <section className="rounded-3xl border border-border bg-card p-5 shadow-[var(--shadow-card)] sm:p-6">
          {step === 0 && (
            <div className="space-y-3">
              <p className="text-xs font-semibold text-primary">Question 1 of 4</p>
              <h2 className="font-display text-lg font-bold text-foreground">
                How are you joining today?
              </h2>
              <div className="space-y-2.5 pt-1">
                {ROLE_CHOICES.map((r) => {
                  const Icon = r.icon;
                  const active = selectedRole === r.id;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => {
                        setSelectedRole(r.id);
                        setError(null);
                      }}
                      className={cn(
                        "flex min-h-14 w-full items-start gap-3 rounded-2xl border p-3.5 text-left transition-colors",
                        active
                          ? "border-primary bg-[#E8F8EE] text-[#132B1F] dark:bg-[#183628] dark:text-[#CEF8A6]"
                          : "border-border bg-secondary/35 text-foreground hover:border-primary/40",
                      )}
                    >
                      <Icon className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold">{r.title}</p>
                        <p className="mt-0.5 text-xs opacity-85">{r.hint}</p>
                      </div>
                      <span
                        className={cn(
                          "mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border",
                          active
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-background",
                        )}
                      >
                        {active ? <Check className="h-3 w-3" /> : null}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <div>
                <p className="text-xs font-semibold text-primary">Question 2 of 4</p>
                <h2 className="font-display text-lg font-bold text-foreground">
                  Which Makerere college and year?
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Tap one college and one year so your feed shows relevant deadlines.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {COLLEGES.map((c) => {
                  const active = collegeId === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => handleSelectCollege(c.id, c.code)}
                      className={cn(
                        "min-h-12 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-colors",
                        active
                          ? "border-primary bg-primary/18 text-foreground"
                          : "border-border bg-secondary/30 text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {c.label}
                    </button>
                  );
                })}
              </div>

              <div>
                <p className="mb-2 text-xs font-bold text-foreground">Year / Stage</p>
                <div className="flex flex-wrap gap-2">
                  {YEARS.map((y) => {
                    const active = year === y;
                    return (
                      <button
                        key={y}
                        type="button"
                        onClick={() => setYear(y)}
                        className={cn(
                          "min-h-11 rounded-full border px-4 text-xs font-semibold transition-colors",
                          active
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-background text-foreground hover:bg-secondary",
                        )}
                      >
                        {y}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-3">
              <div>
                <p className="text-xs font-semibold text-primary">Question 3 of 4</p>
                <h2 className="font-display text-lg font-bold text-foreground">
                  Pick the circles you want to join
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Joining a circle is always your choice. Ed-Bridge never auto-assigns you from
                  religion or personal background.
                </p>
              </div>

              <div className="space-y-2">
                {suggestedCircles.map((c) => {
                  const checked = selectedCircles.includes(c.id);
                  const displayShort =
                    c.kind === "organization" ? displayPartnerName(c.id, c.short) : c.short;
                  return (
                    <label
                      key={c.id}
                      className={cn(
                        "flex min-h-13 cursor-pointer items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 transition-colors",
                        checked
                          ? "border-primary bg-[#E8F8EE]/70 dark:bg-[#183628]/70"
                          : "border-border bg-secondary/25",
                      )}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-foreground">{displayShort}</p>
                        <p className="truncate text-[11px] text-muted-foreground">{c.tagline}</p>
                      </div>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleCircle(c.id)}
                        className="h-5 w-5 shrink-0 accent-primary"
                      />
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-3.5">
              <div>
                <p className="text-xs font-semibold text-primary">
                  Step 4 of 4 · Consent &amp; Privacy
                </p>
                <h2 className="font-display text-lg font-bold text-foreground">
                  Your privacy and how your info is used
                </h2>
              </div>

              <div className="space-y-2 rounded-2xl border border-border bg-secondary/40 p-3.5 text-xs leading-relaxed text-foreground">
                <p>
                  <strong>What we collect:</strong> Your role, college, year, and the circles you
                  choose.
                </p>
                <p>
                  <strong>Why:</strong> To show relevant scholarships, circle support requests, and
                  campus business spotlights.
                </p>
                <p>
                  <strong>Who sees it:</strong> Only the circles and roles you pick. Support
                  requests stay <strong>Private by default</strong> so classmates never see your
                  name.
                </p>
                <p>
                  <strong>No guarantees:</strong> Joining or applying on Ed-Bridge is voluntary and
                  never guarantees financial aid.
                </p>
              </div>

              <label className="flex min-h-12 cursor-pointer items-center justify-between gap-3 rounded-2xl border border-border bg-card p-3.5">
                <span className="flex items-center gap-2.5 text-xs">
                  <EyeOff className="h-4.5 w-4.5 shrink-0 text-primary" />
                  <span>
                    <strong className="block text-foreground">
                      Keep my requests private by default
                    </strong>
                    <span className="text-muted-foreground">
                      Hide my name and photo from classmates on support requests
                    </span>
                  </span>
                </span>
                <input
                  type="checkbox"
                  checked={defaultShielded}
                  onChange={(e) => setDefaultShielded(e.target.checked)}
                  className="h-5 w-5 shrink-0 accent-[#027A43]"
                />
              </label>

              <label className="flex min-h-12 cursor-pointer items-start gap-3 rounded-2xl border border-primary/40 bg-[#E8F8EE]/60 p-3.5 text-xs dark:bg-[#183628]/60">
                <input
                  type="checkbox"
                  checked={consentAccepted}
                  onChange={(e) => {
                    setConsentAccepted(e.target.checked);
                    setError(null);
                  }}
                  className="mt-0.5 h-5 w-5 shrink-0 accent-primary"
                />
                <span className="text-foreground">
                  <ShieldCheck className="mr-1 inline h-4 w-4 text-primary" />
                  <strong>I agree:</strong> my participation is voluntary, I understand what is
                  collected and who sees it, and joining does not guarantee aid.
                </span>
              </label>
            </div>
          )}

          {error ? <p className="mt-3 text-xs font-semibold text-destructive">{error}</p> : null}
        </section>

        <div className="flex gap-3">
          {step > 0 ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setError(null);
                setStep((s) => s - 1);
              }}
              className="h-12 flex-1 rounded-xl"
            >
              Back
            </Button>
          ) : null}
          <Button type="button" onClick={handleNext} className="h-12 flex-1 rounded-xl font-bold">
            {step < 3 ? "Continue" : "Go to My Circle Feed"}
          </Button>
        </div>
      </div>
    </AppShell>
  );
}
