import { Bookmark, House, UserRound } from "lucide-react";

/** A bottom navigation preview with safe-area spacing and clear active state. */
export function FloatingNav({
  active = "Home",
  mode = "floating",
  label = "Main navigation",
}: {
  active?: "Home" | "Saved" | "Me";
  mode?: "floating" | "inline";
  label?: string;
}) {
  const items = [
    { label: "Home", Icon: House },
    { label: "Saved", Icon: Bookmark },
    { label: "Me", Icon: UserRound },
  ];
  return (
    <nav
      aria-label={label}
      className={`design-floating-nav${mode === "inline" ? " design-floating-nav--inline" : ""}`}
    >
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
