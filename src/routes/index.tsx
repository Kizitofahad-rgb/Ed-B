import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  CheckCircle2,
  GraduationCap,
  HeartHandshake,
  MapPin,
  Shield,
  Store,
} from "lucide-react";
import { AppShell } from "@/components/edbridge/AppShell";
import { AnimatedBridgeSvg } from "@/components/edbridge/AnimatedBridgeSvg";
import { AdaptiveNetworkGraph } from "@/components/edbridge/AdaptiveVisuals";
import { SectionHeader, SupportRequestCard } from "@/components/edbridge/pieces";
import { Button } from "@/components/ui/button";
import { useEdBridge } from "@/lib/edbridge/store";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Ed-Bridge — We rise by lifting others." },
      {
        name: "description",
        content:
          "Makerere students backing each other with tuition help, student businesses, and scholarships.",
      },
    ],
  }),
  component: LandingScreen,
});

const THREE_DOORS = [
  {
    title: "Support a student",
    body: "Help a peer stay in class. Requests stay private by default, and every shilling shows where it goes.",
    cta: "See requests",
    to: "/explore-support" as const,
    icon: HeartHandshake,
    accent: "bg-[#E3F6EA] text-[#027A43]",
  },
  {
    title: "Grow a student business",
    body: "Discover and follow campus founders. Share updates and message directly — no cart or middleman.",
    cta: "Browse businesses",
    to: "/businesses" as const,
    icon: Store,
    accent: "bg-[#FFF5DF] text-[#8A4B00]",
  },
  {
    title: "Find scholarships",
    body: "See verified opportunities with clear deadlines, steps, and honest rules before you apply.",
    cta: "View scholarships",
    to: "/scholarships" as const,
    icon: GraduationCap,
    accent: "bg-[#E3F6EA] text-[#027A43]",
  },
];

const TRUST_TICKS = [
  "Private by default",
  "Checked before anything goes live",
  "Clear rules on every shilling",
];

