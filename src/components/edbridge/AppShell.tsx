import { useState, type ReactNode } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { Bell, Briefcase, HeartHandshake, School, Shield, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BrandMark, BrandWordmark } from "@/components/edbridge/BrandMark";
import { useEdBridge } from "@/lib/edbridge/store";
import { cn } from "@/lib/utils";
import { FEEDBACK_FORM_URL } from "@/lib/config/env";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";

/** Three main pillars + Me across desktop and mobile */
const mainNavItems = [
  { to: "/explore-support", label: "Support", icon: HeartHandshake },
  { to: "/businesses", label: "Businesses", icon: Briefcase },
  { to: "/scholarships", label: "Scholarships", icon: School },
  { to: "/student", label: "Me", icon: UserRound },
] as const;

export function AppShell({ children }: { children: ReactNode; headerTone?: "auto" | "dark" }) {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground pb-20 md:pb-0">
      <PrototypeRibbon />
      <SiteHeader />
      <main className="min-w-0 flex-1">{children}</main>
      <SiteFooter />
      <MobileBottomBar />
    </div>
  );
}

function PrototypeRibbon() {
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackNote, setFeedbackNote] = useState("");

  const handleOpenFeedback = () => {
    if (FEEDBACK_FORM_URL) {
      window.open(FEEDBACK_FORM_URL, "_blank", "noopener,noreferrer");
      return;
    }
    setFeedbackOpen(true);
  };

  return (
    <>
      <div
        role="region"
        aria-label="Prototype notice"
        className="border-b border-border bg-[#10231A] px-3 py-1 text-xs text-white"
      >
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
          <p className="font-medium text-white">Prototype: sample data, no real money.</p>
          <button
            type="button"
            onClick={handleOpenFeedback}
            className="inline-flex min-h-11 items-center rounded-full border border-[#8CE99A]/60 bg-[#183628] px-3.5 text-xs font-semibold text-[#E2F7E8] transition-colors hover:bg-[#214836] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8CE99A]"
          >
            Send feedback
          </button>
        </div>
      </div>

      <Dialog open={feedbackOpen} onOpenChange={setFeedbackOpen}>
        <DialogContent className="max-w-md bg-card">
          <DialogHeader>
            <DialogTitle>Send prototype feedback</DialogTitle>
            <DialogDescription>
              Tell us what felt confusing or slow. In live builds this opens{" "}
              <code className="text-xs">VITE_FEEDBACK_FORM_URL</code>.
            </DialogDescription>
          </DialogHeader>
          <textarea
            rows={4}
            value={feedbackNote}
            onChange={(e) => setFeedbackNote(e.target.value)}
            placeholder="Write a short note for the Ed-Bridge team…"
            className="w-full rounded-xl border border-border bg-background p-3 text-sm text-foreground focus:border-primary focus:outline-none"
          />
          <DialogFooter>
            <Button variant="ghost" onClick={() => setFeedbackOpen(false)} className="min-h-11">
              Close
            </Button>
            <Button
              className="min-h-11"
              onClick={() => {
                if (!feedbackNote.trim()) {
                  toast.info("Write a quick note first, or close to return.");
                  return;
                }
                setFeedbackNote("");
                setFeedbackOpen(false);
                toast.success("Feedback noted in this prototype session.");
              }}
            >
              Save feedback
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function MobileBottomBar() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 backdrop-blur-lg md:hidden"
    >
      <div className="mx-auto grid max-w-lg grid-cols-4 px-1 py-1">
        {mainNavItems.map((tab) => {
          const active = pathname === tab.to || pathname.startsWith(`${tab.to}/`);
          const Icon = tab.icon;
          return (
            <Link
              key={tab.to}
              to={tab.to}
              className="flex min-h-12 flex-col items-center justify-center gap-0.5 py-1 text-center"
            >
              <span
                className={cn(
                  "flex h-7 w-13 items-center justify-center rounded-full transition-colors",
                  active
                    ? "bg-[var(--nav-active-bg)] text-[var(--nav-active-fg)]"
                    : "text-muted-foreground",
                )}
              >
                <Icon className="h-4.5 w-4.5" />
              </span>
              <span
                className={cn(
                  "text-xs leading-tight",
                  active ? "font-bold text-primary" : "font-medium text-muted-foreground",
                )}
              >
                {tab.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export function SiteHeader() {
  const { notifications } = useEdBridge();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const unread = notifications.filter((n) => !n.read).length;

  return (
    <header className="sticky top-0 z-40 border-b border-border/90 bg-background/95 text-foreground backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Link
          to="/"
          className="flex min-h-11 shrink-0 items-center transition-opacity hover:opacity-90"
        >
          <BrandWordmark />
        </Link>

        {/* Three main pillars + Me */}
        <nav aria-label="Main navigation" className="hidden items-center gap-1 md:flex">
          {mainNavItems.map((item) => {
            const active = pathname === item.to || pathname.startsWith(`${item.to}/`);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold transition-colors",
                  active
                    ? "bg-[var(--nav-active-bg)] text-[var(--nav-active-fg)]"
                    : "text-foreground hover:bg-secondary",
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Clean right actions: notifications + single primary CTA */}
        <div className="flex items-center gap-2">
          <Link
            to="/notifications"
            aria-label="Notifications"
            title="Notifications"
            className="relative inline-flex h-11 w-11 items-center justify-center rounded-full text-foreground transition-colors hover:bg-secondary"
          >
            <Bell className="h-5 w-5" />
            {unread > 0 && (
              <span className="absolute right-1.5 top-1.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-[#FFB020] px-1 text-[10px] font-extrabold text-[#10231A]">
                {unread}
              </span>
            )}
          </Link>

          <Button
            size="sm"
            onClick={() => navigate({ to: "/student", search: { ask: "1" } })}
            className="min-h-11 rounded-full px-4 text-xs font-bold"
          >
            <Shield className="h-3.5 w-3.5" />
            Ask for support
          </Button>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-card text-foreground">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-2.5">
            <div className="flex items-center gap-2.5">
              <BrandMark size={34} />
              <div>
                <p className="font-display text-base font-bold text-foreground">Ed-Bridge</p>
                <p className="text-xs font-semibold text-primary">Makerere student network</p>
              </div>
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Private tuition help, student small businesses, and clear scholarship paths across
              Makerere circles.
            </p>
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-foreground">Explore</p>
            <ul className="mt-3 space-y-2 text-xs text-muted-foreground">
              <li>
                <Link to="/home" className="inline-flex min-h-8 items-center hover:text-primary">
                  Today&apos;s Feed
                </Link>
              </li>
              <li>
                <Link
                  to="/explore-support"
                  className="inline-flex min-h-8 items-center hover:text-primary"
                >
                  Support a Student
                </Link>
              </li>
              <li>
                <Link
                  to="/businesses"
                  className="inline-flex min-h-8 items-center hover:text-primary"
                >
                  Student Businesses
                </Link>
              </li>
              <li>
                <Link
                  to="/scholarships"
                  className="inline-flex min-h-8 items-center hover:text-primary"
                >
                  Scholarships
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-foreground">Your Space</p>
            <ul className="mt-3 space-y-2 text-xs text-muted-foreground">
              <li>
                <Link to="/student" className="inline-flex min-h-8 items-center hover:text-primary">
                  Me &amp; My Requests
                </Link>
              </li>
              <li>
                <Link
                  to="/onboarding"
                  className="inline-flex min-h-8 items-center hover:text-primary"
                >
                  Quick Join (4 steps)
                </Link>
              </li>
              <li>
                <Link
                  to="/explore-communities"
                  className="inline-flex min-h-8 items-center hover:text-primary"
                >
                  Campus Circles
                </Link>
              </li>
              <li>
                <Link
                  to="/notifications"
                  className="inline-flex min-h-8 items-center hover:text-primary"
                >
                  Updates &amp; Reminders
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-foreground">
              Trust &amp; Partners
            </p>
            <ul className="mt-3 space-y-2 text-xs text-muted-foreground">
              <li>
                <Link to="/about" className="inline-flex min-h-8 items-center hover:text-primary">
                  How Ed-Bridge Works
                </Link>
              </li>
              <li>
                <Link
                  to="/organization"
                  className="inline-flex min-h-8 items-center hover:text-primary"
                >
                  Partner Portal
                </Link>
              </li>
              <li>
                <Link to="/admin" className="inline-flex min-h-8 items-center hover:text-primary">
                  Verification Queue
                </Link>
              </li>
              <li>
                <Link to="/impact" className="inline-flex min-h-8 items-center hover:text-primary">
                  Gift &amp; Outcome Records
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 space-y-2 border-t border-border pt-6 text-xs text-muted-foreground">
          <p className="text-foreground/90">
            <strong>Honest prototype notice:</strong> Demo payment: no real money moved. Posting or
            applying never guarantees aid. If a request is found to be false, gifts are refunded
            where possible.
          </p>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p>© {new Date().getFullYear()} Ed-Bridge — Makerere University student network.</p>
            <p>To rise by lifting others · Private by default</p>
          </div>
        </div>
      </div>
    </footer>
  );
}

export function PageHeader({
  title,
  subtitle,
  eyebrow,
  action,
}: {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        {eyebrow && (
          <p className="text-xs font-bold uppercase tracking-wider text-primary">{eyebrow}</p>
        )}
        <h1 className="font-display mt-0.5 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
          {title}
        </h1>
        {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {action ? <div>{action}</div> : null}
    </div>
  );
}
