/** A labelled progress indicator with a visible numeric value. */
export function ProgressBar({ value, label = "Progress" }: { value: number; label?: string }) {
  const safeValue = Math.max(0, Math.min(100, value));
  return (
    <div className="w-full">
      <div className="mb-2 flex justify-between text-xs">
        <span>{label}</span>
        <span>{safeValue}%</span>
      </div>
      <div
        className="design-progress"
        role="progressbar"
        aria-label={label}
        aria-valuenow={safeValue}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <span style={{ width: `${safeValue}%` }} />
      </div>
    </div>
  );
}
