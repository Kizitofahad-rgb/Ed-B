import { Check } from "lucide-react";

/** A small status label that communicates completion without color alone. */
export function Chip({
  state,
  children,
}: {
  state: "done" | "pending" | "neutral";
  children: React.ReactNode;
}) {
  return (
    <span className={`design-chip design-chip--${state}`}>
      {state === "done" && <Check size={14} aria-hidden="true" />}
      <span>{children}</span>
    </span>
  );
}
