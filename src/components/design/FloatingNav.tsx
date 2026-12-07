import { Bookmark, House, UserRound } from "lucide-react";

/** A bottom navigation preview with safe-area spacing and clear active state. */
export function FloatingNav({ active = "Home" }: { active?: "Home" | "Saved" | "Me" }) {
  const items = [
    { label: "Home", Icon: House },
    { label: "Saved", Icon: Bookmark },
    { label: "Me", Icon: UserRound },
  ];
  return (
    <nav aria-label="Main navigation" className="design-floating-nav">
      {items.map(({ label, Icon }) => (
        <button
          type="button"
          key={label}
          aria-current={active === label ? "page" : undefined}
          className={active === label ? "is-active" : ""}
        >
          <Icon size={18} aria-hidden="true" />
          <span>{label}</span>
        </button>
      ))}
    </nav>
  );
}
