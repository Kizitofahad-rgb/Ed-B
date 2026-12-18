import { useEffect, useState } from "react";

function useShouldAnimateSvg(): boolean {
  const [animate, setAnimate] = useState(false);

  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } })
      .connection;
    setAnimate(!reducedMotion && !connection?.saveData);
  }, []);

  return animate;
}

/**
 * Lightweight CSS + SVG hero visual: an arch draws itself in brand green (#02A95C)
 * while small figures walk across a warm hillside. Falls back statically under
 * prefers-reduced-motion or saveData.
 */
export function AnimatedBridgeSvg() {
  const animate = useShouldAnimateSvg();

  return (
    <div className="relative overflow-hidden rounded-3xl border border-border bg-[#FFF4EA] p-4 shadow-[var(--shadow-card)] sm:p-6">
      <svg
        viewBox="0 0 360 220"
        role="img"
        aria-label="An illustrated green bridge connecting Makerere students across campus"
        className="h-auto w-full"
      >
        <defs>
          <linearGradient id="bridgeWarmSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFE8D6" />
            <stop offset="100%" stopColor="#E6F5EA" />
          </linearGradient>
          <radialGradient id="amberSun" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFB020" stopOpacity="0.38" />
            <stop offset="100%" stopColor="#FFB020" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Warm sky backdrop */}
        <rect x="0" y="0" width="360" height="220" rx="20" fill="url(#bridgeWarmSky)" />

        {/* Warm amber glow & sun */}
        <circle cx="275" cy="58" r="54" fill="url(#amberSun)" />
        <circle cx="275" cy="58" r="18" fill="#FFB020" />

        {/* Soft campus hillsides */}
        <path d="M0 176 Q90 144 176 168 T360 162 L360 220 L0 220 Z" fill="#DDF0DC" />
        <path d="M0 186 Q115 168 205 186 T360 178 L360 220 L0 220 Z" fill="#C5E6C9" />

        {/* Bridge piers */}
        <rect x="64" y="128" width="12" height="58" rx="4" fill="#10231A" opacity="0.88" />
        <rect x="284" y="128" width="12" height="58" rx="4" fill="#10231A" opacity="0.88" />

        {/* Vertical cables */}
        <g stroke="#02A95C" strokeWidth="2" strokeOpacity="0.55">
          <line x1="100" y1="106" x2="100" y2="128" />
          <line x1="140" y1="88" x2="140" y2="128" />
          <line x1="180" y1="80" x2="180" y2="128" />
          <line x1="220" y1="88" x2="220" y2="128" />
          <line x1="260" y1="106" x2="260" y2="128" />
        </g>

        {/* Bridge deck */}
        <path
          d="M28 134 Q180 118 332 134"
          fill="none"
          stroke="#10231A"
          strokeWidth="6"
          strokeLinecap="round"
        />

        {/* Main bridge arch that draws itself */}
        <path
          d="M44 168 C94 64, 266 64, 316 168"
          fill="none"
          stroke="#02A95C"
          strokeWidth="7"
          strokeLinecap="round"
          className={animate ? "bridge-arch-draw" : undefined}
        />

        {/* Small people walking across the bridge deck */}
        <g transform="translate(36, 110)">
          <g className={animate ? "bridge-walker" : "translate-x-[76px] -translate-y-[4px]"}>
            <circle cx="0" cy="4" r="4.2" fill="#10231A" />
            <path d="M-3 10 Q0 8 3 10 L4 20 L-4 20 Z" fill="#027A43" />
          </g>
          <g
            className={animate ? "bridge-walker-delay-1" : "translate-x-[148px] -translate-y-[9px]"}
          >
            <circle cx="0" cy="4" r="4.2" fill="#10231A" />
            <path d="M-3 10 Q0 8 3 10 L4 20 L-4 20 Z" fill="#FFB020" />
          </g>
          <g
            className={animate ? "bridge-walker-delay-2" : "translate-x-[218px] -translate-y-[4px]"}
          >
            <circle cx="0" cy="4" r="4.2" fill="#10231A" />
            <path d="M-3 10 Q0 8 3 10 L4 20 L-4 20 Z" fill="#02A95C" />
          </g>
        </g>

        {/* Ground endpoint labels */}
        <g fill="#10231A" fontFamily="Plus Jakarta Sans, sans-serif" fontSize="11" fontWeight="700">
          <text x="70" y="203" textAnchor="middle">
            Campus circle
          </text>
          <text x="290" y="203" textAnchor="middle">
            Verified support
          </text>
        </g>
      </svg>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-foreground">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E3F6EA] px-3 py-1 text-[#027A43]">
          <span className="h-2 w-2 rounded-full bg-[#02A95C]" aria-hidden="true" />
          Private by default
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF5DF] px-3 py-1 text-[#8A4B00]">
          <span className="h-2 w-2 rounded-full bg-[#FFB020]" aria-hidden="true" />
          Verified before anything goes live
        </span>
      </div>
    </div>
  );
}
