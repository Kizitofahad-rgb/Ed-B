import { Link } from "@tanstack/react-router";
import type { LucideIcon } from "lucide-react";
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  CheckCircle2,
  Circle,
  Clock,
  EyeOff,
  Globe,
  Heart,
  Landmark,
  Lock,
  Megaphone,
  Sparkles,
  Users,
  XCircle,
} from "lucide-react";
import { EdBridgeMonogram } from "@/components/edbridge/BrandMark";
import { AnthropicBrushSweep } from "@/components/edbridge/BrushAccents";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  AUDIENCE_META,
  DISBURSEMENT_META,
  PHOTO_URL,
  communitiesById,
  displayMatchingSponsor,
  displayPartnerName,
  peopleById,
  ugx,
} from "@/lib/edbridge/data";
import type {
  Community,
  DisbursementMode,
  DisclosureLevel,
  Opportunity,
  Person,
  SupportRequest,
  SupportType,
} from "@/lib/edbridge/types";

export function UserAvatar({
  name,
  size = 42,
  isShielded = false,
  photoKey,
  photoUrl: customPhotoUrl,
  className,
}: {
  name: string;
  size?: number;
  isShielded?: boolean;
  photoKey?: string;
  photoUrl?: string | null;
  className?: string;
}) {
  if (isShielded) {
    return (
      <span
        role="img"
        aria-label="Private student — Ed-Bridge protected identity"
        title="Private student — Ed-Bridge logo used in place of photo"
        className={cn(
          "relative flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#FF9E6B]/65 bg-gradient-to-br from-[#F57636] via-[#EB6424] to-[#CE490E] shadow-[0_6px_16px_-6px_rgba(235,100,36,0.52)]",
          className,
        )}
        style={{ height: size, width: size }}
      >
        <EdBridgeMonogram size={Math.round(size * 0.66)} />
      </span>
    );
  }

  const resolvedUrl =
    customPhotoUrl !== undefined
      ? customPhotoUrl || undefined
      : photoKey
        ? PHOTO_URL[photoKey]
        : undefined;
  if (resolvedUrl) {
    return (
      <img
        src={resolvedUrl}
        alt={`${name} profile`}
        referrerPolicy="no-referrer"
        style={{ height: size, width: size }}
        className={cn("shrink-0 rounded-full object-cover ring-1 ring-border", className)}
      />
    );
  }

  const initials =
    name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join("") || "EB";

  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full bg-primary font-extrabold text-primary-foreground",
        className,
      )}
      style={{ height: size, width: size, fontSize: Math.round(size * 0.36) }}
    >
      {initials}
    </span>
  );
}

export const Avatar = UserAvatar;

export function StatusBadge({ status }: { status: SupportRequest["status"] }) {
  const map = {
    verified: {
      label: "Approved by Ed-Bridge",
      icon: BadgeCheck,
      cls: "bg-accent text-primary border border-primary/25",
    },
    pending: {
      label: "Submitted",
      icon: Clock,
      cls: "bg-amber-500/12 text-[#B45309] border border-amber-500/25",
    },
    "needs-info": {
      label: "Checked by a campus ambassador",
      icon: BadgeCheck,
      cls: "bg-sky-500/12 text-[#0369A1] border border-sky-500/25",
    },
    rejected: {
      label: "Not approved",
      icon: XCircle,
      cls: "bg-red-500/12 text-[#B91C1C] border border-red-500/25",
    },
  } as const;
  const s = map[status];
  const Icon = s.icon;
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold",
        s.cls,
      )}
    >
      <Icon className="h-3 w-3" /> {s.label}
    </span>
  );
}

