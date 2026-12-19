import { useMemo, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { AppShell, PageHeader } from "@/components/edbridge/AppShell";
import { DiscoveryRibbon } from "@/components/edbridge/DiscoveryRibbon";
import { Button } from "@/components/ui/button";
import { daysUntil, deadlineProgress } from "@/lib/dates";
import { useEdBridge } from "@/lib/edbridge/store";
import { displayPartnerName } from "@/lib/edbridge/data";
import type { Opportunity } from "@/lib/edbridge/types";
import { toast } from "sonner";

export const Route = createFileRoute("/scholarships")({
  head: () => ({ meta: [{ title: "Scholarships · Ed-Bridge" }] }),
  component: ScholarshipsPage,
});

function resolveDays(opp: Opportunity): number {
  const computed = opp.deadlineDate ? daysUntil(opp.deadlineDate) : Number.NaN;
  return Number.isFinite(computed) ? Math.max(0, computed) : Math.max(0, opp.closesInDays);
}

function ScholarshipsPage() {
  const { opportunities, appliedOpportunities, applyOpportunity } = useEdBridge();
  const navigate = useNavigate();
  const [showRibbon, setShowRibbon] = useState(true);

  const scholarships = useMemo(
    () =>
      opportunities
        .filter((item) => item.kind === "Scholarship")
        .slice()
        .sort((a, b) => resolveDays(a) - resolveDays(b)),
    [opportunities],
  );

  // Surface a mid-feed "scholarships to track" discovery ribbon after the first 2 cards
  const leadingScholarships = scholarships.slice(0, 2);
  const trailingScholarships = scholarships.slice(2);
  const suggestedItems = scholarships.map((opp) => {
    const days = resolveDays(opp);
    const saved = appliedOpportunities.includes(opp.id);
    return {
      id: opp.id,
      title: opp.title,
      subtitle: displayPartnerName(opp.partnerId, opp.fundingPartner ?? opp.org),
      meta: days <= 14 ? `Closing soon · ${days}d left` : `${days}d left`,
      imageUrl: opp.imageUrl,
      actionLabel: saved ? "Saved" : "Save checklist",
      actionActive: saved,
      onAction: () => {
        if (!saved) {
          applyOpportunity(opp.id, opp.title);
          toast.info("Checklist saved. Applying does not guarantee support.");
        }
      },
    };
  });

  return (
    <AppShell>
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 py-6 sm:px-6 lg:py-8">
        <PageHeader
          eyebrow="SCHOLARSHIPS"
          title="Scholarships & partners"
          subtitle="Check who qualifies, when it closes, and what steps to take before you apply."
        />

        {scholarships.length > 0 ? (
          <section
            aria-label="Closing deadlines"
            className="rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-card)]"
          >
            <h2 className="font-display text-sm font-bold text-foreground">Closing deadlines</h2>
            <ul className="mt-3 divide-y divide-border/80 text-xs sm:grid sm:grid-cols-3 sm:gap-4 sm:divide-x sm:divide-y-0">
              {scholarships.slice(0, 3).map((opp) => {
                const days = resolveDays(opp);
                return (
                  <li key={opp.id} className="py-2.5 sm:py-0 sm:pl-4 first:sm:pl-0">
                    <p className="line-clamp-1 font-semibold text-foreground">{opp.title}</p>
                    <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                      <span className="truncate">
                        {displayPartnerName(opp.partnerId, opp.fundingPartner ?? opp.org)}
                      </span>
                      <span
                        className={
                          days <= 14
                            ? "shrink-0 font-bold text-[#8A5A18] tabular-nums"
                            : "shrink-0 font-bold text-primary tabular-nums"
                        }
                      >
                        {days}d left
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ) : null}

        {scholarships.length === 0 ? (
          <p className="rounded-2xl border border-border bg-card p-5 text-sm text-muted-foreground">
            No scholarship opportunities are available yet.
          </p>
        ) : (
          <div className="space-y-6">
            {leadingScholarships.map((item) => (
              <ScholarshipCard key={item.id} item={item} />
            ))}

            {showRibbon && suggestedItems.length > 0 ? (
              <DiscoveryRibbon
                eyebrow="Matched to continuing Makerere students"
                title="Scholarships you may want to track"
                items={suggestedItems}
                onDismiss={() => setShowRibbon(false)}
                actionAriaPrefix="Save checklist for"
              />
            ) : null}

            {trailingScholarships.map((item) => (
              <ScholarshipCard key={item.id} item={item} />
            ))}
          </div>
        )}

        {/* One clear next step */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-5">
          <div>
            <p className="text-sm font-bold text-foreground">Need tuition help right now?</p>
            <p className="text-xs text-muted-foreground">
              Start a private 3-step tuition request for your Makerere circle.
            </p>
          </div>
          <Button
            onClick={() => navigate({ to: "/student", search: { ask: "1" } })}
            className="min-h-11"
          >
            Ask for support <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </AppShell>
  );
}

function ScholarshipCard({ item }: { item: Opportunity }) {
  const { appliedOpportunities, applyOpportunity } = useEdBridge();
  const applied = appliedOpportunities.includes(item.id);
  const days = resolveDays(item);
  const progress = Math.max(6, deadlineProgress(days, 30));
  const closingSoon = days <= 14;
  const ringColor = closingSoon ? "#B88B4A" : "#0B6E4F";
  const steps = item.applicationSteps?.length
    ? item.applicationSteps
    : ["Check eligibility", "Prepare required documents", "Submit to the provider"];

  return (
    <article className="flex flex-col justify-between overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--shadow-card)]">
      {item.imageUrl ? (
        <div className="aspect-[16/8] w-full overflow-hidden bg-secondary">
          <img
            src={item.imageUrl}
            alt={item.title}
            loading="lazy"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
        </div>
      ) : null}

      <div className="p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
              <span className="text-[#0B6E4F]">Scholarship</span>
              {closingSoon ? (
                <>
                  <span aria-hidden="true" className="text-muted-foreground">
                    ·
                  </span>
                  <span className="text-[#8A5A18]">Closing soon</span>
                </>
              ) : null}
            </div>
            <h2 className="font-display mt-1 text-lg font-bold text-foreground">{item.title}</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Provider: {displayPartnerName(item.partnerId, item.fundingPartner ?? item.org)}
            </p>
          </div>
          <div
            className="grid h-16 w-16 shrink-0 place-items-center rounded-full"
            style={{
              background: `conic-gradient(${ringColor} ${progress}%, var(--border) ${progress}% 100%)`,
            }}
            role="img"
            aria-label={`${days} days left`}
          >
            <span className="grid h-12 w-12 place-items-center rounded-full bg-card text-center text-[11px] font-bold leading-tight text-foreground tabular-nums">
              {days}d
              <br />
              left
            </span>
          </div>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-foreground">{item.summary}</p>

        <div className="mt-4">
          <h3 className="text-xs font-bold text-foreground">Who qualifies</h3>
          <ul className="mt-1.5 space-y-1 text-xs text-muted-foreground">
            {(item.eligibilityCriteria?.length
              ? item.eligibilityCriteria
              : ["Eligibility details are awaiting confirmation."]
            ).map((criterion) => (
              <li key={criterion} className="flex items-start gap-1.5">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0B6E4F]" />
                <span>{criterion}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-4">
          <h3 className="text-xs font-bold text-foreground">Steps</h3>
          <ol className="mt-1.5 list-decimal space-y-1 pl-5 text-xs text-muted-foreground">
            {steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </div>

        <div className="mt-5 space-y-2.5 border-t border-border pt-4">
          <p className="text-xs font-medium text-muted-foreground">
            Applying does not guarantee support.
          </p>
          <Button
            type="button"
            variant={applied ? "secondary" : "default"}
            className="min-h-11 w-full"
            disabled={applied}
            onClick={() => {
              applyOpportunity(item.id, item.title);
              toast.info("Checklist saved. Applying does not guarantee support.");
            }}
          >
            {applied ? "Checklist started" : "Start checklist"}
          </Button>
        </div>
      </div>
    </article>
  );
}
