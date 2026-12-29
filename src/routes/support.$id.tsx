import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Flag,
  Heart,
  Landmark,
  Lock,
  Megaphone,
  Receipt,
  SearchX,
  Share2,
} from "lucide-react";
import { AppShell } from "@/components/edbridge/AppShell";
import { MintConnectionRipple } from "@/components/edbridge/MintConnectionRipple";
import { ShieldedBroadcastStudioDialog } from "@/components/edbridge/ShieldedBroadcastStudio";
import { VerifiedSupporterTick } from "@/components/edbridge/VerifiedSupporterTick";
import {
  DisbursementPill,
  EmptyStateCard,
  MatchingSponsorStrip,
  Progress,
  SectionHeader,
  ShieldedIdentityBadge,
  StatusBadge,
  UserAvatar,
  VerificationChecks,
} from "@/components/edbridge/pieces";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AUDIENCE_META,
  FUNDING_STATUS_LABEL,
  GIFT_CHANNELS,
  PAYOUT_RECIPIENT_TITLE,
  REQUEST_ID_ALIAS,
  SURPLUS_POLICY,
  SURPLUS_POLICY_TEXT,
  displayMatchingSponsor,
  displayPartnerName,
  formatSurplusDisclosure,
  getStudentVerificationSteps,
  isPayoutVerificationComplete,
  peopleById,
  recipientAgreementNote,
  summarizeLedger,
  ugx,
} from "@/lib/edbridge/data";
import { useEdBridge } from "@/lib/edbridge/store";
import type { GiftChannel, Privacy, SupportType } from "@/lib/edbridge/types";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export const Route = createFileRoute("/support/$id")({
  head: () => ({
    meta: [{ title: "Support Request — Ed-Bridge" }],
  }),
  component: SupportDetailScreen,
});

const SUPPORT_LABEL_MAP: Record<Exclude<SupportType, "financial">, string> = {
  mentorship: "Mentorship",
  resource: "Resource",
  opportunity: "Opportunity",
  referral: "Referral",
  amplification: "Amplification",
};