export function ShieldedIdentityBadge({ disclosureLevel }: { disclosureLevel: DisclosureLevel }) {
  const map = {
    "shielded-alias": {
      label: "Private by default",
      icon: EyeOff,
      cls: "border border-border bg-secondary text-foreground",
    },
    "circle-trusted": {
      label: "Circle members",
      icon: Users,
      cls: "border border-primary/25 bg-accent text-primary",
    },
    "public-verified": {
      label: "Verified network",
      icon: Globe,
      cls: "border border-border bg-secondary text-muted-foreground",
    },
  } as const;
  const item = map[disclosureLevel];
  const Icon = item.icon;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold",
        item.cls,
      )}
    >
      <Icon className="h-3 w-3" /> {item.label}
    </span>
  );
}

export function DisbursementPill({ mode }: { mode: DisbursementMode }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-[11px] font-medium text-foreground">
      <Landmark className="h-3 w-3 text-primary" />
      <span className="truncate">{DISBURSEMENT_META[mode].badge}</span>
    </span>
  );
}

export function MatchingSponsorStrip({ text }: { text: string }) {
  return (
    <div className="flex items-center gap-1.5 rounded-xl border border-primary/25 bg-accent px-2.5 py-1.5 text-[11px] font-semibold text-primary">
      <Sparkles className="h-3.5 w-3.5 shrink-0" />
      <span className="truncate">{text}</span>
    </div>
  );
}

export function SupportTypePill({ type }: { type: SupportType }) {
  const styles: Record<SupportType, { label: string; cls: string }> = {
    financial: {
      label: "Financial",
      cls: "bg-accent text-primary",
    },
    mentorship: {
      label: "Mentorship",
      cls: "bg-secondary text-foreground",
    },
    resource: {
      label: "Resource",
      cls: "bg-secondary text-foreground",
    },
    opportunity: {
      label: "Opportunity",
      cls: "bg-accent text-accent-foreground",
    },
    referral: {
      label: "Referral",
      cls: "bg-amber-500/12 text-[#B45309]",
    },
    amplification: {
      label: "Amplification",
      cls: "bg-secondary text-muted-foreground",
    },
  };
  const s = styles[type];
  return (
    <span className={cn("inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-medium", s.cls)}>
      {s.label}
    </span>
  );
}

export function SectionHeader({
  title,
  subtitle,
  actionLabel,
  actionTo,
  onActionClick,
  className,
}: {
  title: string;
  subtitle?: string;
  actionLabel?: string;
  actionTo?: string;
  onActionClick?: () => void;
  className?: string;
}) {
  return (
    <div className={cn("flex items-end justify-between gap-3", className)}>
      <div className="min-w-0 flex-1">
        <h2 className="font-display text-lg font-bold tracking-tight text-foreground sm:text-xl">
          {title}
        </h2>
        {subtitle ? (
          <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">{subtitle}</p>
        ) : null}
      </div>
      {actionLabel && actionTo ? (
        <Link
          to={actionTo}
          className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-full px-3.5 py-2 text-xs font-bold text-primary transition-colors hover:bg-accent"
        >
          {actionLabel}
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      ) : actionLabel && onActionClick ? (
        <button
          type="button"
          onClick={onActionClick}
          className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-full px-3.5 py-2 text-xs font-bold text-primary transition-colors hover:bg-accent"
        >
          {actionLabel}
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      ) : null}
    </div>
  );
}

export function MetricStatCard({
  label,
  value,
  caption,
  icon: Icon,
  accentColorClass = "text-primary bg-primary/12",
  className,
}: {
  label: string;
  value: string | number;
  caption: string;
  icon: LucideIcon;
  accentColorClass?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-border bg-card p-4 shadow-[var(--shadow-card)]",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-xs font-medium text-muted-foreground">{label}</span>
        <span
          className={cn(
            "flex h-7 w-7 shrink-0 items-center justify-center rounded-full",
            accentColorClass,
          )}
        >
          <Icon className="h-3.5 w-3.5" />
        </span>
      </div>
      <p className="mt-1.5 text-xl font-extrabold tracking-tight text-foreground tabular-nums">
        {value}
      </p>
      <p className="mt-0.5 truncate text-[11px] text-muted-foreground">{caption}</p>
    </div>
  );
}

