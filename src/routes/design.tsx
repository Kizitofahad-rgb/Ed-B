import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Chip } from "@/components/design/Chip";
import { DeadlineRing } from "@/components/design/DeadlineRing";
import { FloatingNav } from "@/components/design/FloatingNav";
import { OpportunityCard } from "@/components/design/OpportunityCard";
import { PrimaryButton } from "@/components/design/PrimaryButton";
import { PrivacyRings } from "@/components/design/PrivacyRings";
import { ProgressBar } from "@/components/design/ProgressBar";
import { StepLine } from "@/components/design/StepLine";
import { Switch } from "@/components/design/Switch";

export const Route = createFileRoute("/design")({
  head: () => ({
    meta: [{ name: "robots", content: "noindex" }, { title: "Design system preview · Ed-Bridge" }],
  }),
  component: DesignPreview,
});

function DesignPreview() {
  const [reminders, setReminders] = useState(true);
  return (
    <main className="design-preview design-header-glow">
      <div className="design-preview__column">
        <header className="pt-8">
          <p className="design-eyebrow">ED-BRIDGE · PRIVATE BY DEFAULT</p>
          <h1 className="font-display mt-3 text-4xl leading-tight">Design system preview</h1>
          <p className="mt-2 text-sm text-muted">A clear next step, at a glance.</p>
        </header>
        <section className="design-preview__section">
          <h2>Deadline ring</h2>
          <div className="flex flex-wrap items-center gap-3">
            <DeadlineRing deadline="2027-01-15" />
            <DeadlineRing deadline="2026-12-07" />
            <DeadlineRing deadline="2026-11-01" />
          </div>
        </section>
        <section className="design-preview__section">
          <h2>Opportunity</h2>
          <OpportunityCard
            title="Makerere Access Bursary"
            deadline="2026-12-18"
            onClick={() => undefined}
          />
        </section>
        <section className="design-preview__section">
          <h2>Checklist states</h2>
          <div className="flex flex-wrap gap-2">
            <Chip state="done">Profile ready</Chip>
            <Chip state="pending">Transcript needed</Chip>
            <Chip state="neutral">Not started</Chip>
          </div>
        </section>
        <section className="design-preview__section">
          <h2>Reminders</h2>
          <div className="flex items-center justify-between rounded-3xl border border-white/10 bg-surface p-4">
            <span className="text-sm">Deadline reminders</span>
            <Switch checked={reminders} onChange={setReminders} label="Deadline reminders" />
          </div>
        </section>
        <section className="design-preview__section">
          <h2>Primary action</h2>
          <PrimaryButton arrow>View opportunity</PrimaryButton>
        </section>
        <section className="design-preview__section">
          <h2>Privacy, at a glance</h2>
          <PrivacyRings community sponsor />
        </section>
        <section className="design-preview__section">
          <h2>Progress</h2>
          <ProgressBar value={66} label="Application checklist" />
          <div className="mt-5">
            <StepLine current={2} />
          </div>
        </section>
      </div>
      <FloatingNav active="Home" />
    </main>
  );
}
