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
  const [remindersOn, setRemindersOn] = useState(true);
  const [remindersOff, setRemindersOff] = useState(false);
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
          <h2>Opportunity card states</h2>
          <OpportunityCard
            title="Makerere Access Bursary"
            deadline="2026-12-18"
            onClick={() => undefined}
          />
          <div className="mt-3">
            <OpportunityCard
              title="Student Research Award"
              deadline="2027-01-15"
              onClick={() => undefined}
            />
          </div>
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
          <div className="flex flex-col gap-2 rounded-3xl border border-white/10 bg-surface p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm">Reminders on</span>
              <Switch checked={remindersOn} onChange={setRemindersOn} label="Reminders on" />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm">Reminders off</span>
              <Switch checked={remindersOff} onChange={setRemindersOff} label="Reminders off" />
            </div>
          </div>
        </section>
        <section className="design-preview__section">
          <h2>Primary action states</h2>
          <PrimaryButton arrow>View opportunity</PrimaryButton>
          <div className="mt-3">
            <PrimaryButton>Continue</PrimaryButton>
          </div>
        </section>
        <section className="design-preview__section">
          <h2>Privacy ring states</h2>
          <div className="space-y-4">
            <div>
              <p className="mb-2 text-xs text-muted">Private only</p>
              <PrivacyRings />
            </div>
            <div>
              <p className="mb-2 text-xs text-muted">Community opted in</p>
              <PrivacyRings community />
            </div>
            <div>
              <p className="mb-2 text-xs text-muted">Sponsor sharing enabled</p>
              <PrivacyRings sponsor />
            </div>
            <div>
              <p className="mb-2 text-xs text-muted">Community and sponsor</p>
              <PrivacyRings community sponsor />
            </div>
          </div>
        </section>
        <section className="design-preview__section">
          <h2>Progress and steps</h2>
          <div className="space-y-4">
            <ProgressBar value={0} label="Not started" />
            <ProgressBar value={66} label="In progress" />
            <ProgressBar value={100} label="Complete" />
          </div>
          <div className="mt-5 space-y-4">
            <StepLine current={1} />
            <StepLine current={2} />
            <StepLine current={3} />
          </div>
        </section>
        <section className="design-preview__section">
          <h2>Navigation active states</h2>
          <div className="space-y-3">
            <FloatingNav active="Home" mode="inline" label="Home active example" />
            <FloatingNav active="Saved" mode="inline" label="Saved active example" />
            <FloatingNav active="Me" mode="inline" label="Me active example" />
          </div>
        </section>
      </div>
      <FloatingNav active="Home" />
    </main>
  );
}
