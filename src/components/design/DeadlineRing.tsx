import { daysUntil, deadlineProgress } from "@/lib/dates";

/** A compact, labelled countdown ring for an opportunity deadline. */
export function DeadlineRing({
  deadline,
  totalDays = 30,
}: {
  deadline: string;
  totalDays?: number;
}) {
  const days = daysUntil(deadline);
  const label = Number.isNaN(days)
    ? "Date unavailable"
    : days < 0
      ? "Closed"
      : days === 0
        ? "Today"
        : `${days} days left`;
  const value = days < 0 ? 0 : days === 0 ? 100 : deadlineProgress(days, totalDays);

  return (
    <div
      className="deadline-ring"
      style={{
        background: `conic-gradient(var(--design-gold) ${value}%, rgba(255,255,255,.12) ${value}% 100%)`,
      }}
      role="img"
      aria-label={label}
    >
      <span className="deadline-ring__inner">
        {days < 0 || Number.isNaN(days) ? (
          <span className="text-xs">{label}</span>
        ) : days === 0 ? (
          <span className="font-display text-lg">Today</span>
        ) : (
          <>
            <strong className="font-display text-2xl">{days}</strong>
            <span className="text-[10px]">DAYS LEFT</span>
          </>
        )}
      </span>
    </div>
  );
}
