import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface DiscoveryRibbonItem {
  id: string;
  title: string;
  subtitle: string;
  meta: string;
  imageUrl?: string;
  actionLabel: string;
  actionActive: boolean;
  onAction: () => void;
}

/**
 * Mid-feed horizontal discovery ribbon inspired by modern social recommendation
 * carousels — rendered in Ed-Bridge's editorial linen aesthetic with clear
 * contextual copy, one-tap actions, and a dismiss control.
 */
export function DiscoveryRibbon({
  eyebrow,
  title,
  items,
  onDismiss,
  actionAriaPrefix = "Action for",
}: {
  eyebrow: string;
  title: string;
  items: DiscoveryRibbonItem[];
  onDismiss: () => void;
  actionAriaPrefix?: string;
}) {
  if (items.length === 0) return null;

  return (
    <section
      aria-label={title}
      className="-mx-4 border-y border-border bg-secondary/55 px-4 py-5 sm:mx-0 sm:rounded-2xl sm:border sm:px-5"
    >
      <div className="mb-3.5 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold tracking-wide text-primary">{eyebrow}</p>
          <h2 className="font-display mt-0.5 text-base font-bold text-foreground">{title}</h2>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label={`Hide ${title}`}
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-card hover:text-foreground"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1">
        {items.map((item) => (
          <article
            key={item.id}
            className="flex w-52 shrink-0 snap-start flex-col justify-between overflow-hidden rounded-xl border border-border bg-card shadow-[var(--shadow-card)]"
          >
            <div>
              {item.imageUrl ? (
                <div className="aspect-[16/10] w-full overflow-hidden bg-secondary">
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
              ) : null}
              <div className="space-y-1 p-3.5">
                <p className="truncate text-[11px] font-semibold text-primary tabular-nums">
                  {item.meta}
                </p>
                <h3 className="line-clamp-1 font-display text-sm font-bold text-foreground">
                  {item.title}
                </h3>
                <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                  {item.subtitle}
                </p>
              </div>
            </div>

            <div className="px-3.5 pb-3.5">
              <button
                type="button"
                aria-label={`${actionAriaPrefix} ${item.title}`}
                aria-pressed={item.actionActive}
                onClick={item.onAction}
                className={cn(
                  "inline-flex min-h-10 w-full items-center justify-center rounded-full border text-xs font-bold transition-colors",
                  item.actionActive
                    ? "border-primary/40 bg-accent text-primary"
                    : "border-primary bg-primary text-primary-foreground hover:bg-[#FF7A45]",
                )}
              >
                {item.actionLabel}
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
