import { ArrowUpRight } from "lucide-react";
import { daysUntil } from "@/lib/dates";
import { DeadlineRing } from "./DeadlineRing";

/** A compact opportunity summary that keeps the deadline easy to scan. */
export function OpportunityCard({
  title,
  deadline,
  tag,
  matchLabel = "Likely match",
  onClick,
}: {
  title: string;
  deadline: string;
  tag?: string;
  matchLabel?: string;
  onClick: () => void;
}) {
  const days = daysUntil(deadline);
  const shownTag = tag ?? (days >= 0 && days <= 14 ? "Closing soon" : "Opportunity");
  return (
    <button type="button" onClick={onClick} className="opportunity-card">
      <span className="opportunity-card__copy">
        <span className="design-eyebrow">{shownTag}</span>
        <strong className="font-display text-xl">{title}</strong>
        <span className="opportunity-card__match">{matchLabel}</span>
        <span className="opportunity-card__link">
          View details <ArrowUpRight size={15} aria-hidden="true" />
        </span>
      </span>
      <DeadlineRing deadline={deadline} />
    </button>
  );
}
