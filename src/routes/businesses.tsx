import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { MessageCircle, Star, UserRoundCheck } from "lucide-react";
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
  const [followed, setFollowed] = useState<string[]>([]);
  const [whatsappDemoItem, setWhatsappDemoItem] = useState<Opportunity | null>(null);
  const listings = opportunities.filter((item) => item.kind === "Student Business");

  return (
    <AppShell>
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-5 px-4 py-6 sm:px-6">
        <PageHeader
          eyebrow="PILLAR 2 · MUTUAL PROMOTION"
          title="Student businesses"
          subtitle="Spotlight a student venture, follow peers, and contact a business when it shares a WhatsApp number. No orders, inventory, or payments."
        />
        <nav aria-label="Explore opportunities" className="flex gap-2 border-b border-border pb-3">
          <Link
            to="/businesses"
            className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
          >
            Businesses
          </Link>
          <Link
            to="/scholarships"
            className="rounded-full border border-border px-4 py-2 text-sm font-semibold text-foreground"
          >
            Scholarships
          </Link>
        </nav>
        {listings.length === 0 ? (
          <p className="rounded-2xl border border-border bg-card p-5 text-sm text-muted-foreground">
            No business spotlights are available yet.
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
                      ? "Following this spotlight in the demo"
                      : "Unfollowed spotlight",
                  );
                }}
                onWhatsAppDemo={() => setWhatsappDemoItem(item)}
              />
            ))}
          </div>
        )}
        <p className="text-xs text-muted-foreground">
          Spotlights and follows in this prototype are demo interactions.
        </p>
      </div>

      <Dialog
        open={whatsappDemoItem !== null}
        onOpenChange={(open) => !open && setWhatsappDemoItem(null)}
      >
        <DialogContent className="max-w-sm bg-card">
          <DialogHeader>
            <DialogTitle>WhatsApp contact (Demo)</DialogTitle>
            <DialogDescription>
              Demo: in the live app this opens WhatsApp with the business owner.
            </DialogDescription>
          </DialogHeader>
          {whatsappDemoItem ? (
            <p className="text-xs text-muted-foreground">
              Spotlight:{" "}
              <span className="font-semibold text-foreground">{whatsappDemoItem.title}</span>
            </p>
          ) : null}
          <DialogFooter>
            <Button type="button" onClick={() => setWhatsappDemoItem(null)}>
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
    <article className="overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--shadow-card)]">
      {item.imageUrl ? (
        <img src={item.imageUrl} alt="" loading="lazy" className="h-40 w-full object-cover" />
      ) : null}
      <div className="space-y-3 p-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-primary">
            {item.businessCategory ?? "Business spotlight"}
          </p>
          <h2 className="mt-1 text-lg font-bold text-foreground">{item.title}</h2>
          <p className="mt-1 text-xs text-muted-foreground">Makerere student · {item.location}</p>
        </div>
        <p className="text-sm text-foreground">{item.summary}</p>
        {item.productsOrServices?.length ? (
          <p className="text-xs text-muted-foreground">
            Offers: {item.productsOrServices.join(" · ")}
          </p>
        ) : null}
        <div className="grid grid-cols-2 gap-2">
          <Button type="button" variant="outline" onClick={onFollow} className="h-11">
            <Star className="h-4 w-4" aria-hidden="true" /> {isFollowed ? "Following" : "Follow"}
          </Button>
          {hasDemoContact ? (
            <Button type="button" onClick={onWhatsAppDemo} className="h-11">
              <MessageCircle className="h-4 w-4" aria-hidden="true" /> WhatsApp
            </Button>
          ) : (
            <Button
              type="button"
              variant="outline"
              disabled
              className="h-11"
              title="This demo spotlight has no contact number."
            >
              <UserRoundCheck className="h-4 w-4" aria-hidden="true" /> No contact yet
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}
