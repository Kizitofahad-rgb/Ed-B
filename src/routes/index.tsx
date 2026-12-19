import { useMemo, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { PlusCircle, ShieldCheck } from "lucide-react";
import { AppShell } from "@/components/edbridge/AppShell";
import { TuitionAppealPost } from "@/components/edbridge/FeedPostCards";
import { Button } from "@/components/ui/button";
import { useEdBridge } from "@/lib/edbridge/store";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Ed-Bridge — Verified Tuition Appeals" },
      {
        name: "description",
        content:
          "Verified Makerere tuition appeals backed by surrounding students and alumni — private by default or opt-in public.",
      },
    ],
  }),
  component: TuitionFeedHome,
});

type PrivacyFilter = "all" | "public" | "private";

const FILTER_TABS: { id: PrivacyFilter; label: string }[] = [
  { id: "all", label: "All verified appeals" },
  { id: "public", label: "Public profiles" },
  { id: "private", label: "Private by default" },
];

function TuitionFeedHome() {
  const navigate = useNavigate();
  const { requests } = useEdBridge();

  const [filter, setFilter] = useState<PrivacyFilter>("all");
  const [boostedIds, setBoostedIds] = useState<string[]>([]);
  const [savedIds, setSavedIds] = useState<string[]>([]);

  const verifiedTuition = useMemo(
    () => requests.filter((r) => r.status === "verified" && r.category === "Tuition"),
    [requests],
  );

  const pendingTuitionCount = useMemo(
    () => requests.filter((r) => r.status === "pending" && r.category === "Tuition").length,
    [requests],
  );

  const displayedAppeals = useMemo(() => {
    if (filter === "public") {
      return verifiedTuition.filter((r) => r.disclosureLevel !== "shielded-alias");
    }
    if (filter === "private") {
      return verifiedTuition.filter((r) => r.disclosureLevel === "shielded-alias");
    }
    return verifiedTuition;
  }, [filter, verifiedTuition]);

  const publicCount = useMemo(
    () => verifiedTuition.filter((r) => r.disclosureLevel !== "shielded-alias").length,
    [verifiedTuition],
  );
  const privateCount = verifiedTuition.length - publicCount;

  const toggleBoost = (id: string, label: string) => {
    setBoostedIds((prev) => {
      const exists = prev.includes(id);
      toast.success(
        exists ? `Removed boost from ${label}` : `Boosted ${label} to your circles (demo)`,
      );
      return exists ? prev.filter((x) => x !== id) : [...prev, id];
    });
  };

  const toggleSave = (id: string) => {
    setSavedIds((prev) => {
      const exists = prev.includes(id);
      toast.info(exists ? "Removed from saved appeals" : "Saved to your list");
      return exists ? prev.filter((x) => x !== id) : [...prev, id];
    });
  };

  return (
    <AppShell>
      <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 lg:py-8">
        {/* Clean editorial masthead strictly focused on verified Makerere tuition appeals */}
        <section className="mb-6 border-b border-border pb-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="max-w-xl">
              <p className="text-xs font-semibold text-[#0B6E4F]">
                Makerere University <span aria-hidden="true">·</span> Verified Tuition Feed
              </p>
              <h1 className="font-display mt-1.5 text-3xl font-extrabold leading-[1.06] tracking-tight text-foreground sm:text-4xl">
                To rise by lifting others.
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
                Students backing fellow students with verified tuition needs — each post shows their
                year of study, problem of need, and an opt-in photo if they choose public.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Button
                onClick={() => navigate({ to: "/student", search: { ask: "1" } })}
                className="min-h-11 px-5 text-xs font-bold"
              >
                <PlusCircle className="h-4 w-4" aria-hidden="true" />
                Ask for tuition support
              </Button>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-border pt-4 text-xs text-muted-foreground">
            <span>
              <strong className="font-bold text-foreground tabular-nums">
                {verifiedTuition.length}
              </strong>{" "}
              verified live
            </span>
            <span>
              <strong className="font-bold text-foreground tabular-nums">{publicCount}</strong>{" "}
              public profiles
            </span>
            <span>
              <strong className="font-bold text-foreground tabular-nums">{privateCount}</strong>{" "}
              private by default
            </span>
            {pendingTuitionCount > 0 ? (
              <Link
                to="/admin"
                className="ml-auto inline-flex items-center gap-1.5 font-semibold text-[#8A5A18] hover:underline"
              >
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                {pendingTuitionCount} awaiting verification
              </Link>
            ) : null}
          </div>
        </section>

        {/* Tuition privacy filter tabs */}
        <div
          role="tablist"
          aria-label="Filter tuition appeals"
          className="mb-5 flex items-center gap-1 overflow-x-auto border-b border-border"
        >
          {FILTER_TABS.map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setFilter(tab.id)}
                className={cn(
                  "relative -mb-px min-h-11 shrink-0 whitespace-nowrap border-b-2 px-4 text-sm font-semibold transition-colors",
                  active
                    ? "border-[#132A22] text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground",
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Tuition-only Broadcast Feed */}
        {displayedAppeals.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card p-8 text-center shadow-[var(--shadow-card)]">
            <p className="font-display text-base font-bold text-foreground">
              No tuition appeals match this view yet
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Switch filters above or submit a new tuition appeal for verification.
            </p>
            <Button
              variant="outline"
              onClick={() => setFilter("all")}
              className="mt-4 min-h-11 text-xs"
            >
              Show all verified appeals
            </Button>
          </div>
        ) : (
          <div className="space-y-6">
            {displayedAppeals.map((request) => (
              <TuitionAppealPost
                key={request.id}
                request={request}
                boosted={boostedIds.includes(request.id)}
                saved={savedIds.includes(request.id)}
                onBoost={() => toggleBoost(request.id, request.aliasLabel)}
                onSave={() => toggleSave(request.id)}
              />
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
