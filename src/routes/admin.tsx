import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight, CheckCircle2, Database, FileText, Lock, LogIn } from "lucide-react";
import { AppShell } from "@/components/edbridge/AppShell";
import {
  EmptyStateCard,
  SectionHeader,
  ShieldedIdentityBadge,
  StatusBadge,
} from "@/components/edbridge/pieces";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AUDIENCE_META,
  DISBURSEMENT_META,
  PAYOUT_RECIPIENT_TITLE,
  aggregateLedgerTotals,
  displayPartnerName,
  getVerificationGate,
  isPayoutVerificationComplete,
  peopleById,
  ugx,
} from "@/lib/edbridge/data";
import { fetchEvidenceMetaForAdmin } from "@/lib/edbridge/supabaseRepo";
import { useEdBridge } from "@/lib/edbridge/store";
import type { SupportRequest, VerificationState } from "@/lib/edbridge/types";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [{ title: "Human Verification Queue — Ed-Bridge" }],
  }),
  component: AdminScreen,
});

const states: { value: VerificationState; label: string }[] = [
  { value: "pending", label: "Pending Review" },
  { value: "verified", label: "Verified" },
  { value: "needs-info", label: "Needs Info" },
  { value: "rejected", label: "Rejected" },
];

function AdminScreen() {
  const {
    requests,
    updateRequestStatus,
    toggleVerificationGate,
    authReady,
    authUser,
    isAdmin,
    dbSeeded,
    isLiveDb,
    authError,
    signInWithGoogle,
    seedDemoData,
  } = useEdBridge();
  const [filterStatus, setFilterStatus] = useState<VerificationState | null>("pending");
  const [inspected, setInspected] = useState<SupportRequest | null>(null);
  const [evidenceMeta, setEvidenceMeta] = useState<Record<string, unknown> | null>(null);
  const [seeding, setSeeding] = useState(false);

  useEffect(() => {
    if (!inspected || !isAdmin || !isLiveDb) {
      setEvidenceMeta(null);
      return;
    }
    let active = true;
    void fetchEvidenceMetaForAdmin(inspected.id).then((data) => {
      if (active) setEvidenceMeta(data);
    });
    return () => {
      active = false;
    };
  }, [inspected, isAdmin, isLiveDb]);

  const ledgerTotals = useMemo(() => aggregateLedgerTotals(requests), [requests]);

  const filtered = useMemo(() => {
    return filterStatus === null ? requests : requests.filter((r) => r.status === filterStatus);
  }, [requests, filterStatus]);

  if (authReady && !isAdmin) {
    return (
      <AppShell>
        <div className="mx-auto flex w-full max-w-xl flex-col gap-4 px-4 py-12 sm:px-6">
          <div className="rounded-3xl border border-border bg-card p-6 text-center shadow-[var(--shadow-card)]">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-primary/30 bg-accent text-primary">
              <Lock className="h-5 w-5" />
            </div>
            <h1 className="font-display mt-3 text-xl font-bold text-foreground">
              Reviewer Access Required
            </h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              {authUser
                ? `Signed in as ${authUser.email}. Only authorized Ed-Bridge verification reviewers can open private student documents and approve appeals.`
                : "Sign in with an authorized reviewer Google account to review private student records and publish verified tuition appeals."}
            </p>
            {!authUser ? (
              <div className="mt-4 flex flex-col items-center gap-2">
                <Button
                  className="min-h-11 rounded-full px-6 font-bold"
                  onClick={async () => {
                    const ok = await signInWithGoogle();
                    if (ok) toast.success("Signed in — checking reviewer access.");
                  }}
                >
                  <LogIn className="h-4 w-4" /> Sign in with Google
                </Button>
                {authError ? (
                  <p className="max-w-md text-xs leading-relaxed text-destructive">{authError}</p>
                ) : null}
              </div>
            ) : null}
            <div className="mt-4">
              <Link to="/" className="text-xs font-semibold text-primary hover:underline">
                Back to Home feed
              </Link>
            </div>
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-3.5 px-4 py-4 sm:px-6 sm:py-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <SectionHeader
            title="Human Verification Queue"
            subtitle="Inspect private student IDs & fee invoices before requests go live"
          />
          {isAdmin && !dbSeeded ? (
            <Button
              size="sm"
              disabled={seeding}
              onClick={async () => {
                setSeeding(true);
                try {
                  const res = await seedDemoData();
                  if (res.seeded) {
                    toast.success(`Seeded ${res.count} starter campus records into Firestore.`);
                  } else if (res.alreadySeeded) {
                    toast.info("Starter campus data was already seeded.");
                  }
                } catch {
                  toast.error("Could not seed starter records. Check rules & connection.");
                } finally {
                  setSeeding(false);
                }
              }}
              className="min-h-10 rounded-full text-xs font-bold"
            >
              <Database className="h-3.5 w-3.5" />
              {seeding ? "Seeding..." : "Seed sample data (once)"}
            </Button>
          ) : null}
        </div>

        {/* Funds Summary by Channel and by Request */}
        <section className="rounded-2xl border border-border bg-card p-4 shadow-[var(--shadow-card)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-foreground">Funds Totals (Demo)</h2>
            <span className="text-[11px] font-semibold text-muted-foreground">
              Demo payment: no real money moved
            </span>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {ledgerTotals.byChannel.map((ch) => (
              <div key={ch.channel} className="rounded-xl bg-secondary/45 p-2.5 text-xs">
                <p className="text-[11px] text-muted-foreground">{ch.channel}</p>
                <p className="mt-0.5 font-bold text-foreground">{ugx(ch.totalUGX)}</p>
                <p className="text-[11px] text-muted-foreground">{ch.count} gifts</p>
              </div>
            ))}
          </div>
          <div className="mt-3 space-y-1.5 text-xs">
            {ledgerTotals.byRequest
              .filter((r) => r.goalUGX > 0)
              .map((r) => (
                <div
                  key={r.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/80 px-3 py-2"
                >
                  <span className="min-w-0 flex-1 truncate font-medium text-foreground">
                    {r.aliasLabel} · {PAYOUT_RECIPIENT_TITLE[r.payoutRecipient]}
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    Raised {ugx(r.raisedUGX)} / Goal {ugx(r.goalUGX)} · Surplus {ugx(r.surplusUGX)}
                  </span>
                </div>
              ))}
          </div>
        </section>

        <div className="flex gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setFilterStatus(null)}
            className={cn(
              "min-h-11 shrink-0 rounded-full border px-4 text-xs font-bold",
              filterStatus === null
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-foreground",
            )}
          >
            All ({requests.length})
          </button>
          {states.map((st) => {
            const count = requests.filter((r) => r.status === st.value).length;
            return (
              <button
                key={st.value}
                type="button"
                onClick={() => setFilterStatus(st.value)}
                className={cn(
                  "min-h-11 shrink-0 rounded-full border px-4 text-xs font-bold",
                  filterStatus === st.value
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card text-foreground",
                )}
              >
                {st.label} ({count})
              </button>
            );
          })}
        </div>

        {filtered.length === 0 ? (
          <EmptyStateCard
            icon={CheckCircle2}
            title="Queue cleared"
            subtitle={`No requests currently have status "${
              states.find((s) => s.value === filterStatus)?.label ?? "All"
            }".`}
            actionLabel="Show All Requests"
            onAction={() => setFilterStatus(null)}
          />
        ) : (
          <div className="space-y-3">
            {filtered.map((req) => {
              const person = peopleById[req.personId];
              const gate = getVerificationGate(req);
              const allThreeChecked =
                gate.enrolmentVerified && gate.needDocumented && gate.recipientDetailsVerified;
              const payoutReady = isPayoutVerificationComplete(req);
              return (
                <article
                  key={req.id}
                  className="rounded-2xl border border-border bg-card p-4 shadow-[var(--shadow-card)]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-foreground">
                        {person?.name ?? req.aliasLabel}
                      </p>
                      <p className="text-[11px] font-medium text-[#7D93FF]">
                        Public display: {req.aliasLabel}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <StatusBadge status={req.status} />
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[10px] font-bold",
                          payoutReady ? "bg-accent text-primary" : "bg-amber-500/12 text-[#B45309]",
                        )}
                      >
                        Payout: {payoutReady ? "Ready (simulated)" : "Pending verification"}
                      </span>
                    </div>
                  </div>

                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <ShieldedIdentityBadge disclosureLevel={req.disclosureLevel} />
                    {req.referringPartnerName ? (
                      <span className="inline-flex items-center rounded-full bg-accent px-2.5 py-1 text-[11px] font-semibold text-primary">
                        Partner Referral:{" "}
                        {displayPartnerName(req.referringPartnerId, req.referringPartnerName)}
                      </span>
                    ) : null}
                  </div>

                  <h3 className="mt-2 text-sm font-bold text-foreground">{req.title}</h3>
                  <p className="mt-0.5 text-xs text-muted-foreground">{req.need}</p>
                  {req.disclosureLevel !== "shielded-alias" && req.displayPhotoUrl ? (
                    <div className="mt-2.5 flex items-center gap-2.5 rounded-xl border border-border bg-secondary/45 p-2 text-xs">
                      <img
                        src={req.displayPhotoUrl}
                        alt={`Opt-in display photo for ${req.aliasLabel}`}
                        className="h-11 w-11 shrink-0 rounded-lg object-cover object-top"
                      />
                      <span className="text-muted-foreground">
                        <strong className="text-foreground">Opt-in display photo</strong> — will
                        show on the Home feed once verified.
                      </span>
                    </div>
                  ) : null}

                  {/* 3-item Verification Gate */}
                  <div className="mt-3 rounded-xl border border-border bg-secondary/35 p-3">
                    <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
                      3-Step Verification Gate (Required before payout)
                    </p>
                    <div className="grid gap-1.5 sm:grid-cols-3">
                      {(
                        [
                          { key: "enrolmentVerified", label: "Enrolment verified" },
                          { key: "needDocumented", label: "Need documented" },
                          { key: "recipientDetailsVerified", label: "Recipient details verified" },
                        ] as const
                      ).map((item) => (
                        <label
                          key={item.key}
                          className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-border/80 bg-card px-2.5 py-1.5 text-xs font-medium text-foreground"
                        >
                          <input
                            type="checkbox"
                            checked={gate[item.key]}
                            onChange={() => toggleVerificationGate(req.id, item.key)}
                            className="h-4.5 w-4.5 shrink-0 accent-primary"
                          />
                          <span>{item.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <Button
                      variant="outline"
                      onClick={() => setInspected(req)}
                      className="h-11 rounded-xl text-xs"
                    >
                      <FileText className="h-4 w-4" /> Inspect Docs
                    </Button>
                    <Button
                      disabled={req.status === "verified" || !allThreeChecked}
                      onClick={() => {
                        updateRequestStatus(req.id, "verified");
                        toast.success("Request verified — now live on the Home feed");
                      }}
                      className="h-11 rounded-xl text-xs"
                    >
                      {req.status === "verified"
                        ? "Verified"
                        : allThreeChecked
                          ? "Verify & publish"
                          : "Tick 3 checks first"}
                    </Button>
                  </div>

                  {req.status === "verified" && req.category === "Tuition" ? (
                    <Link
                      to="/"
                      className="mt-2 inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-primary/35 bg-accent text-xs font-bold text-primary hover:bg-accent/80"
                    >
                      View live on Home feed
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  ) : null}

                  <div className="mt-1.5 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        updateRequestStatus(req.id, "needs-info");
                        toast.info("Marked Needs Info");
                      }}
                      className="min-h-11 py-1.5 text-xs font-semibold text-[var(--warning)] hover:underline"
                    >
                      Needs Info
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        updateRequestStatus(req.id, "rejected");
                        toast.error("Request rejected");
                      }}
                      className="min-h-11 py-1.5 text-xs font-semibold text-destructive hover:underline"
                    >
                      Reject
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Confidential Reviewer File Modal */}
      <Dialog open={inspected !== null} onOpenChange={(o) => !o && setInspected(null)}>
        <DialogContent className="max-w-md bg-card">
          {inspected ? (
            <>
              <DialogHeader>
                <DialogTitle>Confidential Reviewer File</DialogTitle>
              </DialogHeader>
              <div className="space-y-2 text-xs">
                <p className="font-bold text-foreground">
                  Real Identity (Private):{" "}
                  {typeof evidenceMeta?.realName === "string" && evidenceMeta.realName
                    ? evidenceMeta.realName
                    : (peopleById[inspected.personId]?.name ?? "Student")}
                </p>
                {typeof evidenceMeta?.portalPrn === "string" && evidenceMeta.portalPrn ? (
                  <p className="text-foreground">Portal PRN: {evidenceMeta.portalPrn}</p>
                ) : null}
                {typeof evidenceMeta?.verificationCode === "string" &&
                evidenceMeta.verificationCode ? (
                  <p className="text-foreground">
                    Verification code: {evidenceMeta.verificationCode}
                  </p>
                ) : null}
                <p className="font-semibold text-primary">Private label: {inspected.aliasLabel}</p>
                <p>Who can see this: {AUDIENCE_META[inspected.audienceScope].label}</p>
                <p>Where the money goes: {DISBURSEMENT_META[inspected.disbursementMode].label}</p>
                {inspected.referringPartnerName ? (
                  <p className="font-semibold text-[var(--success)]">
                    Partner Referral Channel:{" "}
                    {displayPartnerName(
                      inspected.referringPartnerId,
                      inspected.referringPartnerName,
                    )}
                  </p>
                ) : null}
                <hr className="border-border" />
                <p>
                  • Evidence record:{" "}
                  {typeof evidenceMeta?.fileLabel === "string"
                    ? evidenceMeta.fileLabel
                    : "Metadata only (no raw ID image stored in DB)"}
                </p>
                <p>• Voluntary Informed Consent &amp; Non-Guarantee Notice: Confirmed</p>
                <p className="font-semibold text-[var(--success)]">
                  • Classmate Privacy: Protected (Never leaked publicly)
                </p>
              </div>
              <DialogFooter>
                <Button variant="ghost" onClick={() => setInspected(null)}>
                  Close
                </Button>
                <Button
                  disabled={
                    !getVerificationGate(inspected).enrolmentVerified ||
                    !getVerificationGate(inspected).needDocumented ||
                    !getVerificationGate(inspected).recipientDetailsVerified
                  }
                  onClick={() => {
                    updateRequestStatus(inspected.id, "verified");
                    setInspected(null);
                    toast.success("Approved and verified — now live on Home feed");
                  }}
                >
                  Approve &amp; Verify
                </Button>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
