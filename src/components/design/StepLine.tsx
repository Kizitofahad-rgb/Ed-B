import { Check } from "lucide-react";

/** Three clear application steps, with past/current/future states. */
export function StepLine({ current = 1 }: { current?: 1 | 2 | 3 }) {
  const labels = ["Find", "Apply", "Track"];
  return (
    <ol aria-label="Application steps" className="design-step-line">
      {labels.map((label, index) => {
        const step = index + 1;
        const done = step < current;
        return (
          <li
            key={label}
            aria-current={step === current ? "step" : undefined}
            className={step <= current ? "is-current" : ""}
          >
            <span>{done ? <Check size={14} aria-hidden="true" /> : step}</span>
            <small>{label}</small>
          </li>
        );
      })}
    </ol>
  );
}
