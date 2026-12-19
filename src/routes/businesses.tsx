import { useMemo, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowRight, MessageCircle, Repeat2, UserCheck, UserPlus } from "lucide-react";
import { AppShell, PageHeader } from "@/components/edbridge/AppShell";
import { DiscoveryRibbon } from "@/components/edbridge/DiscoveryRibbon";
import { UserAvatar } from "@/components/edbridge/pieces";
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
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export const Route = createFileRoute("/businesses")({
  head: () => ({ meta: [{ title: "Student Businesses · Ed-Bridge" }] }),
  component: BusinessesPage,
});

function BusinessesPage() {
  const { opportunities } = useEdBridge();
  const navigate = useNavigate();
  const [followed, setFollowed] = useState<string[]>([]);
  const [boosted, setBoosted] = useState<string[]>([]);
  const [showRibbon, setShowRibbon] = useState(true);
  const [contactDemoItem, setContactDemoItem] = useState<Opportunity | null>(null);

  const listings = useMemo(
    () => opportunities.filter((item) => item.kind === "Student Business"),
    [opportunities],
  );

  const toggleFollow = (id: string, title: string) => {
    setFollowed((prev) => {
      const exists = prev.includes(id);
      toast.success(exists ? `Unfollowed ${title}` : `Following ${title} (demo)`);
      return exists ? prev.filter((x) => x !== id) : [...prev, id];
    });
  };

  const toggleBoost = (id: string, title: string) => {
    setBoosted((prev) => {
      const exists = prev.includes(id);
      toast.success(
        exists ? `Removed boost from ${title}` : `Boosted ${title} to your circles (demo)`,
      );
      return exists ? prev.filter((x) => x !== id) : [...prev, id];
    });
  };

  // Surface the mid-feed "businesses you may want to follow" ribbon after the first 2 posts
  const leadingPosts = listings.slice(0, 2);
  const trailingPosts = listings.slice(2);
  const suggestedRibbonItems = listings.map((biz) => {
    const isFollowed = followed.includes(biz.id);
    return {
      id: biz.id,
      title: biz.title,
      subtitle: biz.founderLabel ?? biz.location,
      meta: `${biz.businessCategory ?? "Student Venture"} · ${biz.patronsCount ?? 18} backers`,
      imageUrl: biz.imageUrl,
      actionLabel: isFollowed ? "Following" : "Follow",
      actionActive: isFollowed,
      onAction: () => toggleFollow(biz.id, biz.title),
    };
  });

  return (
    <AppShell>
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 py-6 sm:px-6 lg:py-8">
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
          <div className="space-y-6">
            {leadingPosts.map((item) => (
              <BusinessFeedCard
                key={item.id}
                item={item}
                isFollowed={followed.includes(item.id)}
                isBoosted={boosted.includes(item.id)}
                onFollow={() => toggleFollow(item.id, item.title)}
                onBoost={() => toggleBoost(item.id, item.title)}
                onContactDemo={() => setContactDemoItem(item)}
              />
            ))}

            {showRibbon && suggestedRibbonItems.length > 0 ? (
              <DiscoveryRibbon
                eyebrow="Suggested from your Makerere circles"
                title="Student businesses you may want to follow"
                items={suggestedRibbonItems}
                onDismiss={() => setShowRibbon(false)}
                actionAriaPrefix="Follow"
              />
            ) : null}

            {trailingPosts.map((item) => (
              <BusinessFeedCard
                key={item.id}
                item={item}
                isFollowed={followed.includes(item.id)}
                isBoosted={boosted.includes(item.id)}
                onFollow={() => toggleFollow(item.id, item.title)}
                onBoost={() => toggleBoost(item.id, item.title)}
                onContactDemo={() => setContactDemoItem(item)}
              />
            ))}
          </div>
        )}

        <p className="text-xs text-muted-foreground">
          Follows, boosts, and contact buttons in this prototype are demo interactions.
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
        open={contactDemoItem !== null}
        onOpenChange={(open) => !open && setContactDemoItem(null)}
      >
        <DialogContent className="max-w-sm bg-card">
          <DialogHeader>
            <DialogTitle>Contact business (Demo)</DialogTitle>
            <DialogDescription>
              Demo: in the live app this opens a chat with the student founder. No orders or
              payments happen here.
            </DialogDescription>
          </DialogHeader>
          {contactDemoItem ? (
            <p className="text-xs text-muted-foreground">
              Business:{" "}
              <span className="font-semibold text-foreground">{contactDemoItem.title}</span>
            </p>
          ) : null}
          <DialogFooter>
            <Button type="button" onClick={() => setContactDemoItem(null)} className="min-h-11">
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}

function BusinessFeedCard({
  item,
  isFollowed,
  isBoosted,
  onFollow,
  onBoost,
  onContactDemo,
}: {
  item: Opportunity;
  isFollowed: boolean;
  isBoosted: boolean;
  onFollow: () => void;
  onBoost: () => void;
  onContactDemo: () => void;
}) {
  const boostCount = (item.boostedCount ?? 12) + (isBoosted ? 1 : 0);

  return (
    <article className="overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--shadow-card)]">
      <div className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <UserAvatar name={item.founderLabel ?? item.title} size={40} />
          <div className="min-w-0">
            <p className="truncate font-display text-sm font-bold text-foreground">
              {item.founderLabel ?? item.title}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {item.businessCategory ?? "Student business"} <span aria-hidden="true">·</span>{" "}
              {item.location}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onFollow}
          className={cn(
            "inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-colors",
            isFollowed
              ? "border-[#0B6E4F]/30 bg-accent text-[#0B6E4F]"
              : "border-border bg-card text-foreground hover:bg-secondary",
          )}
        >
          {isFollowed ? (
            <>
              <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Following
            </>
          ) : (
            <>
              <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
              Follow
            </>
          )}
        </button>
      </div>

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

      <div className="space-y-2 px-4 pb-3 pt-4 sm:px-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-foreground">{item.title}</h2>
          <span className="text-xs font-semibold text-[#0B6E4F] tabular-nums">
            {item.compensation}
          </span>
        </div>
        <p className="text-sm leading-relaxed text-muted-foreground">{item.summary}</p>
        {item.productsOrServices?.length ? (
          <p className="text-xs text-foreground/80">
            Offers: {item.productsOrServices.join(" · ")}
          </p>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-3 py-2 sm:px-4">
        <button
          type="button"
          onClick={onBoost}
          aria-pressed={isBoosted}
          className={cn(
            "inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors",
            isBoosted
              ? "bg-accent text-[#0B6E4F]"
              : "text-muted-foreground hover:bg-secondary hover:text-foreground",
          )}
        >
          <Repeat2 className="h-4 w-4" aria-hidden="true" />
          <span className="tabular-nums">
            {isBoosted ? `Boosted · ${boostCount}` : `Boost · ${boostCount}`}
          </span>
        </button>

        <button
          type="button"
          onClick={onContactDemo}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-border bg-card px-4 text-xs font-semibold text-foreground transition-colors hover:bg-secondary"
        >
          <MessageCircle className="h-4 w-4 text-[#0B6E4F]" aria-hidden="true" />
          Contact (Demo)
        </button>
      </div>
    </article>
  );
}
