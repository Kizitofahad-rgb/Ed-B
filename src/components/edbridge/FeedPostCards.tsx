import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowUpRight,
  Bookmark,
  Check,
  CheckCircle2,
  Clock,
  Heart,
  HeartHandshake,
  Lock,
  MessageCircle,
  Repeat2,
  Share2,
  ShieldCheck,
  Smartphone,
  UserPlus,
  UserCheck,
} from "lucide-react";
import { EdBridgeMonogram } from "@/components/edbridge/BrandMark";
import { AnthropicBrushHalo, AnthropicBrushSweep } from "@/components/edbridge/BrushAccents";
import { VerifiedSupporterTick } from "@/components/edbridge/VerifiedSupporterTick";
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
  heartBoosted = false,
  saved,
  connected,
  connectionStatus,
  feedContextLabel,
  isSelf,
  onBoost,
  onHeartBoost,
  onSave,
  onToggleConnect,
  onSupportMoMo,
  onOpenActivity,
  onOpenShare,
}: {
  request: SupportRequest;
  boosted: boolean;
  heartBoosted?: boolean;
  saved: boolean;
  connected?: boolean;
  connectionStatus?: "none" | "pending" | "incoming" | "connected";
  feedContextLabel?: string;
  isSelf?: boolean;
  onBoost: () => void;
  onHeartBoost?: () => void;
  onSave: () => void;
  onToggleConnect?: () => void;
  onSupportMoMo?: () => void;
  onOpenActivity?: () => void;
  onOpenShare?: () => void;
}) {
  const [showHeartBurst, setShowHeartBurst] = useState(false);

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
  const heartCount = Math.max(3, request.supporters * 2) + (heartBoosted ? 1 : 0);

  const handleDoubleTapBoost = () => {
    if (onHeartBoost && !heartBoosted) {
      onHeartBoost();
    }
    setShowHeartBurst(true);
    window.setTimeout(() => setShowHeartBurst(false), 760);
  };

  const resolvedConnStatus = connectionStatus ?? (connected ? "connected" : "none");

  return (
    <article className="overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--shadow-card)]">
      {feedContextLabel ? (
        <div className="flex items-center justify-between border-b border-border/60 px-4 py-2 text-[11px] font-medium text-muted-foreground sm:px-5">
          <span
            className={cn(
              feedContextLabel.toLowerCase().includes("trending") && "font-semibold text-primary",
            )}
          >
            {feedContextLabel}
          </span>
          {request.deadlineDays <= 2 ? (
            <span className="font-semibold text-[#C2410C] tabular-nums">Under 48h left</span>
          ) : null}
        </div>
      ) : null}

      {/* Author header row (LinkedIn / Instagram style) */}
      <div className="flex items-start justify-between gap-3 px-4 py-4 sm:items-center sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <UserAvatar
            name={displayName}
            size={42}
            isShielded={isShielded}
            photoKey={isShielded ? undefined : person?.photoKey}
          />
          <div className="min-w-0">
            <p className="truncate font-display text-sm font-bold text-foreground">{displayName}</p>
            <p className="mt-0.5 truncate text-xs text-muted-foreground">
              {collegeAndYear ? (
                <>
                  {collegeAndYear} <span aria-hidden="true">·</span>{" "}
                </>
              ) : null}
              {isShielded ? "Private" : AUDIENCE_META[request.audienceScope].label}{" "}
              <span aria-hidden="true">·</span> {request.deadlineDays}d left
            </p>
          </div>
        </div>

        <div className="flex shrink-0 flex-col items-end gap-1.5 sm:flex-row sm:items-center sm:gap-2">
          <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-primary/25 bg-accent px-2.5 py-1 text-[10.5px] font-semibold text-primary sm:text-[11px]">
            <ShieldCheck className="h-3 w-3 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
            <span className="sm:hidden">Verified</span>
            <span className="hidden sm:inline">Verified Fee Slip</span>
          </span>
          {!isShielded && !isSelf && onToggleConnect ? (
            <button
              type="button"
              onClick={onToggleConnect}
              className={cn(
                "inline-flex min-h-8 shrink-0 items-center gap-1 rounded-full border px-2.5 text-[11px] font-semibold transition-colors cursor-pointer sm:min-h-9 sm:px-3",
                resolvedConnStatus === "connected"
                  ? "border-primary/40 bg-accent text-primary"
                  : resolvedConnStatus === "pending"
                    ? "border-border bg-secondary/70 text-muted-foreground hover:text-foreground"
                    : resolvedConnStatus === "incoming"
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-secondary text-foreground hover:bg-secondary/80",
              )}
            >
              {resolvedConnStatus === "connected" ? (
                <>
                  <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  Connected
                </>
              ) : resolvedConnStatus === "pending" ? (
                <>
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  Pending
                </>
              ) : resolvedConnStatus === "incoming" ? (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  Accept
                </>
              ) : (
                <>
                  <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                  Connect
                </>
              )}
            </button>
          ) : null}
        </div>
      </div>

      {/* Broadcast Poster Frame — double-tap to heart Boost */}
      {isShielded ? (
        <div
          onDoubleClick={handleDoubleTapBoost}
          className="relative select-none overflow-hidden border-y border-border/70 px-5 py-7 text-foreground transition-opacity sm:px-8 sm:py-10"
          style={{
            backgroundImage:
              "radial-gradient(circle at 88% 14%, rgba(235,100,36,0.14), transparent 48%), linear-gradient(155deg, #FFFBF7 0%, #FFFFFF 54%, #FBF0E7 100%)",
          }}
        >
          <AnthropicBrushSweep
            tone="orange"
            className="absolute -right-8 -top-6 h-48 w-80 opacity-85"
          />
          {showHeartBurst ? (
            <span
              aria-hidden="true"
              className="heart-burst-anim pointer-events-none absolute left-1/2 top-1/2 z-20"
            >
              <Heart className="h-20 w-20 fill-rose-500 text-rose-500 drop-shadow-lg" />
            </span>
          ) : null}

          <Link to="/support/$id" params={{ id: request.id }} className="relative block">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EAD9CC] pb-3 text-[11px] font-semibold tracking-wide text-[#C84B10]">
              <span>Makerere Tuition Appeal</span>
              <span
                className={cn(
                  "tabular-nums",
                  request.deadlineDays <= 2 ? "text-[#C2410C]" : "text-[#5C534B]",
                )}
              >
                {request.deadlineDays <= 2
                  ? "Under 48h left · Urgent"
                  : request.deadlineDays <= 7
                    ? `Closes in ${request.deadlineDays} days`
                    : `${request.deadlineDays} days remaining`}
              </span>
            </div>

            <div className="mt-6 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
              <div className="min-w-0 flex-1">
                {request.goalUGX > 0 ? (
                  <p className="font-display text-[32px] font-extrabold tracking-tight text-[#1A1715] tabular-nums sm:text-[42px]">
                    {ugx(request.goalUGX)}
                  </p>
                ) : null}
                <h2 className="font-editorial mt-2 text-xl font-bold leading-snug text-[#1A1715] sm:text-[23px]">
                  {request.title}
                </h2>
                <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#4F4740]">
                  {request.why}
                </p>
              </div>

              {/* Signature Ed-Bridge logo emblem shown in place of a private student's photo */}
              <div className="flex shrink-0 items-center gap-3 self-start sm:flex-col sm:items-center sm:gap-2.5 sm:self-center">
                <div className="relative flex h-20 w-20 items-center justify-center sm:h-28 sm:w-28">
                  <AnthropicBrushHalo className="absolute -inset-2.5 h-[calc(100%+20px)] w-[calc(100%+20px)]" />
                  <div
                    aria-label="Private student — Ed-Bridge logo displayed instead of personal photo"
                    className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-full border-2 border-white bg-gradient-to-br from-[#F57636] via-[#EB6424] to-[#CE490E] shadow-[0_14px_32px_-10px_rgba(235,100,36,0.58)]"
                  >
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_30%_22%,rgba(255,255,255,0.28),transparent_58%)]"
                    />
                    <EdBridgeMonogram size={50} className="relative sm:hidden" />
                    <EdBridgeMonogram size={72} className="relative hidden sm:block" />
                  </div>
                </div>
                <span className="text-[11px] font-semibold tracking-wide text-[#C84B10] sm:text-center">
                  Photo hidden
                </span>
              </div>
            </div>

            {/* Evidence vault strip — clearly shows verification without leaking the screenshot */}
            <div className="mt-6 flex items-center justify-between gap-3 border-t border-[#EAD9CC] pt-3.5 text-xs text-[#5C534B]">
              <span className="inline-flex min-w-0 items-center gap-2">
                <Lock className="h-3.5 w-3.5 shrink-0 text-[#C84B10]" aria-hidden="true" />
                <span className="truncate">Portal tuition slip checked by Ed-Bridge team only</span>
              </span>
              <span className="shrink-0 whitespace-nowrap font-semibold text-[#1A1715]">
                Private
              </span>
            </div>
          </Link>
        </div>
      ) : (
        <div
          onDoubleClick={handleDoubleTapBoost}
          className="group relative aspect-[4/3] w-full select-none overflow-hidden bg-[#1A1715] sm:aspect-[16/10]"
        >
          {showHeartBurst ? (
            <span
              aria-hidden="true"
              className="heart-burst-anim pointer-events-none absolute left-1/2 top-1/2 z-20"
            >
              <Heart className="h-20 w-20 fill-rose-500 text-rose-500 drop-shadow-lg" />
            </span>
          ) : null}
          <Link to="/support/$id" params={{ id: request.id }} className="block h-full w-full">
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
              className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-[#1A1715]/82 via-[#1A1715]/32 to-transparent"
            />
            <div className="absolute right-3.5 top-3.5 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/92 px-3 py-1 text-[11px] font-semibold text-[#1A1715] shadow-xs backdrop-blur-sm">
              <Lock className="h-3 w-3 text-primary" aria-hidden="true" />
              Fee slip private
            </div>
            <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 px-4 pb-3.5 text-white sm:px-5 sm:pb-4">
              {request.goalUGX > 0 ? (
                <p className="font-display text-2xl font-extrabold leading-none tracking-tight text-white drop-shadow-[0_1px_10px_rgba(0,0,0,0.45)] tabular-nums sm:text-3xl">
                  {ugx(request.goalUGX)}
                </p>
              ) : (
                <p className="text-xs font-semibold text-white/95">Tuition appeal</p>
              )}
              {request.deadlineDays <= 2 ? (
                <span className="shrink-0 rounded-full bg-[#C2410C]/92 px-2.5 py-0.5 text-[11px] font-bold text-white shadow-xs">
                  Under 48h
                </span>
              ) : null}
            </div>
          </Link>
        </div>
      )}

      {/* Clean caption + funding progress + honest recipient terms */}
      <div className="px-4 pb-3 pt-4 sm:px-5">
        {!isShielded ? (
          <Link to="/support/$id" params={{ id: request.id }} className="mb-3.5 block group/copy">
            <h2 className="font-display text-base font-bold leading-snug text-foreground transition-colors group-hover/copy:text-primary sm:text-[17px]">
              {request.title}
            </h2>
            <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-muted-foreground">
              {request.why}
            </p>
          </Link>
        ) : null}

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
          <p className="mt-2 text-xs font-semibold text-primary">{sponsorLine}</p>
        ) : null}

        {latestUpdate ? (
          <button
            type="button"
            onClick={onOpenActivity}
            className="mt-2.5 block w-full rounded-xl border border-border bg-secondary/55 px-3 py-2 text-left text-xs leading-relaxed text-muted-foreground transition-colors hover:border-primary/35 hover:text-foreground cursor-pointer"
          >
            <strong className="inline-flex items-center gap-1 font-semibold text-foreground">
              {latestUpdate.authorLabel}
              {latestUpdate.authorVerifiedTick ? <VerifiedSupporterTick size="xs" /> : null}:
            </strong>{" "}
            {latestUpdate.message}
          </button>
        ) : null}

        <p className="mt-3 text-[11px] text-muted-foreground">
          {boosted
            ? "Reposted by you — now reaching peers beyond your direct connections."
            : connected
              ? "From your connected circle — shown to you first. Double-tap to boost or repost."
              : "Double-tap poster to Boost · Reaches connections first."}
        </p>
      </div>

      {/* Instagram-style Social Action Bar + Mobile Money CTA */}
      <div className="flex flex-col items-stretch gap-3 border-t border-border px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-2 sm:py-2.5">
        <div className="flex items-center justify-between gap-1 sm:justify-start">
          {onHeartBoost ? (
            <button
              type="button"
              onClick={onHeartBoost}
              aria-pressed={heartBoosted}
              aria-label={heartBoosted ? "Remove heart boost" : "Boost appeal"}
              className={cn(
                "inline-flex min-h-11 items-center gap-1 rounded-lg px-2.5 text-xs font-semibold transition-colors cursor-pointer",
                heartBoosted
                  ? "bg-rose-500/12 text-rose-600"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground",
              )}
            >
              <Heart
                className={cn("h-4 w-4", heartBoosted && "fill-rose-500 text-rose-500")}
                aria-hidden="true"
              />
              <span className="tabular-nums">{heartCount}</span>
            </button>
          ) : null}

          {onOpenActivity ? (
            <button
              type="button"
              onClick={onOpenActivity}
              aria-label="Open supporter activity and ledger"
              className="inline-flex min-h-11 items-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground cursor-pointer"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              <span className="tabular-nums">{request.updates.length}</span>
            </button>
          ) : null}

          <button
            type="button"
            onClick={onBoost}
            aria-pressed={boosted}
            aria-label={boosted ? "Remove repost" : "Repost appeal"}
            className={cn(
              "inline-flex min-h-11 items-center gap-1 rounded-lg px-2.5 text-xs font-semibold transition-colors cursor-pointer",
              boosted
                ? "bg-accent text-primary"
                : "text-muted-foreground hover:bg-secondary hover:text-foreground",
            )}
          >
            <Repeat2 className="h-4 w-4" aria-hidden="true" />
            <span className="tabular-nums">{boostCount}</span>
          </button>

          {onOpenShare ? (
            <button
              type="button"
              onClick={onOpenShare}
              aria-label="Share appeal on WhatsApp or copy link"
              className="inline-flex min-h-11 items-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground cursor-pointer"
            >
              <Share2 className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Share</span>
            </button>
          ) : null}

          <button
            type="button"
            onClick={onSave}
            aria-pressed={saved}
            aria-label={saved ? "Remove bookmark" : "Save post"}
            className={cn(
              "inline-flex min-h-11 items-center justify-center rounded-lg px-2.5 text-xs font-semibold transition-colors cursor-pointer",
              saved
                ? "text-primary"
                : "text-muted-foreground hover:bg-secondary hover:text-foreground",
            )}
          >
            <Bookmark className={cn("h-4 w-4", saved && "fill-current")} aria-hidden="true" />
          </button>
        </div>

        {onSupportMoMo ? (
          <button
            type="button"
            onClick={onSupportMoMo}
            className="btn-glow-green inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-full px-4 text-xs font-bold transition-all cursor-pointer sm:w-auto"
          >
            <Smartphone className="h-4 w-4" aria-hidden="true" />
            <span>Support via MoMo</span>
          </button>
        ) : (
          <Link
            to="/support/$id"
            params={{ id: request.id }}
            className="btn-glow-green inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-xs font-bold transition-all"
          >
            <HeartHandshake className="h-4 w-4" aria-hidden="true" />
            <span>{request.goalUGX > 0 ? "Help (Demo)" : "Offer help"}</span>
          </Link>
        )}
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
              ? "border-primary/40 bg-accent text-primary"
              : "border-border bg-secondary text-foreground hover:bg-secondary/80",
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
          <span className="text-xs font-semibold text-primary tabular-nums">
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
              ? "bg-accent text-primary"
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
          <MessageCircle className="h-4 w-4 text-primary" aria-hidden="true" />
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
            closingSoon ? "text-[#C2410C]" : "text-primary",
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
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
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
          className="inline-flex min-h-11 items-center gap-1 text-xs font-semibold text-foreground hover:text-primary"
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
            applied ? "bg-secondary text-muted-foreground" : "btn-glow-green cursor-pointer",
          )}
        >
          {applied ? "Checklist saved" : "Start checklist"}
        </button>
      </div>
    </article>
  );
}
