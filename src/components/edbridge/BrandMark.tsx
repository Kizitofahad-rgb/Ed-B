import { useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";

const REPLAY_INTRO_EVENT = "edbridge:replay-intro";

/** Trigger the Netflix-style Ed-Bridge monogram intro overlay on demand */
export function replayEdBridgeIntro() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(REPLAY_INTRO_EVENT));
  }
}

/**
 * Vector monogram of Ed-Bridge's broken-spine EB graduation cap symbol.
 * Supports theatrical stroke-draw + tassel-drop animation (`animated={true}`).
 */
export function EdBridgeMonogram({
  size = 40,
  animated = false,
  className,
}: {
  size?: number;
  animated?: boolean;
  className?: string;
}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      width={size}
      height={size}
      role="img"
      aria-label="Ed-Bridge monogram symbol"
      className={cn("shrink-0", className)}
    >
      <defs>
        <linearGradient id="eb-tassel-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFD2B8" />
          <stop offset="52%" stopColor="#FF7A38" />
          <stop offset="100%" stopColor="#FFFFFF" />
        </linearGradient>
      </defs>

      {/* Outer broken-spine EB ribbon */}
      <path
        d="M18 17h18c7 0 11 4 11 10M47 41c0 6.5-4.5 11-11.5 11H18"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="4.8"
        strokeLinecap="round"
        className={animated ? "eb-spine-draw" : undefined}
      />

      {/* Upper & lower spine stems */}
      <line
        x1="31"
        y1="17"
        x2="31"
        y2="25"
        stroke="#FFFFFF"
        strokeWidth="4.8"
        strokeLinecap="round"
        className={animated ? "eb-stem-draw" : undefined}
      />
      <line
        x1="31"
        y1="42"
        x2="31"
        y2="52"
        stroke="#FFFFFF"
        strokeWidth="4.8"
        strokeLinecap="round"
        className={animated ? "eb-stem-draw" : undefined}
      />

      {/* Graduation mortarboard cap */}
      <g className={animated ? "eb-cap-reveal" : undefined}>
        <polygon points="32,25 48,31 32,37 16,31" fill="#FFFFFF" />
        <path d="M23 34v5l9 4 9-4v-5" fill="#FFFFFF" />
      </g>

      {/* Luminous bright-orange tassel */}
      <path
        d="M32 31h10v13"
        fill="none"
        stroke="url(#eb-tassel-grad)"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={animated ? "eb-tassel-drop" : undefined}
      />
      <rect
        x="40.1"
        y="43"
        width="3.8"
        height="6.4"
        rx="1.8"
        fill="#FFD2B8"
        className={animated ? "eb-tassel-tip" : undefined}
      />
    </svg>
  );
}

/**
 * Ed-Bridge symbol mark rendered cleanly in crisp vector form with a subtle hover light sweep.
 */
export function BrandMark({
  className,
  size = 36,
  animated = false,
}: {
  className?: string;
  size?: number;
  variant?: "auto" | "dark" | "light";
  animated?: boolean;
}) {
  return (
    <span
      style={{ width: size, height: size }}
      className={cn(
        "eb-mark-sheen relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-[#F26B27] via-[#EB6424] to-[#D94E14] p-1 ring-1 ring-[#FF9E6B]/60 shadow-[0_6px_18px_-6px_rgba(235,100,36,0.52)]",
        className,
      )}
    >
      <EdBridgeMonogram size={Math.max(20, size - 6)} animated={animated} />
    </span>
  );
}

export function BrandWordmark({
  size = "md",
  subtitle,
  className,
  animated = false,
}: {
  variant?: "auto" | "dark" | "light";
  size?: "sm" | "md" | "lg";
  subtitle?: string;
  className?: string;
  animated?: boolean;
}) {
  const titleCls = size === "lg" ? "text-xl" : size === "sm" ? "text-[15px]" : "text-[17px]";

  return (
    <span className={cn("group inline-flex items-center gap-2.5 select-none", className)}>
      <BrandMark size={size === "lg" ? 42 : size === "sm" ? 32 : 36} animated={animated} />
      <span className="flex flex-col leading-none">
        <span
          className={cn("font-display font-extrabold tracking-tight text-foreground", titleCls)}
        >
          Ed<span className="text-primary">-</span>Bridge
        </span>
        {subtitle ? (
          <span className="mt-0.5 text-[10px] font-semibold tracking-wide text-[#C84B10]">
            {subtitle}
          </span>
        ) : null}
      </span>
    </span>
  );
}

export function EdBridgeLoader({
  label = "Connecting your circle…",
  className,
}: {
  label?: string;
  variant?: "auto" | "dark" | "light";
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn("flex flex-col items-center justify-center gap-3 py-8", className)}
    >
      <BrandMark size={44} animated />
      <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
        {label}
      </p>
    </div>
  );
}

