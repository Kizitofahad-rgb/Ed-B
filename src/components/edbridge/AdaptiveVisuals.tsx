import { lazy, Suspense, useEffect, useState } from "react";

const LazyHeroVisual = lazy(() =>
  import("@/components/edbridge/HeroVisual").then((module) => ({ default: module.HeroVisual })),
);
const LazyNetworkGraph = lazy(() =>
  import("@/components/edbridge/NetworkGraph").then((module) => ({
    default: module.NetworkGraph,
  })),
);

/** Avoids downloading animated/WebGL visuals for reduced-motion, data-saving, or slow/small devices. */
function useCanLoadRichVisuals() {
  const [canLoad, setCanLoad] = useState(false);

  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const connection = (
      navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }
    ).connection;
    const slowNet =
      connection?.saveData ||
      connection?.effectiveType === "slow-2g" ||
      connection?.effectiveType === "2g";
    const lowCores =
      typeof navigator.hardwareConcurrency === "number" && navigator.hardwareConcurrency <= 2;
    const smallViewport = window.innerWidth < 480 && lowCores;
    setCanLoad(!reducedMotion && !slowNet && !lowCores && !smallViewport);
  }, []);

  return canLoad;
}

function StaticNetwork({ label }: { label: string }) {
  return (
    <div className="flex aspect-[4/3] w-full items-center justify-center rounded-3xl border border-border bg-card p-5">
      <svg viewBox="0 0 360 240" role="img" aria-label={label} className="h-full w-full">
        <g fill="none" stroke="currentColor" strokeOpacity=".3" strokeWidth="2">
          <path d="M180 120 70 55M180 120 290 55M180 120 70 185M180 120 290 185" />
        </g>
        <g fill="var(--color-card)" stroke="var(--color-primary)" strokeWidth="3">
          <circle cx="180" cy="120" r="34" />
          <circle cx="70" cy="55" r="24" />
          <circle cx="290" cy="55" r="24" />
          <circle cx="70" cy="185" r="24" />
          <circle cx="290" cy="185" r="24" />
        </g>
        <g
          fill="currentColor"
          fontFamily="sans-serif"
          fontSize="12"
          fontWeight="600"
          textAnchor="middle"
        >
          <text x="180" y="124">
            YOU
          </text>
          <text x="70" y="59">
            CIRCLE
          </text>
          <text x="290" y="59">
            ALUMNI
          </text>
          <text x="70" y="189">
            SUPPORT
          </text>
          <text x="290" y="189">
            PARTNERS
          </text>
        </g>
      </svg>
    </div>
  );
}

/** Lazy 3D hero with a static low-data/reduced-motion fallback. */
export function AdaptiveHeroVisual() {
  const canLoad = useCanLoadRichVisuals();
  return canLoad ? (
    <Suspense fallback={<StaticNetwork label="Student support network" />}>
      <LazyHeroVisual />
    </Suspense>
  ) : (
    <StaticNetwork label="Student support network" />
  );
}

/** Lazy interactive circle graph with a static low-data/reduced-motion fallback. */
export function AdaptiveNetworkGraph({ interactive = false }: { interactive?: boolean }) {
  const canLoad = useCanLoadRichVisuals();
  return canLoad ? (
    <Suspense fallback={<StaticNetwork label="A student and connected circles" />}>
      <LazyNetworkGraph interactive={interactive} />
    </Suspense>
  ) : (
    <StaticNetwork label="A student and connected circles" />
  );
}