export function Progress({ raised, needed }: { raised: number; needed: number }) {
  const pct = needed > 0 ? Math.min(100, Math.round((raised / needed) * 100)) : 0;
  return (
    <div>
      <div className="h-1.5 overflow-hidden rounded-full bg-secondary">
        <div
          className={cn(
            "h-full rounded-full transition-all duration-500 shadow-[0_0_10px_rgba(235,100,36,0.38)]",
            pct >= 100 ? "bg-[#FF8A4C]" : "bg-primary",
          )}
          style={{ width: `${Math.max(pct, 4)}%` }}
        />
      </div>
      <div className="mt-2 flex items-baseline justify-between gap-2 text-xs tabular-nums">
        <span className="font-bold text-foreground">{ugx(raised)} raised</span>
        <span className="text-muted-foreground">
          of {ugx(needed)} <span aria-hidden="true">·</span>{" "}
          <strong className="font-semibold text-primary">{pct}%</strong>
        </span>
      </div>
    </div>
  );
}

const PLAIN_SUPPORT_LABELS: Record<SupportType, string> = {
  financial: "Tuition gift",
  mentorship: "Mentorship",
  resource: "Laptop & books",
  opportunity: "Work lead",
  referral: "Warm intro",
  amplification: "Share",
};

const PLAIN_STATUS_LABELS: Record<SupportRequest["status"], string> = {
  verified: "Approved",
  pending: "In review",
  "needs-info": "Ambassador check",
  rejected: "Not approved",
};

export function SupportRequestCard({
  request,
  className,
}: {
  request: SupportRequest;
  className?: string;
}) {
  const person = peopleById[request.personId];
  const isShielded = request.disclosureLevel === "shielded-alias";
  const displayName = isShielded ? request.aliasLabel : (person?.name ?? request.aliasLabel);
  const audienceLine = isShielded
    ? `${AUDIENCE_META[request.audienceScope].label} · ${DISBURSEMENT_META[request.disbursementMode].badge}`
    : `${person?.headline ?? "Makerere University"} · ${DISBURSEMENT_META[request.disbursementMode].badge}`;
  const latestUpdate = request.updates[0];
  const coverPhoto = !isShielded && person?.photoKey ? PHOTO_URL[person.photoKey] : undefined;
  const sponsorLine = displayMatchingSponsor(request);

  return (
    <Link
      to="/support/$id"
      params={{ id: request.id }}
      className={cn(
        "group flex flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-[var(--shadow-card)] transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/45 hover:shadow-[var(--shadow-elegant)]",
        className,
      )}
    >
      {/* Top editorial band — zero duplicate pill stacks */}
      {isShielded ? (
        <div
          className="relative flex h-32 flex-col justify-between overflow-hidden border-b border-border/70 p-5 text-[#1A1715]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 90% 10%, rgba(235,100,36,0.14), transparent 52%), linear-gradient(135deg, #FFFBF7 0%, #FBF0E7 100%)",
          }}
        >
          <AnthropicBrushSweep
            tone="orange"
            className="absolute -right-6 -top-2 h-full w-56 opacity-80"
          />
          <div className="relative flex items-center justify-between gap-2 text-[11px] font-medium text-[#5C534B]">
            <span className="inline-flex items-center gap-1.5">
              <Lock className="h-3.5 w-3.5 text-[#C84B10]" aria-hidden="true" />
              Private request
            </span>
            <span className="inline-flex items-center gap-1 font-semibold text-[#C84B10]">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              {PLAIN_STATUS_LABELS[request.status]}
            </span>
          </div>

          <div className="relative flex items-center gap-3">
            <UserAvatar name={displayName} size={36} isShielded />
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-bold tracking-tight text-[#1A1715]">
                {displayName}
              </p>
              <p className="truncate text-xs text-[#5C534B]">Name hidden from classmates</p>
            </div>
          </div>
        </div>
      ) : coverPhoto ? (
        <div className="relative h-32 w-full overflow-hidden bg-secondary">
          <img
            src={coverPhoto}
            alt={`${displayName} story`}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#1A1715]/88 via-[#1A1715]/32 to-transparent"
          />
          <div className="absolute right-4 top-3.5 rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-semibold text-[#C84B10] shadow-xs">
            {PLAIN_STATUS_LABELS[request.status]}
          </div>
          <div className="absolute bottom-3.5 left-5 right-5 flex items-baseline gap-2 text-white">
            <span className="truncate font-display text-sm font-bold">{displayName}</span>
            <span className="truncate text-xs text-white/80">{request.category}</span>
          </div>
        </div>
      ) : (
        <div className="flex h-28 flex-col justify-between border-b border-border bg-secondary p-5">
          <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-muted-foreground">
            <span>{request.category}</span>
            <span className="font-semibold text-primary">
              {PLAIN_STATUS_LABELS[request.status]}
            </span>
          </div>
          <p className="truncate font-display text-sm font-bold text-foreground">{displayName}</p>
        </div>
      )}

      {/* Clean editorial body — unboxed metadata, sharp type, hairline footer */}
      <div className="flex flex-1 flex-col p-5">
        <p className="truncate text-xs text-muted-foreground">{audienceLine}</p>

        <h3 className="font-display mt-2 text-[17px] font-bold leading-snug tracking-tight text-foreground transition-colors group-hover:text-primary">
          {request.title}
        </h3>
        <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-muted-foreground">
          {request.need}
        </p>

        {sponsorLine ? (
          <p className="mt-3 text-xs font-medium text-primary">{sponsorLine}</p>
        ) : null}

        {request.amountNeeded && request.amountNeeded > 0 ? (
          <div className="mt-4">
            <Progress raised={request.amountRaised ?? 0} needed={request.amountNeeded} />
          </div>
        ) : null}

        <div className="mt-auto pt-4">
          <div className="flex items-center justify-between gap-3 border-t border-border/80 pt-3 text-xs">
            <span className="truncate text-muted-foreground">
              {latestUpdate
                ? `${latestUpdate.milestoneTag}: ${latestUpdate.message}`
                : request.supportTypes
                    .slice(0, 2)
                    .map((st) => PLAIN_SUPPORT_LABELS[st])
                    .join(" · ")}
            </span>
            <span
              className={cn(
                "shrink-0 whitespace-nowrap font-semibold tabular-nums",
                request.deadlineDays <= 7 ? "text-[var(--warning)]" : "text-foreground/80",
              )}
            >
              {request.deadlineDays}d left · {request.supporters}
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}

