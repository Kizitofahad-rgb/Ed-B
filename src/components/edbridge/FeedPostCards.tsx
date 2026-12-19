import { Link } from "@tanstack/react-router";
import {
  ArrowUpRight,
  Bookmark,
  CheckCircle2,
  HeartHandshake,
  Lock,
  MessageCircle,
  Repeat2,
  ShieldCheck,
  UserPlus,
  UserCheck,
} from "lucide-react";
import { Progress, UserAvatar } from "@/components/edbridge/pieces";
import { daysUntil } from "@/lib/dates";
import {
  AUDIENCE_META,
  PAYOUT_RECIPIENT_TITLE,
  PHOTO_URL,
  displayMatchingSponsor,
  displayPartnerName,
  peopleById,
  recipientAgreementNote,
  ugx,
} from "@/lib/edbridge/data";
import type { Opportunity, SupportRequest } from "@/lib/edbridge/types";
import { cn } from "@/lib/utils";

function resolveDaysLeft(item: Opportunity): number {
  if (item.deadlineDate) {
    const computed = daysUntil(item.deadlineDate);
    if (Number.isFinite(computed)) return Math.max(0, computed);
  }
  return Math.max(0, item.closesInDays);
}

/**
 * Instagram / LinkedIn-style Tuition Appeal Post.
 * Mirrors the campus exam-week poster format Makerere students already share on
 * WhatsApp and X — elevated with editorial typography, dignity-first privacy, and
 * a locked evidence vault accessible only to the Ed-Bridge verification team.
 */
