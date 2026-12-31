import { useState } from "react";
import { ArrowUpRight, CheckCircle2, EyeOff, Lock } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

type PreviewTab = "tuition" | "business" | "scholarship";

const PREVIEW_ITEMS: Record<
  PreviewTab,
  {
    label: string;
    eyebrow: string;
    headline: string;
    detail: string;
    meta: string;
    to: "/explore-support" | "/businesses" | "/scholarships";
  }
> = {
  tuition: {
    label: "Tuition",
    eyebrow: "Private request · Checked",
    headline: "UGX 350,000 exam permit balance",
    detail: "Student slip checked privately. Name hidden from classmates.",
    meta: "Recipient: Institution (planned) · Demo flow",
    to: "/explore-support",
  },
  business: {
    label: "Business",
    eyebrow: "Campus founder · Verified",
    headline: "Wandegeya print & binding desk",
    detail: "Follow updates or message the founder directly. No middleman.",
    meta: "Mitchell & Kikoni · Direct contact (demo)",
    to: "/businesses",
  },
  scholarship: {
    label: "Scholarship",
    eyebrow: "Open deadline · 9 days left",
    headline: "Undergraduate STEM bursary guide",
    detail: "Clear eligibility, required steps, and honest non-guarantee rules.",
    meta: "Partner organisation (demo) · Free to apply",
    to: "/scholarships",
  },
};

/**
 * Editorial Makerere campus hero visual replacing the generic SVG cartoon bridge.
 * Features real golden-hour campus photography and a compact live switcher showing
 * the three pillars cleanly at the base of the frame.
 */
export function AnimatedBridgeSvg() {
  const [tab, setTab] = useState<PreviewTab>("tuition");
  const current = PREVIEW_ITEMS[tab];

  return (
    <div className="group relative flex min-h-[380px] flex-col justify-end overflow-hidden rounded-[28px] border border-border bg-[#10231A] shadow-[var(--shadow-elegant)] sm:min-h-[430px] lg:min-h-[460px]">
      <img
        src="/assets/edbridge/story_campus_circle.jpg"
        alt="Makerere University students collaborating with laptops and notebooks on campus grass at golden hour"
        referrerPolicy="no-referrer"
        className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.03]"
      />

      {/* Measured contrast scrim so foreground typography stays crisp (>= 4.5:1) */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-[#0D1E16]/95 via-[#0D1E16]/45 to-[#0D1E16]/10"
      />

      {/* Top quiet trust hairline */}
      <div className="relative z-10 mb-auto flex items-center justify-between gap-3 px-5 pt-5 text-xs font-medium text-white/95">
        <span className="inline-flex items-center gap-1.5 tracking-tight">
          <Lock className="h-3.5 w-3.5 text-[#C84B10]" aria-hidden="true" />
          Makerere Main Campus
        </span>
        <span className="inline-flex items-center gap-1.5 text-white/85">
          <EyeOff className="h-3.5 w-3.5 text-[#C84B10]" aria-hidden="true" />
          Private by default
        </span>
      </div>

      {/* Bottom docked interactive pillar preview */}
      <div className="relative z-10 border-t border-white/15 bg-[#0D1E16]/82 px-5 pb-5 pt-4 backdrop-blur-md">
        <div
          role="tablist"
          aria-label="Preview how Ed-Bridge works"
          className="flex items-center gap-5 border-b border-white/15"
        >
          {(Object.keys(PREVIEW_ITEMS) as PreviewTab[]).map((key) => {
            const active = tab === key;
            return (
              <button
                key={key}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setTab(key)}
                className={cn(
                  "relative -mb-px min-h-11 whitespace-nowrap shrink-0 border-b-2 pb-1 text-xs font-semibold transition-colors",
                  active
                    ? "border-[#4DF59E] text-white"
                    : "border-transparent text-white/65 hover:text-white",
                )}
              >
                {PREVIEW_ITEMS[key].label}
              </button>
            );
          })}
        </div>

        <div className="mt-3.5 flex items-end justify-between gap-4">
          <div className="min-w-0 space-y-1">
            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#C84B10]">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {current.eyebrow}
            </p>
            <p className="font-display text-lg font-bold leading-snug tracking-tight text-white tabular-nums">
              {current.headline}
            </p>
            <p className="text-xs leading-relaxed text-white/80">{current.detail}</p>
            <p className="pt-0.5 text-[11px] font-medium text-white/60">{current.meta}</p>
          </div>

          <Link
            to={current.to}
            aria-label={`Explore ${current.label}`}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white transition-colors hover:border-primary hover:bg-primary hover:text-primary-foreground"
          >
            <ArrowUpRight className="h-4.5 w-4.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
