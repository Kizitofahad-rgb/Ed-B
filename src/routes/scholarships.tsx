import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell, PageHeader } from "@/components/edbridge/AppShell";
import { Button } from "@/components/ui/button";
import { daysUntil, deadlineProgress } from "@/lib/dates";
import { useEdBridge } from "@/lib/edbridge/store";
import { displayPartnerName } from "@/lib/edbridge/data";
import type { Opportunity } from "@/lib/edbridge/types";
import { toast } from "sonner";

export const Route = createFileRoute("/scholarships")({
  head: () => ({ meta: [{ title: "Scholarships & Partners · Ed-Bridge" }] }),
  component: ScholarshipsPage,
});

function ScholarshipsPage() {
  const { opportunities } = useEdBridge();
  const scholarships = opportunities.filter((item) => item.kind === "Scholarship");
  return (
    <AppShell>
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-5 px-4 py-6 sm:px-6">
        <PageHeader
          eyebrow="PILLAR 3 · OPPORTUNITIES"
          title="Scholarships & partners"
          subtitle="Review the provider, eligibility, deadline, and application steps before you decide."
        />
        <nav aria-label="Explore opportunities" className="flex gap-2 border-b border-border pb-3">
          <Link
            to="/businesses"
            className="inline-flex min-h-11 items-center rounded-full border border-border px-4 py-2 text-sm font-semibold text-foreground"
          >
            Businesses
          </Link>
          <Link
            to="/scholarships"
            className="inline-flex min-h-11 items-center rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
          >
            Scholarships
          </Link>
        </nav>
        {scholarships.length === 0 ? (
          <p className="rounded-2xl border border-border bg-card p-5 text-sm text-muted-foreground">
            No scholarship opportunities are available yet.
          </p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {scholarships.map((item) => (
              <ScholarshipCard key={item.id} item={item} />
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}

function ScholarshipCard({ item }: { item: Opportunity }) {
  const { appliedOpportunities, applyOpportunity } = useEdBridge();
  const applied = appliedOpportunities.includes(item.id);
  const computed = item.deadlineDate ? daysUntil(item.deadlineDate) : Number.NaN;
  const days = Number.isFinite(computed) ? Math.max(0, computed) : Math.max(0, item.closesInDays);
  const progress = Math.max(5, deadlineProgress(days, 30));
  const closingSoon = days <= 14;
  const ringColor = closingSoon ? "#F59E0B" : "var(--primary)";
  const steps = item.applicationSteps?.length
    ? item.applicationSteps
    : ["Review eligibility", "Prepare required documents", "Submit to the provider"];
  return (
    <article className="rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-card)]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-primary">
              Scholarship
            </p>
            {closingSoon ? (
              <span className="rounded-full bg-[#FEF3C7] px-2 py-0.5 text-[10px] font-bold text-[#78350F] dark:bg-[#78350F]/45 dark:text-[#FCD34D]">
                Closing soon
              </span>
            ) : null}
          </div>
          <h2 className="mt-1 text-lg font-bold text-foreground">{item.title}</h2>
          <p className="mt-1 text-xs text-muted-foreground">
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
          <span className="grid h-12 w-12 place-items-center rounded-full bg-card text-center text-[10px] font-semibold text-foreground">
            {days}d<br />
            left
          </span>
        </div>
      </div>
      <p className="mt-3 text-sm text-foreground">{item.summary}</p>
      <div className="mt-4">
        <h3 className="text-xs font-bold text-foreground">Eligibility</h3>
        <ul className="mt-1 list-disc space-y-1 pl-5 text-xs text-muted-foreground">
          {(item.eligibilityCriteria?.length
            ? item.eligibilityCriteria
            : ["Eligibility details are awaiting confirmation."]
          ).map((criterion) => (
            <li key={criterion}>{criterion}</li>
          ))}
        </ul>
      </div>
      <div className="mt-4">
        <h3 className="text-xs font-bold text-foreground">Application steps</h3>
        <ol className="mt-1 list-decimal space-y-1 pl-5 text-xs text-muted-foreground">
          {steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </div>
      <p className="mt-4 rounded-xl bg-secondary p-3 text-xs font-medium text-foreground">
        Applying does not guarantee support.
      </p>
      <Button
        type="button"
        variant="outline"
        className="mt-3 h-11 w-full"
        disabled={applied}
        onClick={() => {
          applyOpportunity(item.id, item.title);
          toast.info("Application checklist started. Applying does not guarantee support.");
        }}
      >
        {applied ? "Checklist started" : "Start application checklist"}
      </Button>
    </article>
  );
}
