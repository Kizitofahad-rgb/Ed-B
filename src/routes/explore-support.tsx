import { useMemo, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowRight, BadgeCheck, FilterX, Search, Shield, X } from "lucide-react";
import { AppShell, PageHeader } from "@/components/edbridge/AppShell";
import { EmptyStateCard, SupportRequestCard } from "@/components/edbridge/pieces";
import { Button } from "@/components/ui/button";
import { peopleById } from "@/lib/edbridge/data";
import { useEdBridge } from "@/lib/edbridge/store";
import type { SupportType } from "@/lib/edbridge/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/explore-support")({
  head: () => ({
    meta: [{ title: "Support a Student · Ed-Bridge" }],
  }),
  component: ExploreSupportScreen,
});

const categories = [
  "All",
  "Tuition",
  "Accommodation",
  "Laptop / Equipment",
  "Mentorship",
  "Career / Internship",
];

const supportTypes: { value: SupportType; label: string }[] = [
  { value: "financial", label: "Money gift (Demo)" },
  { value: "mentorship", label: "Mentorship" },
  { value: "resource", label: "Laptop / Books" },
  { value: "opportunity", label: "Work / Lead" },
  { value: "referral", label: "Warm intro" },
];

function ExploreSupportScreen() {
  const { requests } = useEdBridge();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedSupportType, setSelectedSupportType] = useState<SupportType | null>(null);
  const [onlyPrivate, setOnlyPrivate] = useState(false);
  const [onlyApproved, setOnlyApproved] = useState(true);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return requests.filter((req) => {
      const personName = peopleById[req.personId]?.name ?? "";
      const matchesQuery =
        !q ||
        req.title.toLowerCase().includes(q) ||
        req.need.toLowerCase().includes(q) ||
        req.aliasLabel.toLowerCase().includes(q) ||
        personName.toLowerCase().includes(q);
      const matchesCat = selectedCategory === "All" || req.category === selectedCategory;
      const matchesType = !selectedSupportType || req.supportTypes.includes(selectedSupportType);
      const matchesShield = !onlyPrivate || req.disclosureLevel === "shielded-alias";
      const matchesStatus = !onlyApproved || req.status === "verified";
      return matchesQuery && matchesCat && matchesType && matchesShield && matchesStatus;
    });
  }, [requests, query, selectedCategory, selectedSupportType, onlyPrivate, onlyApproved]);

  return (
    <AppShell>
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-4 py-6 sm:px-6 lg:px-8">
        <PageHeader
          eyebrow="SUPPORT A STUDENT"
          title="Verified student requests"
          subtitle={`${filtered.length} active requests · Private by default, with clear rules on where every shilling goes.`}
          action={
            <Button
              onClick={() => navigate({ to: "/student", search: { ask: "1" } })}
              className="min-h-11"
            >
              Ask for support
            </Button>
          }
        />

        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tuition, hostel, laptop, CoCIS…"
            className="h-12 w-full rounded-2xl border border-border bg-card pl-10 pr-12 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-1.5 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-xl text-muted-foreground hover:bg-secondary"
            >
              <X className="h-4 w-4" />
            </button>
          ) : null}
        </div>

        {/* Category pills */}
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={cn(
                "min-h-11 shrink-0 rounded-full border px-4 text-xs font-bold transition-colors",
                selectedCategory === cat
                  ? "border-[#027A43] bg-[#027A43] text-white"
                  : "border-border bg-card text-foreground hover:bg-secondary",
              )}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Privacy & Support type quick toggles */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setOnlyPrivate((v) => !v)}
            className={cn(
              "inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-4 text-xs font-bold transition-colors",
              onlyPrivate
                ? "border-[#10231A] bg-[#10231A] text-white"
                : "border-border bg-card text-foreground hover:bg-secondary",
            )}
          >
            <Shield className="h-3.5 w-3.5" /> Private by default
          </button>

          <button
            type="button"
            onClick={() => setOnlyApproved((v) => !v)}
            className={cn(
              "inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-4 text-xs font-bold transition-colors",
              onlyApproved
                ? "border-[#027A43] bg-[#E3F6EA] text-[#027A43]"
                : "border-border bg-card text-foreground hover:bg-secondary",
            )}
          >
            <BadgeCheck className="h-3.5 w-3.5" /> Approved only
          </button>

          {supportTypes.map((t) => (
            <button
              key={t.value}
              type="button"
              onClick={() => setSelectedSupportType((prev) => (prev === t.value ? null : t.value))}
              className={cn(
                "min-h-11 shrink-0 rounded-full border px-4 text-xs font-semibold transition-colors",
                selectedSupportType === t.value
                  ? "border-[#027A43] bg-[#E3F6EA] text-[#027A43]"
                  : "border-border bg-card text-foreground hover:bg-secondary",
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <EmptyStateCard
            icon={FilterX}
            title="No matching requests"
            subtitle="Clear your search or turn off one filter to see more student requests."
            actionLabel="Reset filters"
            onAction={() => {
              setQuery("");
              setSelectedCategory("All");
              setSelectedSupportType(null);
              setOnlyPrivate(false);
              setOnlyApproved(false);
            }}
          />
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((req) => (
              <SupportRequestCard key={req.id} request={req} />
            ))}
          </div>
        )}

        {/* One clear next step */}
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-5">
          <div>
            <p className="text-sm font-bold text-foreground">
              Want to back a student founder instead?
            </p>
            <p className="text-xs text-muted-foreground">
              Follow student businesses across Makerere and reach out directly.
            </p>
          </div>
          <Button
            variant="outline"
            onClick={() => navigate({ to: "/businesses" })}
            className="min-h-11"
          >
            See student businesses <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </AppShell>
  );
}