export const RequestCard = SupportRequestCard;

export function VerificationChecks({ checks }: { checks: SupportRequest["checks"] }) {
  const items: [string, boolean][] = [
    ["University identity & student number", checks.identity],
    ["Current semester enrollment standing", checks.studentStatus],
    ["Fee invoice / hostel quote", checks.documents],
    ["Human reviewer sign-off", checks.humanReview],
  ];
  return (
    <ul className="space-y-2">
      {items.map(([label, ok]) => (
        <li key={label} className="flex items-center gap-2 text-xs sm:text-sm">
          {ok ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--success)]" />
          ) : (
            <Circle className="h-4 w-4 shrink-0 text-muted-foreground" />
          )}
          <span className={ok ? "text-foreground" : "text-muted-foreground"}>{label}</span>
        </li>
      ))}
    </ul>
  );
}

export function EmptyStateCard({
  icon: Icon,
  title,
  subtitle,
  actionLabel,
  onAction,
}: {
  icon: LucideIcon;
  title: string;
  subtitle: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="flex flex-col items-center rounded-3xl border border-border bg-card p-6 text-center shadow-[var(--shadow-card)]">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/15 text-primary">
        <Icon className="h-7 w-7" />
      </div>
      <h3 className="mt-3 text-base font-bold text-foreground">{title}</h3>
      <p className="mt-1 max-w-md text-xs leading-relaxed text-muted-foreground">{subtitle}</p>
      {actionLabel && onAction ? (
        <Button variant="outline" size="sm" onClick={onAction} className="mt-4">
          {actionLabel}
        </Button>
      ) : null}
    </div>
  );
}