export function TuitionAppealPost({
  request,
  boosted,
  saved,
  onBoost,
  onSave,
}: {
  request: SupportRequest;
  boosted: boolean;
  saved: boolean;
  onBoost: () => void;
  onSave: () => void;
}) {
  const person = peopleById[request.personId];
  const isShielded = request.disclosureLevel === "shielded-alias";
  const displayName = isShielded ? request.aliasLabel : (person?.name ?? request.aliasLabel);
  const yearLabel = request.yearOfStudy ?? (person?.year ? `Year ${person.year}` : undefined);
  const collegeAndYear = [person?.college, yearLabel].filter(Boolean).join(" · ");
  const coverPhoto = !isShielded
    ? (request.displayPhotoUrl ?? (person?.photoKey ? PHOTO_URL[person.photoKey] : undefined))
    : undefined;
  const agreementNote = recipientAgreementNote(request.payoutRecipient);
  const sponsorLine = displayMatchingSponsor(request);
  const latestUpdate = request.updates[0];
  const boostCount = Math.max(1, request.supporters) + (boosted ? 1 : 0);

  return (
    <article className="overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--shadow-card)]">
      {/* Author header row (LinkedIn / Instagram style) */}
      <div className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <UserAvatar
            name={displayName}
            size={42}
            isShielded={isShielded}
            photoKey={isShielded ? undefined : person?.photoKey}
          />
          <div className="min-w-0">
            <p className="truncate font-display text-sm font-bold text-foreground">{displayName}</p>
            <p className="truncate text-xs text-muted-foreground">
              {collegeAndYear ? (
                <>
                  {collegeAndYear} <span aria-hidden="true">·</span>{" "}
                </>
              ) : null}
              {isShielded ? "Private by default" : AUDIENCE_META[request.audienceScope].label}{" "}
              <span aria-hidden="true">·</span> {request.deadlineDays}d left
            </p>
          </div>
        </div>

        <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-xs font-semibold text-[#0B6E4F]">
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          Verified
        </span>
      </div>

      {/* Broadcast Poster Frame — the heart of the post */}
      {isShielded ? (
        <Link
          to="/support/$id"
          params={{ id: request.id }}
          className="block bg-[#132A22] px-5 py-8 text-white transition-opacity hover:opacity-[0.98] sm:px-8 sm:py-10"
          style={{
            backgroundImage:
              "radial-gradient(circle at 88% 14%, rgba(184,139,74,0.22), transparent 46%), linear-gradient(160deg, #132A22 0%, #0E211A 100%)",
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/12 pb-3 text-[11px] font-medium tracking-wide text-[#D6B47C]">
            <span>Makerere Tuition Appeal</span>
            <span className="tabular-nums">
              {request.deadlineDays <= 7
                ? `Closes in ${request.deadlineDays} days`
                : `${request.deadlineDays} days remaining`}
            </span>
          </div>

          <div className="mt-6">
            {request.goalUGX > 0 ? (
              <p className="font-display text-4xl font-extrabold tracking-tight text-white tabular-nums sm:text-[42px]">
                {ugx(request.goalUGX)}
              </p>
            ) : null}
            <h2 className="font-display mt-2 text-lg font-bold leading-snug text-white sm:text-xl">
              {request.title}
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/80">{request.why}</p>
          </div>

          {/* Evidence vault strip — clearly shows verification without leaking the screenshot */}
          <div className="mt-6 flex items-center justify-between gap-3 border-t border-white/12 pt-3.5 text-xs text-white/75">
            <span className="inline-flex min-w-0 items-center gap-2">
              <Lock className="h-3.5 w-3.5 shrink-0 text-[#D6B47C]" aria-hidden="true" />
              <span className="truncate">Portal tuition slip checked by Ed-Bridge team only</span>
            </span>
            <span className="shrink-0 whitespace-nowrap font-semibold text-white/95">Private</span>
          </div>
        </Link>
      ) : (
        <Link
          to="/support/$id"
          params={{ id: request.id }}
          className="group relative block aspect-[16/10] w-full overflow-hidden bg-[#132A22]"
        >
          {coverPhoto ? (
            <img
              src={coverPhoto}
              alt={`${displayName} appeal`}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
            />
          ) : null}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#132A22]/94 via-[#132A22]/38 to-transparent"
          />
          <div className="absolute right-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-[#132A22]/80 px-3 py-1 text-[11px] font-semibold text-white/95 backdrop-blur-xs">
            <Lock className="h-3 w-3 text-[#D6B47C]" aria-hidden="true" />
            Fee slip private
          </div>
          <div className="absolute inset-x-0 bottom-0 p-5 text-white sm:p-6">
            <p className="text-[11px] font-medium tracking-wide text-[#D6B47C]">
              Opt-in public appeal{yearLabel ? ` · ${yearLabel}` : ""}
            </p>
            {request.goalUGX > 0 ? (
              <p className="font-display mt-0.5 text-3xl font-extrabold tracking-tight tabular-nums sm:text-4xl">
                {ugx(request.goalUGX)}
              </p>
            ) : (
              <p className="text-xs font-semibold text-[#D6B47C]">Tuition support appeal</p>
            )}
            <h2 className="font-display mt-1 text-lg font-bold leading-snug">{request.title}</h2>
            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-white/85">{request.why}</p>
          </div>
        </Link>
      )}

      {/* Funding progress + honest recipient terms */}
      <div className="px-4 pb-3 pt-4 sm:px-5">
        {request.goalUGX > 0 ? (
          <div className="space-y-2">
            <Progress raised={request.raisedUGX} needed={request.goalUGX} />
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
              <span>
                Recipient:{" "}
                <strong className="font-semibold text-foreground">
                  {PAYOUT_RECIPIENT_TITLE[request.payoutRecipient]}
                </strong>
                {agreementNote ? ` · ${agreementNote}` : ""}
              </span>
              <span className="font-semibold text-foreground/85 tabular-nums">
                {request.supporters} students &amp; alumni pitched in
              </span>
            </div>
          </div>
        ) : (
          <p className="text-sm leading-relaxed text-foreground/90">{request.need}</p>
        )}

        {sponsorLine ? (
          <p className="mt-2 text-xs font-semibold text-[#0B6E4F]">{sponsorLine}</p>
        ) : null}

        {latestUpdate ? (
          <p className="mt-2.5 border-l-2 border-[#B88B4A] pl-3 text-xs leading-relaxed text-muted-foreground">
            <strong className="font-semibold text-foreground">{latestUpdate.authorLabel}:</strong>{" "}
            {latestUpdate.message}
          </p>
        ) : null}
      </div>

      {/* Social action bar (Instagram / LinkedIn logic) */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-3 py-2 sm:px-4">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onBoost}
            aria-pressed={boosted}
            className={cn(
              "inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors",
              boosted
                ? "bg-accent text-[#0B6E4F]"
                : "text-muted-foreground hover:bg-secondary hover:text-foreground",
            )}
          >
            <Repeat2 className="h-4 w-4" aria-hidden="true" />
            <span className="tabular-nums">
              {boosted ? `Boosted · ${boostCount}` : `Boost · ${boostCount}`}
            </span>
          </button>

          <button
            type="button"
            onClick={onSave}
            aria-pressed={saved}
            aria-label={saved ? "Remove bookmark" : "Save post"}
            className={cn(
              "inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors",
              saved
                ? "text-[#132A22]"
                : "text-muted-foreground hover:bg-secondary hover:text-foreground",
            )}
          >
            <Bookmark className={cn("h-4 w-4", saved && "fill-current")} aria-hidden="true" />
            <span>{saved ? "Saved" : "Save"}</span>
          </button>
        </div>

        <Link
          to="/support/$id"
          params={{ id: request.id }}
          className="btn-glow-green inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-xs font-bold transition-all"
        >
          <HeartHandshake className="h-4 w-4" aria-hidden="true" />
          <span>{request.goalUGX > 0 ? "Help (Demo)" : "Offer help"}</span>
        </Link>
      </div>
    </article>
  );
}

/**
 * Instagram / LinkedIn-style Student Business Spotlight Post.
 */
export function BusinessSpotlightPost({
  item,
  followed,
  boosted,
  onFollow,
  onBoost,
  onContactDemo,
}: {
  item: Opportunity;
  followed: boolean;
  boosted: boolean;
  onFollow: () => void;
  onBoost: () => void;
  onContactDemo: () => void;
}) {
  const boostCount = (item.boostedCount ?? 12) + (boosted ? 1 : 0);

  return (
    <article className="overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--shadow-card)]">
      <div className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <UserAvatar name={item.founderLabel ?? item.title} size={40} />
          <div className="min-w-0">
            <p className="truncate font-display text-sm font-bold text-foreground">
              {item.founderLabel ?? item.title}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {item.businessCategory ?? "Student Business"} <span aria-hidden="true">·</span>{" "}
              {item.location}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onFollow}
          className={cn(
            "inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-colors",
            followed
              ? "border-[#0B6E4F]/30 bg-accent text-[#0B6E4F]"
              : "border-border bg-card text-foreground hover:bg-secondary",
          )}
        >
          {followed ? (
            <>
              <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Following
            </>
          ) : (
            <>
              <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
              Follow
            </>
          )}
        </button>
      </div>

      {item.imageUrl ? (
        <div className="relative aspect-[16/10] w-full overflow-hidden bg-secondary">
          <img
            src={item.imageUrl}
            alt={item.title}
            loading="lazy"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
        </div>
      ) : null}

      <div className="px-4 pb-3 pt-4 sm:px-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-lg font-bold tracking-tight text-foreground">
            {item.title}
          </h2>
          <span className="text-xs font-semibold text-[#0B6E4F] tabular-nums">
            {item.compensation}
          </span>
        </div>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{item.summary}</p>
        {item.productsOrServices?.length ? (
          <p className="mt-2 text-xs text-foreground/80">{item.productsOrServices.join(" · ")}</p>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-3 py-2 sm:px-4">
        <button
          type="button"
          onClick={onBoost}
          aria-pressed={boosted}
          className={cn(
            "inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors",
            boosted
              ? "bg-accent text-[#0B6E4F]"
              : "text-muted-foreground hover:bg-secondary hover:text-foreground",
          )}
        >
          <Repeat2 className="h-4 w-4" aria-hidden="true" />
          <span className="tabular-nums">
            {boosted ? `Boosted · ${boostCount}` : `Boost · ${boostCount}`}
          </span>
        </button>

        <button
          type="button"
          onClick={onContactDemo}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-border bg-card px-4 text-xs font-semibold text-foreground transition-colors hover:bg-secondary"
        >
          <MessageCircle className="h-4 w-4 text-[#0B6E4F]" aria-hidden="true" />
          Message founder (demo)
        </button>
      </div>
    </article>
  );
}

/**
 * LinkedIn-style Verified Scholarship Post.
 */
export function ScholarshipPost({
  item,
  applied,
  onStartChecklist,
}: {
  item: Opportunity;
  applied: boolean;
  onStartChecklist: () => void;
}) {
  const daysLeft = resolveDaysLeft(item);
  const closingSoon = daysLeft <= 14;
  const providerLabel = displayPartnerName(item.partnerId, item.fundingPartner ?? item.org);

  return (
    <article className="overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--shadow-card)]">
      <div className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5">
        <div className="min-w-0">
          <p className="truncate font-display text-sm font-bold text-foreground">{providerLabel}</p>
          <p className="truncate text-xs text-muted-foreground">
            {item.kind} <span aria-hidden="true">·</span> {item.location}
          </p>
        </div>

        <span
          className={cn(
            "shrink-0 whitespace-nowrap text-xs font-bold tabular-nums",
            closingSoon ? "text-[#8A5A18]" : "text-[#0B6E4F]",
          )}
        >
          {closingSoon ? `Closing soon · ${daysLeft}d` : `${daysLeft}d left`}
        </span>
      </div>

      {item.imageUrl ? (
        <div className="relative aspect-[16/8] w-full overflow-hidden bg-secondary">
          <img
            src={item.imageUrl}
            alt={item.title}
            loading="lazy"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
        </div>
      ) : null}

      <div className="px-4 pb-3 pt-4 sm:px-5">
        <h2 className="font-display text-lg font-bold tracking-tight text-foreground">
          {item.title}
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{item.summary}</p>
        {item.eligibilityCriteria?.length ? (
          <ul className="mt-3 space-y-1 text-xs text-foreground/85">
            {item.eligibilityCriteria.slice(0, 2).map((crit) => (
              <li key={crit} className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0B6E4F]" />
                <span>{crit}</span>
              </li>
            ))}
          </ul>
        ) : null}
        <p className="mt-3 text-xs text-muted-foreground">Applying does not guarantee support.</p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-2.5 sm:px-5">
        <Link
          to="/scholarships"
          className="inline-flex min-h-11 items-center gap-1 text-xs font-semibold text-foreground hover:text-[#0B6E4F]"
        >
          Full criteria &amp; steps
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>

        <button
          type="button"
          disabled={applied}
          onClick={onStartChecklist}
          className={cn(
            "inline-flex min-h-11 items-center rounded-full px-4 text-xs font-bold transition-colors",
            applied
              ? "bg-secondary text-muted-foreground"
              : "border border-[#0B6E4F]/35 bg-accent text-[#0B6E4F] hover:bg-[#0B6E4F] hover:text-white",
          )}
        >
          {applied ? "Checklist saved" : "Start checklist"}
        </button>
      </div>
    </article>
  );
}
