import { lazy, Suspense, useEffect, useState } from "react";

const LazyHeroVisual = lazy(() =>
  import("@/components/edbridge/HeroVisual").then((module) => ({ default: module.HeroVisual })),
);
const LazyNetworkGraph = lazy(() =>
  import("@/components/edbridge/NetworkGraph").then((module) => ({
    default: module.NetworkGraph,
  })),
);

/**
 * Loads 3D/rich canvas visuals ONLY on desktop (>= 1024px) with fast connections,
 * respecting prefers-reduced-motion and saveData.
 */
function useCanLoadDesktop3D() {
  const [canLoad, setCanLoad] = useState(false);

  useEffect(() => {
    const update = () => {
      const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const connection = (
        navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }
      ).connection;
      const slowNet =
        Boolean(connection?.saveData) ||
        connection?.effectiveType === "slow-2g" ||
        connection?.effectiveType === "2g" ||
        connection?.effectiveType === "3g";
      const lowCores =
        typeof navigator.hardwareConcurrency === "number" && navigator.hardwareConcurrency <= 2;
      const isDesktop = window.innerWidth >= 1024;
      setCanLoad(isDesktop && !reducedMotion && !slowNet && !lowCores);
    };

    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  return canLoad;
}

function StaticNetwork({ label }: { label: string }) {
  return (
    <div className="flex aspect-[4/3] w-full items-center justify-center rounded-3xl border border-border bg-card p-5">
      <svg viewBox="0 0 360 240" role="img" aria-label={label} className="h-full w-full">
        <g fill="none" stroke="#02A95C" strokeOpacity=".35" strokeWidth="2.5">
          <path d="M180 120 70 55M180 120 290 55M180 120 70 185M180 120 290 185" />
        </g>
        <g fill="#FFFFFF" stroke="#02A95C" strokeWidth="3">
          <circle cx="180" cy="120" r="34" />
          <circle cx="70" cy="55" r="24" />
          <circle cx="290" cy="55" r="24" />
          <circle cx="70" cy="185" r="24" />
          <circle cx="290" cy="185" r="24" />
        </g>
        <g
          fill="#10231A"
          fontFamily="Plus Jakarta Sans, sans-serif"
          fontSize="11"
          fontWeight="700"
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

/** Lazy 3D hero restricted to fast desktop, with static SVG fallback. */
export function AdaptiveHeroVisual() {
  const canLoad = useCanLoadDesktop3D();
  return canLoad ? (
    <Suspense fallback={<StaticNetwork label="Student support network" />}>
      <LazyHeroVisual />
    </Suspense>
  ) : (
    <StaticNetwork label="Student support network" />
  );
}

/** Lazy interactive circle graph restricted to fast desktop, with static SVG fallback. */
export function AdaptiveNetworkGraph({ interactive = false }: { interactive?: boolean }) {
  const canLoad = useCanLoadDesktop3D();
  return canLoad ? (
    <Suspense fallback={<StaticNetwork label="A student and connected circles" />}>
      <LazyNetworkGraph interactive={interactive} />
    </Suspense>
  ) : (
    <StaticNetwork label="A student and connected circles" />
  );
}
