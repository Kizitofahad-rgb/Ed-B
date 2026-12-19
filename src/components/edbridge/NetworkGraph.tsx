import { useState } from "react";
import { Check, EyeOff, Lock, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";

type AudienceLens = "classmates" | "circle" | "reviewers";

interface VisibilityRow {
  field: string;
  value: string;
  visible: boolean;
}

const LENSES: Record<
  AudienceLens,
  {
    label: string;
    summary: string;
    rows: VisibilityRow[];
    footerNote: string;
  }
> = {
  classmates: {
    label: "Classmates",
    summary: "What people in your lecture or hostel corridor see.",
    rows: [
      { field: "Your full name & photo", value: "Hidden", visible: false },
      { field: "Student number & portal slip", value: "Hidden", visible: false },
      { field: "Course & year of study", value: "Hidden", visible: false },
      { field: "Request in campus feed", value: "Not shown publicly", visible: false },
    ],
    footerNote: "Asking for tuition help never becomes campus gossip.",
  },
  circle: {
    label: "Your circle",
    summary: "What verified, opted-in alumni & mentors can read.",
    rows: [
      { field: "Display label", value: "Verified #EB-204", visible: true },
      { field: "Enrolment status", value: "Confirmed by Ed-Bridge", visible: true },
      { field: "Verified goal amount", value: "UGX 350,000 balance", visible: true },
      { field: "Where the money goes", value: "Institution (planned)", visible: true },
    ],
    footerNote: "Supporters back verified facts — never a public begging post.",
  },
  reviewers: {
    label: "Ed-Bridge team",
    summary: "What human reviewers inspect privately before approving.",
    rows: [
      { field: "Student portal slip & code", value: "Checked once privately", visible: true },
      { field: "Makerere PRN reference", value: "Matched against balance", visible: true },
      { field: "Who sees the uploaded photo", value: "Reviewer desk only", visible: true },
      { field: "Photo after approval", value: "Removed after check", visible: false },
    ],
    footerNote: "Demo notice: uploaded photos are never stored in this prototype.",
  },
};

/**
 * Realistic interactive privacy-visibility inspector replacing the generic
 * bubble/node diagram. Works instantaneously on slow phones and respects
 * prefers-reduced-motion.
 */
export function NetworkGraph({
  interactive = true,
}: {
  centerLabel?: string;
  interactive?: boolean;
}) {
  const [lens, setLens] = useState<AudienceLens>("circle");
  const activeLens = LENSES[lens];

  return (
    <div className="flex flex-col rounded-2xl border border-border bg-background/80 p-4 sm:p-5">
      {/* Interactive segmented lens switcher */}
      <div
        role="tablist"
        aria-label="Inspect who can see a student request"
        className="grid grid-cols-3 gap-1 rounded-xl bg-secondary p-1"
      >
        {(Object.keys(LENSES) as AudienceLens[]).map((key) => {
          const isSelected = lens === key;
          return (
            <button
              key={key}
              role="tab"
              type="button"
              disabled={!interactive}
              aria-selected={isSelected}
              onClick={() => interactive && setLens(key)}
              className={cn(
                "min-h-11 whitespace-nowrap rounded-lg px-2 text-xs font-semibold transition-colors",
                isSelected
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {LENSES[key].label}
            </button>
          );
        })}
      </div>

      {/* Header */}
      <div className="mt-4 flex items-start justify-between gap-3">
        <div>
          <p className="font-display text-sm font-bold text-foreground">
            Sample view: {activeLens.label}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">{activeLens.summary}</p>
        </div>
        <span className="shrink-0 text-primary" aria-hidden="true">
          {lens === "classmates" ? (
            <EyeOff className="h-4.5 w-4.5" />
          ) : lens === "circle" ? (
            <Lock className="h-4.5 w-4.5" />
          ) : (
            <ShieldCheck className="h-4.5 w-4.5" />
          )}
        </span>
      </div>

      {/* Crisp ledger-style visibility rows (zero nested boxes) */}
      <dl className="mt-4 divide-y divide-border/80 border-y border-border/80 text-xs">
        {activeLens.rows.map((row) => (
          <div key={row.field} className="flex items-center justify-between gap-3 py-3">
            <dt className="text-muted-foreground">{row.field}</dt>
            <dd
              className={cn(
                "inline-flex items-center gap-1.5 text-right font-semibold tabular-nums",
                row.visible ? "text-[#0B6E4F]" : "text-foreground/75",
              )}
            >
              {row.visible ? (
                <Check className="h-3.5 w-3.5 shrink-0 text-[#14855F]" aria-hidden="true" />
              ) : (
                <EyeOff className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
              )}
              <span>{row.value}</span>
            </dd>
          </div>
        ))}
      </dl>

      <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{activeLens.footerNote}</p>
    </div>
  );
}
