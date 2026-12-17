/** A touch-friendly, keyboard-operable switch using the native button element. */
export function Switch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className="design-switch-touch"
    >
      <span className={`design-switch${checked ? " is-on" : ""}`}>
        <span />
      </span>
    </button>
  );
}
