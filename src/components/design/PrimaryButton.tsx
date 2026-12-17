import { ArrowRight } from "lucide-react";

/** A high-contrast primary action with an optional directional cue. */
export function PrimaryButton({
  children,
  onClick,
  arrow = false,
  type = "button",
}: {
  children: React.ReactNode;
  onClick?: () => void;
  arrow?: boolean;
  type?: "button" | "submit";
}) {
  return (
    <button type={type} onClick={onClick} className="design-primary-button">
      {children}
      {arrow && <ArrowRight size={18} aria-hidden="true" />}
    </button>
  );
}
