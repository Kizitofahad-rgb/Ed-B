import { lazy, Suspense, useEffect, useState } from "react";
import { NetworkGraph } from "@/components/edbridge/NetworkGraph";

const LazyHeroVisual = lazy(() =>
  import("@/components/edbridge/HeroVisual").then((module) => ({ default: module.HeroVisual })),
);

/**
 * Loads optional 3D hero visuals ONLY on desktop (>= 1024px) with fast connections,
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

/** Lazy 3D hero restricted to fast desktop, with static campus photo fallback. */
export function AdaptiveHeroVisual() {
  const canLoad = useCanLoadDesktop3D();
  return canLoad ? (
    <Suspense
      fallback={
        <div className="aspect-[4/3] w-full overflow-hidden rounded-3xl border border-border bg-[#10231A]">
          <img
            src="/assets/edbridge/story_campus_circle.jpg"
            alt="Makerere students collaborating on campus"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
        </div>
      }
    >
      <LazyHeroVisual />
    </Suspense>
  ) : (
    <div className="aspect-[4/3] w-full overflow-hidden rounded-3xl border border-border bg-[#10231A]">
      <img
        src="/assets/edbridge/story_campus_circle.jpg"
        alt="Makerere students collaborating on campus"
        referrerPolicy="no-referrer"
        className="h-full w-full object-cover"
      />
    </div>
  );
}

/** Lightweight, realistic privacy-visibility inspector on both desktop and mobile. */
export function AdaptiveNetworkGraph({ interactive = false }: { interactive?: boolean }) {
  return <NetworkGraph interactive={interactive} />;
}
