/** Returns the calendar-day difference from today to an ISO deadline. */
export function daysUntil(deadline: string, now: Date = new Date()): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(deadline);
  if (!match) return Number.NaN;
  const target = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.ceil((target - today) / 86_400_000);
}

/** Maps a remaining-day count to a bounded ring fill percentage. */
export function deadlineProgress(daysLeft: number, totalDays = 30): number {
  if (!Number.isFinite(daysLeft) || totalDays <= 0) return 0;
  return Math.max(0, Math.min(100, (daysLeft / totalDays) * 100));
}
