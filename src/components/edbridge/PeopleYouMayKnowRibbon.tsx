import { Check, Clock, UserCheck, UserPlus, X } from "lucide-react";
import { UserAvatar } from "@/components/edbridge/pieces";
import type { SuggestedPersonCard } from "@/lib/edbridge/feedAlgorithm";
import { cn } from "@/lib/utils";

export function PeopleYouMayKnowRibbon({
  people,
  getStatus,
  onConnect,
  onAccept,
  onRemove,
  onDismiss,
  onSeeAll,
}: {
  people: SuggestedPersonCard[];
  getStatus: (id: string) => "none" | "pending" | "incoming" | "connected";
  onConnect: (person: SuggestedPersonCard) => void;
  onAccept: (person: SuggestedPersonCard) => void;
  onRemove: (person: SuggestedPersonCard) => void;
  onDismiss: (id: string) => void;
  onSeeAll?: () => void;
}) {
  if (people.length === 0) return null;

  return (
    <section
      aria-label="People you may know"
      className="overflow-hidden rounded-2xl border border-border bg-card py-5 shadow-[var(--shadow-card)]"
    >
      <div className="flex items-center justify-between gap-3 px-4 sm:px-5">
        <div className="min-w-0">
          <h2 className="font-display text-sm font-bold text-foreground">People you may know</h2>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">
            From your university, school, and shared circles
          </p>
        </div>
        {onSeeAll ? (
          <button
            type="button"
            onClick={onSeeAll}
            className="min-h-9 shrink-0 px-2 text-xs font-semibold text-primary hover:underline cursor-pointer"
          >
            See all
          </button>
        ) : null}
      </div>

      <div className="mt-4 flex snap-x snap-mandatory gap-3.5 overflow-x-auto px-4 pb-1.5 sm:px-5">
        {people.map((person) => {
          const status = getStatus(person.id);
          return (
            <div
              key={person.id}
              className="relative flex w-[172px] shrink-0 snap-start flex-col items-center rounded-2xl border border-border bg-background/60 px-3.5 pb-3.5 pt-4 text-center transition-colors hover:border-primary/35"
            >
              <button
                type="button"
                aria-label={`Dismiss ${person.name}`}
                onClick={() => onDismiss(person.id)}
                className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>

              <div className="rounded-full p-0.5 ring-1 ring-primary/35">
                <UserAvatar
                  name={person.name}
                  size={60}
                  photoKey={person.photoKey}
                  photoUrl={person.photoUrl}
                />
              </div>

              <p className="mt-2.5 w-full truncate font-display text-sm font-bold text-foreground">
                {person.name}
              </p>
              <p className="mt-0.5 w-full truncate text-[11px] font-medium text-primary">
                {person.sharedReason}
              </p>
              <p className="mt-0.5 line-clamp-1 w-full text-[11px] text-muted-foreground">
                {person.headline}
              </p>

              <button
                type="button"
                onClick={() => {
                  if (status === "incoming") onAccept(person);
                  else if (status === "pending" || status === "connected") onRemove(person);
                  else onConnect(person);
                }}
                className={cn(
                  "mt-3 inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold transition-colors cursor-pointer",
                  status === "connected"
                    ? "border border-primary/35 bg-accent text-primary"
                    : status === "pending"
                      ? "border border-border bg-secondary text-muted-foreground hover:text-foreground"
                      : status === "incoming"
                        ? "bg-primary text-primary-foreground hover:opacity-90"
                        : "bg-primary text-primary-foreground hover:opacity-90",
                )}
              >
                {status === "connected" ? (
                  <>
                    <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    Connected
                  </>
                ) : status === "pending" ? (
                  <>
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    Pending
                  </>
                ) : status === "incoming" ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    Accept
                  </>
                ) : (
                  <>
                    <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                    Connect
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