function LandingScreen() {
  const { requests, opportunities } = useEdBridge();
  const navigate = useNavigate();

  const verifiedRequests = requests.filter((r) => r.status === "verified");
  const studentBusinesses = opportunities.filter((o) => o.kind === "Student Business");

  return (
    <AppShell>
      {/* 1. Responsive Split Hero with Lightweight Animated SVG Bridge */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#FFE8D6] via-[#FFF1E4] to-[#FFE8D6] pb-10 pt-8 sm:pb-14 sm:pt-12">
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12 lg:px-8">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-[#FFF4EA] px-3.5 py-1.5 text-xs font-bold text-[#027A43] shadow-2xs">
              <span className="h-2 w-2 rounded-full bg-[#02A95C]" aria-hidden="true" />
              Makerere University student network
            </span>

            <h1 className="font-display mt-5 text-4xl font-extrabold leading-[1.08] tracking-tight text-foreground sm:text-5xl lg:text-[3.35rem]">
              We rise by lifting others.
            </h1>

            <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Makerere students backing each other with private tuition help, student small
              businesses, and verified scholarships.
            </p>

            {/* Two clear buttons */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Button
                variant="hero"
                size="lg"
                onClick={() => navigate({ to: "/student", search: { ask: "1" } })}
                className="min-h-12 px-7 text-sm"
              >
                <Shield className="h-4.5 w-4.5" /> I need support
              </Button>
              <Button
                variant="outline"
                size="lg"
                onClick={() => navigate({ to: "/explore-support" })}
                className="min-h-12 px-7 text-sm"
              >
                <HeartHandshake className="h-4.5 w-4.5 text-[#027A43]" /> I want to help
              </Button>
            </div>

            {/* Three trust ticks */}
            <ul className="mt-6 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:gap-x-5 sm:gap-y-2">
              {TRUST_TICKS.map((tick) => (
                <li
                  key={tick}
                  className="inline-flex items-center gap-2 text-xs font-semibold text-foreground sm:text-sm"
                >
                  <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-[#02A95C]" />
                  <span>{tick}</span>
                </li>
              ))}
            </ul>
          </div>

          <AnimatedBridgeSvg />
        </div>
      </section>

      {/* 2. Three Big Door Cards */}
      <section
        aria-label="Three ways to use Ed-Bridge"
        className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8"
      >
        <div className="grid gap-4 md:grid-cols-3">
          {THREE_DOORS.map(({ title, body, cta, to, icon: Icon, accent }) => (
            <Link
              key={title}
              to={to}
              className="group flex flex-col justify-between rounded-3xl border border-border bg-card p-6 shadow-[var(--shadow-card)] transition-all hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-[var(--shadow-elegant)]"
            >
              <div>
                <span
                  className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl ${accent}`}
                >
                  <Icon className="h-6 w-6" aria-hidden="true" />
                </span>
                <h2 className="font-display mt-4 text-xl font-extrabold text-foreground">
                  {title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{body}</p>
              </div>
              <span className="mt-5 inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-[#027A43] group-hover:underline">
                {cta}{" "}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* 3. Active Verified Student Requests */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <SectionHeader
          title="Verified student requests"
          subtitle="Private by default, with clear rules on where every shilling goes"
          actionLabel="See all requests"
          actionTo="/explore-support"
        />
        <div className="mt-5 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {verifiedRequests.slice(0, 3).map((req) => (
            <SupportRequestCard key={req.id} request={req} />
          ))}
        </div>
      </section>

      {/* 4. Student Small Businesses */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <SectionHeader
          title="Student small businesses"
          subtitle="Support campus founders directly — follow updates or reach out"
          actionLabel="All businesses"
          actionTo="/businesses"
        />
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {studentBusinesses.slice(0, 4).map((biz) => (
            <Link
              key={biz.id}
              to="/businesses"
              className="group relative flex h-64 flex-col justify-end overflow-hidden rounded-3xl border border-border bg-[#10231A] p-4 text-white shadow-[var(--shadow-card)] transition-all hover:-translate-y-0.5 hover:shadow-[var(--shadow-elegant)]"
            >
              <img
                src={biz.imageUrl || "/assets/edbridge/biz_tech_repair.jpg"}
                alt={biz.title}
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#10231A]/95 via-[#10231A]/45 to-transparent"
              />
              <div className="relative z-10 flex flex-col gap-1.5">
                <span className="w-fit rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#10231A]">
                  {biz.businessCategory ?? "Student Business"}
                </span>
                <h3 className="font-display line-clamp-2 text-sm font-bold leading-snug text-white">
                  {biz.title}
                </h3>
                <div className="flex items-center justify-between text-xs text-[#E3F6EA]">
                  <span className="font-semibold">{biz.compensation}</span>
                  <span className="inline-flex items-center gap-1 text-white/90">
                    <MapPin className="h-3 w-3" /> {biz.location}
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 5. Circle Network (Desktop 3D / Static SVG Fallback) */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid items-center gap-8 rounded-3xl border border-border bg-card p-6 shadow-[var(--shadow-card)] lg:grid-cols-[0.95fr_1.05fr] lg:p-8">
          <div className="space-y-4">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF5DF] px-3 py-1 text-xs font-bold text-[#8A4B00]">
              How circles protect dignity
            </span>
            <h2 className="font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
              Your name stays hidden from classmates
            </h2>
            <ul className="space-y-2.5 text-sm text-foreground">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[#02A95C]" />
                <span>
                  <strong>1. Submitted</strong> — You pick your amount and reason in 3 simple steps.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[#02A95C]" />
                <span>
                  <strong>2. Checked by a campus ambassador</strong> — Your student portal slip is
                  reviewed privately.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[#02A95C]" />
                <span>
                  <strong>3. Approved by Ed-Bridge</strong> — Verified gifts clearly state where the
                  money goes.
                </span>
              </li>
            </ul>
          </div>

          <AdaptiveNetworkGraph interactive />
        </div>
      </section>

      {/* 6. One Clear Next Step */}
      <section className="mx-auto max-w-7xl px-4 pb-12 pt-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-4 rounded-3xl border border-primary/25 bg-[#E3F6EA] p-6 sm:flex-row sm:items-center sm:p-8">
          <div>
            <h2 className="font-display text-xl font-extrabold text-foreground sm:text-2xl">
              Ready to join your Makerere circle?
            </h2>
            <p className="mt-1 text-sm text-foreground/85">
              Takes under a minute. Always private by default.
            </p>
          </div>
          <Button
            size="lg"
            onClick={() => navigate({ to: "/onboarding" })}
            className="min-h-12 shrink-0 px-7 text-sm"
          >
            Get started in 4 steps <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </section>
    </AppShell>
  );
}