export function PersonCard({
  person,
  relevance,
  reasons,
}: {
  person: Person;
  relevance?: number;
  reasons?: string[];
}) {
  return (
    <article className="rounded-3xl border border-border bg-card p-4 shadow-[var(--shadow-card)] transition-all hover:border-primary/40">
      <div className="flex items-center gap-3">
        <UserAvatar name={person.name} size={46} photoKey={person.photoKey} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold text-foreground">{person.name}</p>
          <p className="truncate text-xs text-muted-foreground">{person.headline}</p>
        </div>
        {relevance !== undefined ? (
          <span className="shrink-0 rounded-full bg-accent px-2.5 py-1 text-[11px] font-bold text-primary">
            {relevance}% match
          </span>
        ) : null}
      </div>
      <p className="mt-2.5 text-xs leading-relaxed text-muted-foreground">{person.bio}</p>
      {reasons && reasons.length > 0 ? (
        <ul className="mt-2.5 space-y-1">
          {reasons.map((r) => (
            <li key={r} className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-primary" /> {r}
            </li>
          ))}
        </ul>
      ) : null}
    </article>
  );
}

export function CommunityCard({ community }: { community: Community }) {
  const shortLabel =
    community.kind === "organization"
      ? displayPartnerName(community.id, community.short)
      : community.short;
  const fullLabel =
    community.kind === "organization"
      ? displayPartnerName(community.id, community.name)
      : community.name;
  return (
    <Link
      to="/community/$id"
      params={{ id: community.id }}
      className="block rounded-3xl border border-border bg-card p-4 shadow-[var(--shadow-card)] transition-all hover:-translate-y-0.5 hover:border-primary/45"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="rounded-full bg-primary/12 px-2.5 py-0.5 text-[10px] font-bold uppercase text-primary">
          {community.kind.replace("-", " ")}
        </span>
        <span className="text-xs text-muted-foreground">
          {community.members.toLocaleString()} members
        </span>
      </div>
      <h3 className="mt-2 text-base font-bold text-foreground">{shortLabel}</h3>
      <p className="text-xs text-muted-foreground">{fullLabel}</p>
      <p className="mt-1.5 text-xs text-muted-foreground">{community.tagline}</p>
    </Link>
  );
}

export function OpportunityCard({ opportunity }: { opportunity: Opportunity }) {
  const orgLabel =
    opportunity.kind !== "Student Business"
      ? displayPartnerName(opportunity.partnerId, opportunity.org)
      : opportunity.org;
  return (
    <article className="rounded-3xl border border-border bg-card p-4 shadow-[var(--shadow-card)]">
      <div className="flex items-center justify-between gap-2">
        <span className="rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-bold text-primary">
          {opportunity.kind}
        </span>
        <span className="text-xs text-muted-foreground">Closes in {opportunity.closesInDays}d</span>
      </div>
      <h3 className="mt-2 font-bold text-foreground">{opportunity.title}</h3>
      <p className="text-xs text-muted-foreground">
        <Building2 className="mr-1 inline h-3 w-3" />
        {orgLabel} · {opportunity.location}
      </p>
      <p className="mt-2 text-xs text-muted-foreground">{opportunity.summary}</p>
      <p className="mt-2 text-[11px] text-primary">
        {opportunity.communities.map((c) => communitiesById[c]?.short ?? c).join(" · ")}
      </p>
    </article>
  );
}

export function StatTile({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4 shadow-[var(--shadow-card)]">
      <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </span>
      <p className="mt-1.5 text-2xl font-extrabold text-foreground tabular-nums">{value}</p>
    </div>
  );
}

export function PrototypeNote({ children }: { children?: React.ReactNode }) {
  return (
    <p className="rounded-2xl border border-dashed border-border bg-secondary/50 px-3 py-2 text-xs text-muted-foreground">
      {children ?? "Prototype — simulated settlement. No real money moves."}
    </p>
  );
}