/**
 * Netflix-style theatrical loading splash screen.
 * Shows briefly each time the app loads, smoothly fades into Home, and is skippable on tap.
 */
export function SplashScreenOverlay() {
  const [visible, setVisible] = useState(true);
  const [fading, setFading] = useState(false);
  const [runKey, setRunKey] = useState(0);

  const playIntro = () => {
    setFading(false);
    setRunKey((k) => k + 1);
    setVisible(true);
    const t1 = window.setTimeout(() => setFading(true), 1950);
    const t2 = window.setTimeout(() => {
      setVisible(false);
    }, 2400);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  };

  useEffect(() => {
    let cleanup = playIntro();
    const onReplay = () => {
      cleanup();
      cleanup = playIntro();
    };
    window.addEventListener(REPLAY_INTRO_EVENT, onReplay);
    return () => {
      cleanup();
      window.removeEventListener(REPLAY_INTRO_EVENT, onReplay);
    };
  }, []);

  const dismiss = () => {
    setFading(true);
    window.setTimeout(() => setVisible(false), 260);
  };

  if (!visible) return null;

  return (
    <div
      key={runKey}
      onClick={dismiss}
      role="dialog"
      aria-label="Ed-Bridge Logo Intro"
      className={cn(
        "fixed inset-0 z-50 flex cursor-pointer flex-col items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_50%_40%,#FFFFFF_0%,#FAF6F1_56%,#F2E6DB_100%)] px-8 text-center transition-opacity duration-400",
        fading ? "opacity-0" : "opacity-100",
      )}
    >
      {/* Ambient sunlit orange bloom */}
      <div
        aria-hidden="true"
        className="eb-glow-bloom pointer-events-none absolute h-96 w-96 rounded-full bg-[radial-gradient(circle,rgba(235,100,36,0.28)_0%,rgba(255,154,85,0.14)_44%,transparent_72%)] blur-2xl"
      />

      {/* Theatrical symbol emblem */}
      <div className="relative flex flex-col items-center">
        <div className="relative flex h-36 w-36 items-center justify-center overflow-hidden rounded-[34px] border border-[#FF9E6B]/55 bg-gradient-to-br from-[#FF8442] via-[#EB6424] to-[#D94E14] shadow-[0_24px_64px_-12px_rgba(235,100,36,0.48)]">
          <EdBridgeMonogram size={106} animated />
          {/* Specular sweep beam across emblem */}
          <span
            aria-hidden="true"
            className="eb-light-sweep pointer-events-none absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/40 to-transparent"
          />
        </div>

        <h1 className="eb-wordmark-reveal font-display mt-7 text-4xl font-extrabold text-foreground sm:text-5xl">
          Ed<span className="text-primary">-</span>Bridge
        </h1>
        <p className="eb-wordmark-reveal mt-2 text-sm font-medium tracking-wide text-muted-foreground">
          To rise by lifting others.
        </p>

        <div className="eb-wordmark-reveal mt-5 inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-accent px-3.5 py-1.5 text-[11px] font-semibold text-accent-foreground">
          <ShieldCheck className="h-3.5 w-3.5 text-primary" />
          Makerere&apos;s Verified Student Network
        </div>
      </div>

      {/* Bottom slim progress cue */}
      <div className="absolute bottom-8 flex flex-col items-center gap-2">
        <div className="h-[3px] w-28 overflow-hidden rounded-full bg-[#1A1715]/10">
          <div className="eb-intro-progress h-full w-full rounded-full bg-gradient-to-r from-[#EB6424] via-[#FF8A4C] to-[#FFB380]" />
        </div>
        <p className="text-[11px] font-medium text-muted-foreground">Tap anywhere to enter</p>
      </div>
    </div>
  );
}

/** Graduation-cap broken-spine EB favicon matching the bright orange Ed-Bridge mark */
export const EDBRIDGE_FAVICON_DATA_URI =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='16' fill='%23EB6424'/%3E%3Cpath d='M18 17h18c7 0 11 4 11 10M47 41c0 6.5-4.5 11-11.5 11H18' fill='none' stroke='%23FFFFFF' stroke-width='4.8' stroke-linecap='round'/%3E%3Cline x1='31' y1='17' x2='31' y2='25' stroke='%23FFFFFF' stroke-width='4.8' stroke-linecap='round'/%3E%3Cline x1='31' y1='42' x2='31' y2='52' stroke='%23FFFFFF' stroke-width='4.8' stroke-linecap='round'/%3E%3Cpolygon points='32,25 48,31 32,37 16,31' fill='%23FFFFFF'/%3E%3Cpath d='M23 34v5l9 4 9-4v-5' fill='%23FFFFFF'/%3E%3Cpath d='M32 31h10v13' fill='none' stroke='%23FFD2B8' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'/%3E%3Crect x='40.3' y='43' width='3.4' height='6' rx='1.5' fill='%23FFD2B8'/%3E%3C/svg%3E";
