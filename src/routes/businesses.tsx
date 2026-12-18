import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowRight, MessageCircle, Star, UserRoundCheck } from "lucide-react";
import { AppShell, PageHeader } from "@/components/edbridge/AppShell";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useEdBridge } from "@/lib/edbridge/store";
import type { Opportunity } from "@/lib/edbridge/types";
import { toast } from "sonner";

export const Route = createFileRoute("/businesses")({
  head: () => ({ meta: [{ title: "Student Businesses · Ed-Bridge" }] }),
  component: BusinessesPage,
});

function BusinessesPage() {
  const { opportunities } = useEdBridge();
  const navigate = useNavigate();
  const [followed, setFollowed] = useState<string[]>([]);
  const [whatsappDemoItem, setWhatsappDemoItem] = useState<Opportunity | null>(null);
  const listings = opportunities.filter((item) => item.kind === "Student Business");

  return (
    <AppShell>
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-4 py-6 sm:px-6 lg:px-8">
        <PageHeader
          eyebrow="STUDENT BUSINESSES"
          title="Grow a student business"
          subtitle="Follow campus founders and message them directly. No cart, inventory, or middleman."
        />

        {listings.length === 0 ? (
          <p className="rounded-2xl border border-border bg-card p-5 text-sm text-muted-foreground">
            No business spotlights are available yet.
          </p>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {listings.map((item) => (
              <BusinessSpotlight
                key={item.id}
                item={item}
                isFollowed={followed.includes(item.id)}
                onFollow={() => {
                  const next = followed.includes(item.id)
                    ? followed.filter((id) => id !== item.id)
                    : [...followed, item.id];
                  setFollowed(next);
                  toast.success(
                    next.includes(item.id)
                      ? "Following this business in the demo"
                      : "Unfollowed business",
                  );
                }}
                onWhatsAppDemo={() => setWhatsappDemoItem(item)}
              />
            ))}
          </div>
        )}

        <p className="text-xs text-muted-foreground">
          Follows and contact buttons in this prototype are demo interactions.
        </p>

        {/* One clear next step */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-5">
          <div>
            <p className="text-sm font-bold text-foreground">
              Looking for tuition or study grants?
            </p>
            <p className="text-xs text-muted-foreground">
              Check verified scholarships with clear closing dates and steps.
            </p>
          </div>
          <Button
            variant="outline"
            onClick={() => navigate({ to: "/scholarships" })}
            className="min-h-11"
          >
            Find scholarships <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <Dialog
        open={whatsappDemoItem !== null}
        onOpenChange={(open) => !open && setWhatsappDemoItem(null)}
      >
        <DialogContent className="max-w-sm bg-card">
          <DialogHeader>
            <DialogTitle>Contact business (Demo)</DialogTitle>
            <DialogDescription>
              Demo: in the live app this opens a chat with the student founder. No orders or
              payments happen here.
            </DialogDescription>
          </DialogHeader>
          {whatsappDemoItem ? (
            <p className="text-xs text-muted-foreground">
              Business:{" "}
              <span className="font-semibold text-foreground">{whatsappDemoItem.title}</span>
            </p>
          ) : null}
          <DialogFooter>
            <Button type="button" onClick={() => setWhatsappDemoItem(null)} className="min-h-11">
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}

function BusinessSpotlight({
  item,
  isFollowed,
  onFollow,
  onWhatsAppDemo,
}: {
  item: Opportunity;
  isFollowed: boolean;
  onFollow: () => void;
  onWhatsAppDemo: () => void;
}) {
  const hasDemoContact = Boolean(item.whatsappContact?.trim());
  return (
    <article className="flex flex-col justify-between overflow-hidden rounded-3xl border border-border bg-card shadow-[var(--shadow-card)]">
      <div>
        {item.imageUrl ? (
          <img
            src={item.imageUrl}
            alt={item.title}
            loading="lazy"
            className="h-44 w-full object-cover"
          />
        ) : null}
        <div className="space-y-2.5 p-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-primary">
              {item.businessCategory ?? "Student business"}
            </p>
            <h2 className="font-display mt-1 text-lg font-bold text-foreground">{item.title}</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Makerere student · {item.location}
            </p>
          </div>
          <p className="text-sm leading-relaxed text-foreground">{item.summary}</p>
          {item.productsOrServices?.length ? (
            <p className="text-xs text-muted-foreground">
              Offers: {item.productsOrServices.join(" · ")}
            </p>
          ) : null}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 px-5 pb-5">
        <Button type="button" variant="outline" onClick={onFollow} className="min-h-11">
          <Star className="h-4 w-4" aria-hidden="true" /> {isFollowed ? "Following" : "Follow"}
        </Button>
        {hasDemoContact ? (
          <Button type="button" onClick={onWhatsAppDemo} className="min-h-11">
            <MessageCircle className="h-4 w-4" aria-hidden="true" /> Contact (Demo)
          </Button>
        ) : (
          <Button
            type="button"
            variant="outline"
            disabled
            className="min-h-11"
            title="This demo business has no contact yet."
          >
            <UserRoundCheck className="h-4 w-4" aria-hidden="true" /> No contact yet
          </Button>
        )}
      </div>
    </article>
  );
}