function SupportDetailScreen() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const { requests, allyCertificate, supportFinancially, offerSupport, postRequestUpdate } =
    useEdBridge();

  const resolvedId = REQUEST_ID_ALIAS[id] ?? id;
  const request = requests.find((r) => r.id === resolvedId);

  const [showFinancialDialog, setShowFinancialDialog] = useState(false);
  const [selectedNonCashType, setSelectedNonCashType] = useState<Exclude<
    SupportType,
    "financial"
  > | null>(null);
  const [showPostUpdateDialog, setShowPostUpdateDialog] = useState(false);
  const [showBroadcastStudio, setShowBroadcastStudio] = useState(false);
  const [showReportDialog, setShowReportDialog] = useState(false);
  const [recentRipple, setRecentRipple] = useState<string | null>(null);

  // Financial Demo Gift Modal State
  const [amountText, setAmountText] = useState("50000");
  const [channel, setChannel] = useState<GiftChannel>("MTN MoMo");
  const [finPrivacy, setFinPrivacy] = useState<Privacy>("recognized");
  const [finNote, setFinNote] = useState("");
  const [finError, setFinError] = useState<string | null>(null);

  // Non-Cash Modal State
  const [nonCashNote, setNonCashNote] = useState("");
  const [nonCashPrivacy, setNonCashPrivacy] = useState<Privacy>("recognized");

  // Post Update Modal State
  const [updateTag, setUpdateTag] = useState("Thank-You Update");
  const [updateMessage, setUpdateMessage] = useState("");
  const [updateGratitude, setUpdateGratitude] = useState(true);
  const [updateError, setUpdateError] = useState<string | null>(null);

  // Report a concern local state
  const [reportReason, setReportReason] = useState("Invoice or goal needs review");
  const [reportDetail, setReportDetail] = useState("");
  const [reportSubmitted, setReportSubmitted] = useState(false);

  if (!request) {
    return (
      <AppShell>
        <div className="mx-auto max-w-2xl px-4 py-12">
          <EmptyStateCard
            icon={SearchX}
            title="Request unavailable"
            subtitle="This support request may have been removed or archived."
            actionLabel="Go back"
            onAction={() => navigate({ to: "/explore-support" })}
          />
        </div>
      </AppShell>
    );
  }

  const person = peopleById[request.personId];
  const isShielded = request.disclosureLevel === "shielded-alias";
  const displayName = isShielded ? request.aliasLabel : (person?.name ?? request.aliasLabel);
  const ledgerSummary = summarizeLedger(request);
  const agreementNote = recipientAgreementNote(request.payoutRecipient);
  const surplusDisclosure = formatSurplusDisclosure(
    ledgerSummary.goalUGX,
    request.payoutRecipient,
    SURPLUS_POLICY,
  );
  const goalReached =
    request.fundingStatus === "goal_reached" ||
    (ledgerSummary.goalUGX > 0 && ledgerSummary.raisedUGX >= ledgerSummary.goalUGX);

  const nonFinancialTypes: { type: Exclude<SupportType, "financial">; label: string }[] = [
    { type: "mentorship", label: "Offer 1-on-1 Mentorship" },
    { type: "resource", label: "Lend Laptop / Textbooks" },
    { type: "opportunity", label: "Refer Student Business / Opportunity" },
    { type: "referral", label: "Make Warm Alumni Referral" },
    { type: "amplification", label: "Amplify to Alumni Circle" },
  ];

  return (
    <AppShell>
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-5 px-4 py-6 sm:px-6 lg:px-8">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigate({ to: "/explore-support" })}
              aria-label="Back"
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-card text-foreground hover:bg-secondary"
            >
              <ArrowLeft className="h-4.5 w-4.5" />
            </button>
            <h1 className="font-display text-lg font-bold">
              {isShielded ? "Private Student Request" : "Support Request"}
            </h1>
          </div>

          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowBroadcastStudio(true)}
              className="min-h-11 rounded-full text-xs"
            >
              <Share2 className="h-3.5 w-3.5 text-primary" /> Broadcast Card
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowPostUpdateDialog(true)}
              className="min-h-11 text-primary"
            >
              <Megaphone className="h-4 w-4" /> Post Update
            </Button>
          </div>
        </div>

        {/* Identity & Privacy Card */}
        <section className="rounded-[18px] border border-border bg-card p-4 shadow-[var(--shadow-card)] sm:p-5">
          <div className="flex items-center gap-3">
            <UserAvatar
              name={displayName}
              size={54}
              isShielded={isShielded}
              photoKey={isShielded ? undefined : person?.photoKey}
            />
            <div className="min-w-0 flex-1">
              <h2 className="text-base font-bold text-foreground">{displayName}</h2>
              <p className="text-xs text-muted-foreground">
                {isShielded
                  ? `Private by default · Who can see this: ${AUDIENCE_META[request.audienceScope].label}`
                  : (person?.headline ?? "Makerere University")}
              </p>
            </div>
            <StatusBadge status={request.status} />
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            <ShieldedIdentityBadge disclosureLevel={request.disclosureLevel} />
            <DisbursementPill mode={request.disbursementMode} />
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold",
                goalReached ? "bg-accent text-primary" : "bg-secondary text-foreground",
              )}
            >
              {goalReached ? <CheckCircle2 className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
              {FUNDING_STATUS_LABEL[request.fundingStatus]}
            </span>
            {request.referringPartnerName ? (
              <span className="inline-flex items-center gap-1 rounded-lg bg-accent px-2.5 py-1 text-[11px] font-semibold text-primary">
                Consented Referral:{" "}
                {displayPartnerName(request.referringPartnerId, request.referringPartnerName)}
              </span>
            ) : null}
          </div>

          {!isShielded && request.displayPhotoUrl ? (
            <div className="mt-4 overflow-hidden rounded-2xl bg-secondary">
              <img
                src={request.displayPhotoUrl}
                alt={`${displayName} appeal portrait`}
                className="aspect-[16/10] w-full object-cover object-top"
              />
            </div>
          ) : null}

          {request.status === "pending" ? (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#f5c97b]/30 bg-[#f5c97b]/10 px-3.5 py-2.5 text-xs">
              <span className="font-semibold text-[#f5c97b]">
                Awaiting verification — hidden from the Home feed until approved.
              </span>
              <Link
                to="/admin"
                className="font-bold text-foreground underline underline-offset-2 hover:text-primary"
              >
                Open Verification Queue
              </Link>
            </div>
          ) : null}

          {isShielded ? (
            <div
              className="mt-3 flex items-start gap-2 rounded-[10px] p-3 text-xs leading-relaxed"
              style={{ backgroundColor: "var(--shield-bg)", color: "var(--shield-fg)" }}
            >
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <span>
                Only the Ed-Bridge team sees the student portal slip, never donors or classmates.
              </span>
            </div>
          ) : null}

          <h3 className="mt-4 text-lg font-extrabold text-foreground sm:text-xl">
            {request.title}
          </h3>
          <p className="mt-1.5 text-sm text-foreground">{request.need}</p>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{request.why}</p>

          {displayMatchingSponsor(request) ? (
            <div className="mt-3">
              <MatchingSponsorStrip text={displayMatchingSponsor(request)!} />
            </div>
          ) : null}

          {ledgerSummary.goalUGX > 0 ? (
            <div className="mt-4 space-y-2.5">
              <Progress raised={ledgerSummary.raisedUGX} needed={ledgerSummary.goalUGX} />
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                <span>
                  {request.supporters} supporters · {request.deadlineDays} days left
                </span>
                <span>
                  Where the money goes:{" "}
                  <strong className="text-foreground">
                    {PAYOUT_RECIPIENT_TITLE[request.payoutRecipient]}
                    {request.payoutRecipient === "institution" ? " (Makerere PRN)" : ""}
                  </strong>
                  {agreementNote ? ` · ${agreementNote}` : ""}
                </span>
              </div>

              {goalReached ? (
                <div className="rounded-xl border border-primary/35 bg-accent p-3 text-xs text-foreground">
                  <strong>Goal reached.</strong> Every shilling up to {ugx(ledgerSummary.goalUGX)}{" "}
                  goes to {PAYOUT_RECIPIENT_TITLE[request.payoutRecipient].toLowerCase()}. Extra
                  gifts ({ugx(ledgerSummary.surplusUGX)}) follow the surplus policy below.
                </div>
              ) : null}

              {/* Plain-language Surplus & Demo disclosure */}
              <div className="rounded-xl border border-border bg-secondary/50 p-3 text-xs leading-relaxed text-foreground">
                <p className="font-bold">How gifts and surplus work</p>
                <p className="mt-1 text-muted-foreground">{surplusDisclosure}</p>
                <p className="mt-1.5 font-semibold text-primary">
                  Demo payment: no real money moved.
                </p>
              </div>
            </div>
          ) : null}
        </section>

        {/* Verification Progress (3 ticks) + Detailed Checks */}
        <section className="rounded-2xl border border-border bg-card p-4 shadow-[var(--shadow-card)] sm:p-5">
          <h2 className="text-sm font-bold text-foreground">Where this request stands</h2>
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            {getStudentVerificationSteps(request).map((st) => (
              <div
                key={st.key}
                className={cn(
                  "flex items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold",
                  st.done ? "bg-accent text-primary" : "bg-secondary/60 text-muted-foreground",
                )}
              >
                <CheckCircle2
                  className={cn(
                    "h-4 w-4 shrink-0",
                    st.done ? "text-primary" : "text-muted-foreground/50",
                  )}
                />
                <span>{st.label}</span>
              </div>
            ))}
          </div>
          <div className="mt-3 border-t border-border pt-3">
            <VerificationChecks checks={request.checks} />
          </div>
        </section>

        {recentRipple ? (
          <MintConnectionRipple recipientName={displayName} actionLabel={recentRipple} />
        ) : null}

        {/* Choose How to Help */}
        <section className="rounded-3xl border border-border bg-card p-5 shadow-[var(--shadow-card)]">
          <h2 className="font-display text-base font-bold text-foreground">Choose How to Help</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Every action — demo gift or non-cash support — is logged in your Impact Passport.
          </p>

          <div className="mt-3.5 space-y-2">
            {ledgerSummary.goalUGX > 0 ? (
              <Button
                onClick={() => {
                  setFinError(null);
                  setShowFinancialDialog(true);
                }}
                className="h-12 w-full rounded-xl font-bold"
              >
                <Landmark className="h-4.5 w-4.5" />
                Send a Demo Gift (Recipient: {PAYOUT_RECIPIENT_TITLE[request.payoutRecipient]})
              </Button>
            ) : null}

            <Button
              variant="outline"
              onClick={() => setShowBroadcastStudio(true)}
              className="h-auto min-h-12 w-full justify-between rounded-xl border-primary/40 bg-accent px-4 py-2.5 text-left"
            >
              <div>
                <p className="text-xs font-bold text-foreground">
                  Broadcast Shielded Card (WhatsApp / IG / TikTok)
                </p>
                <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-primary">
                  <Award className="h-3 w-3" />
                  {allyCertificate.unlocked
                    ? "LinkedIn Certificate Unlocked · Keep amplifying"
                    : `${allyCertificate.totalShares}/${allyCertificate.requiredForCert} shares · ${allyCertificate.remainingSteps} more steps to LinkedIn Certificate`}
                </p>
              </div>
              <Share2 className="h-4 w-4 shrink-0 text-primary" />
            </Button>

            {nonFinancialTypes.map(({ type, label }) => (
              <Button
                key={type}
                variant="outline"
                onClick={() => {
                  setNonCashNote("");
                  setSelectedNonCashType(type);
                }}
                className="h-12 w-full justify-between rounded-xl px-4 text-left"
              >
                <span>{label}</span>
                <ArrowRight className="h-4 w-4 text-muted-foreground" />
              </Button>
            ))}
          </div>
        </section>

        {/* Funds Record */}
        {ledgerSummary.goalUGX > 0 ? (
          <section className="rounded-2xl border border-border bg-card p-4 shadow-[var(--shadow-card)] sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Receipt className="h-4.5 w-4.5 text-primary" />
                <h2 className="text-sm font-bold text-foreground">Funds record (Demo)</h2>
              </div>
              <span className="text-xs font-semibold text-muted-foreground">
                Payout status:{" "}
                {isPayoutVerificationComplete(request)
                  ? "Verified (simulated)"
                  : "Pending verification"}
              </span>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-secondary/45 p-3 text-xs">
              <div>
                <p className="text-[11px] text-muted-foreground">Gifts recorded</p>
                <p className="font-bold text-foreground">{ugx(ledgerSummary.raisedUGX)}</p>
              </div>
              <div>
                <p className="text-[11px] text-muted-foreground">
                  To {PAYOUT_RECIPIENT_TITLE[request.payoutRecipient]} (planned)
                </p>
                <p className="font-bold text-primary">{ugx(ledgerSummary.payoutUGX)}</p>
              </div>
              <div>
                <p className="text-[11px] text-muted-foreground">Surplus ({SURPLUS_POLICY})</p>
                <p className="font-bold text-foreground">{ugx(ledgerSummary.surplusUGX)}</p>
              </div>
            </div>

            <div className="mt-3 space-y-2 text-xs">
              {ledgerSummary.gifts.map((g) => (
                <div
                  key={g.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border px-3 py-2"
                >
                  <div>
                    <p className="inline-flex items-center gap-1 font-semibold text-foreground">
                      Gift · {g.channel} ({g.reference})
                      {g.donorVerifiedTick ? <VerifiedSupporterTick size="xs" /> : null}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {g.time}
                      {g.maskedPhone ? ` · ${g.maskedPhone}` : ""}
                      {g.prn ? ` · PRN #${g.prn}` : ""}
                      {g.otpReceipt ? ` · OTP ${g.otpReceipt}` : ""}
                      {g.platformTipUGX && g.platformTipUGX > 0
                        ? ` · +${ugx(g.platformTipUGX)} tip`
                        : ""}
                    </p>
                  </div>
                  <span className="font-bold text-foreground">{ugx(g.amount)}</span>
                </div>
              ))}

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary/25 bg-accent px-3 py-2">
                <div>
                  <p className="font-semibold text-foreground">
                    Planned payout to {PAYOUT_RECIPIENT_TITLE[ledgerSummary.payoutEntry.recipient]}{" "}
                    ({ledgerSummary.payoutEntry.reference})
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {ledgerSummary.payoutEntry.time}
                    {agreementNote ? ` · ${agreementNote}` : ""}
                  </p>
                </div>
                <span className="font-bold text-primary">{ugx(ledgerSummary.payoutUGX)}</span>
              </div>

              {ledgerSummary.surplusUGX > 0 ? (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-secondary/40 px-3 py-2">
                  <div>
                    <p className="font-semibold text-foreground">
                      Surplus ({ledgerSummary.surplusEntry.reference})
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      Policy ({SURPLUS_POLICY}): extra {SURPLUS_POLICY_TEXT[SURPLUS_POLICY]}
                    </p>
                  </div>
                  <span className="font-bold text-foreground">{ugx(ledgerSummary.surplusUGX)}</span>
                </div>
              ) : null}
            </div>
          </section>
        ) : null}

        {/* Milestones & Student Updates */}
        <SectionHeader
          title="Milestones & Student Updates"
          subtitle="Progress notes and thank-you updates shared with supporters"
          actionLabel="Add update"
          onActionClick={() => setShowPostUpdateDialog(true)}
        />

        {request.updates.length === 0 ? (
          <EmptyStateCard
            icon={Clock}
            title="No milestone updates yet"
            subtitle="Milestones trigger at 50%, 75%, and Goal reached, or the student can post a progress note."
            actionLabel="Post update now"
            onAction={() => setShowPostUpdateDialog(true)}
          />
        ) : (
          <div className="space-y-2.5">
            {request.updates.map((u) => (
              <div
                key={u.id}
                className={cn(
                  "rounded-[14px] border border-border p-3.5",
                  u.isGratitude ? "bg-[var(--connection)]/10" : "bg-card",
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold",
                      u.isGratitude
                        ? "bg-[#0d1418] text-primary"
                        : "bg-primary text-primary-foreground",
                    )}
                  >
                    {u.isGratitude ? <Heart className="h-3 w-3" /> : null}
                    {u.milestoneTag}
                  </span>
                  <span className="text-[11px] text-muted-foreground">{u.date}</span>
                </div>
                <p className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-foreground">
                  {u.authorLabel}
                  {u.authorVerifiedTick ? <VerifiedSupporterTick size="xs" /> : null}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{u.message}</p>
              </div>
            ))}
          </div>
        )}

        {/* Safeguards & Report a Concern */}
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-secondary/40 p-4 text-xs">
          <div className="min-w-0 flex-1 space-y-1">
            <p className="font-semibold text-foreground">
              If a request is found to be false, gifts are refunded where possible.
            </p>
            <p className="text-muted-foreground">
              Spot an inaccurate invoice or concern? Flag it quietly for human review.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setReportSubmitted(false);
              setShowReportDialog(true);
            }}
            className="min-h-11 shrink-0"
          >
            <Flag className="h-4 w-4" /> Report a concern
          </Button>
        </section>

        {/* One clear next step */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4">
          <p className="text-sm font-semibold text-foreground">Want to see other verified needs?</p>
          <Button
            variant="outline"
            onClick={() => navigate({ to: "/explore-support" })}
            className="min-h-11"
          >
            See all requests <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Demo Gift Confirmation Dialog */}
      <Dialog open={showFinancialDialog} onOpenChange={setShowFinancialDialog}>
        <DialogContent className="max-w-md bg-card">
          <DialogHeader>
            <DialogTitle>Send a Demo Gift</DialogTitle>
            <DialogDescription>
              Demo payment: no real money moved. Recipient:{" "}
              {PAYOUT_RECIPIENT_TITLE[request.payoutRecipient]}
              {agreementNote ? ` (${agreementNote})` : ""}.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div className="grid grid-cols-4 gap-2">
              {[
                { val: "10000", lbl: "10k" },
                { val: "25000", lbl: "25k" },
                { val: "50000", lbl: "50k" },
                { val: "100000", lbl: "100k" },
              ].map((preset) => (
                <button
                  key={preset.val}
                  type="button"
                  onClick={() => {
                    setAmountText(preset.val);
                    setFinError(null);
                  }}
                  className={cn(
                    "min-h-11 rounded-lg border py-1.5 text-xs font-semibold",
                    amountText === preset.val
                      ? "border-primary bg-primary/20 text-foreground"
                      : "border-border bg-secondary/40 text-muted-foreground",
                  )}
                >
                  {preset.lbl}
                </button>
              ))}
            </div>

            <div>
              <label className="text-xs font-semibold text-foreground">Amount (UGX)</label>
              <input
                type="number"
                value={amountText}
                onChange={(e) => {
                  setAmountText(e.target.value.replace(/\D/g, ""));
                  setFinError(null);
                }}
                className="mt-1 h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-foreground">Gift Channel (Demo)</p>
              <div className="grid grid-cols-2 gap-2">
                {GIFT_CHANNELS.map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setChannel(option)}
                    className={cn(
                      "flex min-h-11 items-center rounded-xl border px-3 py-2 text-left text-xs font-medium",
                      channel === option
                        ? "border-primary bg-primary/15 text-foreground"
                        : "border-border bg-secondary/35 text-muted-foreground",
                    )}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-border bg-secondary/50 p-3 text-[11px] leading-relaxed text-foreground">
              <p className="font-bold">Surplus &amp; Demo Disclosure</p>
              <p className="mt-0.5 text-muted-foreground">{surplusDisclosure}</p>
              <p className="mt-1 font-semibold text-primary">Demo payment: no real money moved.</p>
            </div>

            <div>
              <label className="text-xs font-semibold text-foreground">
                Encouragement note (optional)
              </label>
              <textarea
                rows={2}
                value={finNote}
                onChange={(e) => setFinNote(e.target.value)}
                placeholder="Focus on your exams — we are cheering for you."
                className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
              />
            </div>

            <label className="flex min-h-11 items-center justify-between text-xs text-foreground">
              <span>Keep my name private</span>
              <input
                type="checkbox"
                checked={finPrivacy === "private"}
                onChange={(e) => setFinPrivacy(e.target.checked ? "private" : "recognized")}
                className="h-5 w-5 accent-primary"
              />
            </label>

            {finError ? <p className="text-xs font-semibold text-destructive">{finError}</p> : null}
          </div>

          <DialogFooter>
            <Button
              variant="ghost"
              onClick={() => setShowFinancialDialog(false)}
              className="min-h-11"
            >
              Cancel
            </Button>
            <Button
              className="min-h-11"
              onClick={() => {
                const amt = Number(amountText);
                if (!Number.isFinite(amt) || amt < 1000) {
                  setFinError("Enter at least UGX 1,000.");
                  return;
                }
                supportFinancially(request.id, amt, finPrivacy, channel, finNote);
                setShowFinancialDialog(false);
                setRecentRipple(`Demo gift ${ugx(amt)} via ${channel} (no real money moved)`);
                toast.info(
                  `Demo payment: no real money moved. Recorded ${ugx(amt)} via ${channel}.`,
                );
              }}
            >
              Confirm Demo Gift
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Non-Cash Support Dialog */}
      <Dialog
        open={selectedNonCashType !== null}
        onOpenChange={(open) => !open && setSelectedNonCashType(null)}
      >
        <DialogContent className="max-w-md bg-card">
          <DialogHeader>
            <DialogTitle>
              Offer {selectedNonCashType ? SUPPORT_LABEL_MAP[selectedNonCashType] : "Support"}
            </DialogTitle>
            <DialogDescription>
              Describe how you can help. Your contribution is logged on your Impact Passport.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <textarea
              rows={3}
              value={nonCashNote}
              onChange={(e) => setNonCashNote(e.target.value)}
              placeholder="e.g., Happy to review your CV & host a 30-min mock interview"
              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
            />
            <label className="flex min-h-11 items-center justify-between text-xs text-foreground">
              <span>Recognized in Impact Passport</span>
              <input
                type="checkbox"
                checked={nonCashPrivacy !== "private"}
                onChange={(e) => setNonCashPrivacy(e.target.checked ? "recognized" : "private")}
                className="h-5 w-5 accent-primary"
              />
            </label>
          </div>

          <DialogFooter>
            <Button
              variant="ghost"
              onClick={() => setSelectedNonCashType(null)}
              className="min-h-11"
            >
              Cancel
            </Button>
            <Button
              className="min-h-11"
              onClick={() => {
                if (!selectedNonCashType) return;
                offerSupport(request.id, selectedNonCashType, nonCashPrivacy, nonCashNote);
                setRecentRipple(
                  `Offered ${SUPPORT_LABEL_MAP[selectedNonCashType]} to ${displayName}`,
                );
                setSelectedNonCashType(null);
                toast.success("Support offer recorded in Impact Passport");
              }}
            >
              Send Offer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Post Milestone / Thank-You Dialog */}
      <Dialog open={showPostUpdateDialog} onOpenChange={setShowPostUpdateDialog}>
        <DialogContent className="max-w-md bg-card">
          <DialogHeader>
            <DialogTitle>Share Progress or Thank You</DialogTitle>
          </DialogHeader>

          <div className="space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {[
                { label: "Thank-You Update", grat: true },
                { label: "Exam Progress", grat: false },
                { label: "Receipt Ready", grat: false },
              ].map((t) => (
                <button
                  key={t.label}
                  type="button"
                  onClick={() => {
                    setUpdateTag(t.label);
                    setUpdateGratitude(t.grat);
                  }}
                  className={cn(
                    "min-h-11 rounded-lg border px-3 py-1.5 text-xs font-semibold",
                    updateTag === t.label
                      ? "border-primary bg-primary/20 text-foreground"
                      : "border-border bg-secondary/40 text-muted-foreground",
                  )}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <textarea
              rows={3}
              value={updateMessage}
              onChange={(e) => {
                setUpdateMessage(e.target.value);
                setUpdateError(null);
              }}
              placeholder="Share an academic milestone or thank supporters…"
              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
            />
            {updateError ? (
              <p className="text-xs font-semibold text-destructive">{updateError}</p>
            ) : null}
          </div>

          <DialogFooter>
            <Button
              variant="ghost"
              onClick={() => setShowPostUpdateDialog(false)}
              className="min-h-11"
            >
              Cancel
            </Button>
            <Button
              className="min-h-11"
              onClick={() => {
                if (updateMessage.trim().length < 10) {
                  setUpdateError("Please enter at least 10 characters.");
                  return;
                }
                postRequestUpdate(request.id, updateTag, updateMessage.trim(), updateGratitude);
                setUpdateMessage("");
                setShowPostUpdateDialog(false);
                toast.success("Update published to supporters");
              }}
            >
              Publish Update
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Report a Concern Dialog */}
      <Dialog open={showReportDialog} onOpenChange={setShowReportDialog}>
        <DialogContent className="max-w-md bg-card">
          <DialogHeader>
            <DialogTitle>Report a concern</DialogTitle>
            <DialogDescription>
              If a request is found to be false, gifts are refunded where possible. Reports are
              reviewed quietly by human verification staff.
            </DialogDescription>
          </DialogHeader>

          {reportSubmitted ? (
            <div className="rounded-xl bg-accent p-4 text-xs text-foreground">
              <p className="font-bold">Concern noted for review (demo)</p>
              <p className="mt-1">
                Thank you. This prototype logs concerns in your current session; in production a
                human reviewer inspects the verification documents and freezes payouts if needed.
              </p>
            </div>
          ) : (
            <div className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-foreground">Reason</label>
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="mt-1 h-11 w-full rounded-xl border border-border bg-background px-3 text-xs text-foreground"
                >
                  <option>Invoice or goal needs review</option>
                  <option>Possible duplicate or inaccurate details</option>
                  <option>Privacy / identity exposure concern</option>
                </select>
              </div>
              <div>
                <label className="font-semibold text-foreground">Details (optional)</label>
                <textarea
                  rows={3}
                  value={reportDetail}
                  onChange={(e) => setReportDetail(e.target.value)}
                  placeholder="Share what looks wrong so a reviewer can inspect…"
                  className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground"
                />
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="ghost" onClick={() => setShowReportDialog(false)} className="min-h-11">
              Close
            </Button>
            {!reportSubmitted ? (
              <Button
                className="min-h-11"
                onClick={() => {
                  setReportSubmitted(true);
                  setReportDetail("");
                  toast.info("Concern logged for verification review (demo)");
                }}
              >
                Submit concern
              </Button>
            ) : null}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ShieldedBroadcastStudioDialog
        open={showBroadcastStudio}
        onOpenChange={setShowBroadcastStudio}
        target={{ kind: "support-request", request }}
      />
    </AppShell>
  );
}
