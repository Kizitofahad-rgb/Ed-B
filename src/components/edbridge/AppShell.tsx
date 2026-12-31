import { useEffect, useState, type ReactNode } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  Bell,
  Briefcase,
  HeartHandshake,
  Home,
  LogIn,
  PhoneCall,
  RefreshCw,
  School,
  Shield,
  UserRound,
  Wifi,
  WifiOff,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { BrandMark, BrandWordmark } from "@/components/edbridge/BrandMark";
import { ProfileOnboardingModal } from "@/components/edbridge/ProfileOnboardingModal";
import { UserAvatar } from "@/components/edbridge/pieces";
import { UssdSimulatorModal } from "@/components/edbridge/UssdSimulatorModal";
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

/** Primary social navigation: Home feed first & default, plus three pillars and Me */
const mainNavItems = [
  { to: "/", label: "Home", icon: Home },
  { to: "/explore-support", label: "Support", icon: HeartHandshake },
  { to: "/businesses", label: "Businesses", icon: Briefcase },
  { to: "/scholarships", label: "Scholarships", icon: School },
  { to: "/student", label: "Me", icon: UserRound },
] as const;

function isNavItemActive(pathname: string, to: (typeof mainNavItems)[number]["to"]) {
  if (to === "/") {
    return pathname === "/" || pathname === "/home";
  }
  return pathname === to || pathname.startsWith(`${to}/`);
}

const ONBOARDING_DISMISSED_KEY = "edbridge.onboarding_prompt_dismissed_v1";

export function AppShell({ children }: { children: ReactNode; headerTone?: "auto" | "dark" }) {
  const [ussdOpen, setUssdOpen] = useState(false);
  const [setupOpen, setSetupOpen] = useState(false);
  const { authUser, profileNeedsSetup } = useEdBridge();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    if (!profileNeedsSetup || !authUser || pathname === "/onboarding") return;
    try {
      const dismissedFor = sessionStorage.getItem(ONBOARDING_DISMISSED_KEY);
      if (dismissedFor === authUser.uid) return;
    } catch {
      /* ignore */
    }
    setSetupOpen(true);
  }, [profileNeedsSetup, authUser, pathname]);

  const handleSetupOpenChange = (open: boolean) => {
    setSetupOpen(open);
    if (!open && authUser) {
      try {
        sessionStorage.setItem(ONBOARDING_DISMISSED_KEY, authUser.uid);
      } catch {
        /* ignore */
      }
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground pb-20 md:pb-0">
      <PrototypeRibbon />
      <SiteHeader />
      <OfflineStatusBar />
      <main className="min-w-0 flex-1">{children}</main>
      <SiteFooter onOpenUssd={() => setUssdOpen(true)} />
      <MobileBottomBar />
      <UssdSimulatorModal open={ussdOpen} onOpenChange={setUssdOpen} />
      <ProfileOnboardingModal open={setupOpen} onOpenChange={handleSetupOpenChange} />
    </div>
  );
}

function OfflineStatusBar() {
  const { isOffline, queuedDonations, syncQueuedDonations, toggleSimulatedOffline } = useEdBridge();
  const pendingCount = queuedDonations.filter((q) => q.status === "queued").length;

  if (!isOffline && pendingCount === 0) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "border-b px-3 py-2 text-xs",
        isOffline
          ? "border-amber-500/30 bg-amber-50 text-[#92400E]"
          : "border-primary/25 bg-accent text-accent-foreground",
      )}
    >
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-1 sm:px-3">
        <p className="flex items-center gap-2 font-semibold">
          {isOffline ? (
            <>
              <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                Offline Mode — Browsing cached appeals
                {pendingCount > 0
                  ? ` · ${pendingCount} donation${pendingCount === 1 ? "" : "s"} queued`
                  : ""}
              </span>
            </>
          ) : (
            <>
              <RefreshCw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                Back online · {pendingCount} queued demo donation{pendingCount === 1 ? "" : "s"}{" "}
                ready to sync
              </span>
            </>
          )}
        </p>
        <div className="flex items-center gap-2">
          {!isOffline && pendingCount > 0 ? (
            <button
              type="button"
              onClick={() => {
                const count = syncQueuedDonations();
                if (count > 0) {
                  toast.success(
                    `Synced ${count} queued demo donation${count === 1 ? "" : "s"} (no real money moved).`,
                  );
                }
              }}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-full bg-primary px-3 text-[11px] font-bold text-primary-foreground cursor-pointer"
            >
              <RefreshCw className="h-3 w-3" />
              Sync now
            </button>
          ) : (
            <button
              type="button"
              onClick={toggleSimulatedOffline}
              className="inline-flex min-h-[34px] items-center rounded-full border border-current/30 bg-card/80 px-3 text-[11px] font-semibold cursor-pointer"
            >
              Go online
            </button>
          )}
        </div>
      </div>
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
        className="border-b border-[#E6DCD1] bg-[#F3EFEA] px-4 py-2 text-xs text-[#4F4740]"
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
          <p className="truncate font-medium text-[#4F4740]">
            Prototype: sample data, no real money.
          </p>
          <button
            type="button"
            onClick={handleOpenFeedback}
            className="inline-flex min-h-8 shrink-0 items-center rounded-full border border-primary/35 bg-white px-3 text-[11px] font-semibold text-[#C84B10] shadow-xs transition-colors hover:bg-[#FFF4EC] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:min-h-9 sm:px-3.5 sm:text-xs"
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
      <div className="mx-auto grid max-w-lg grid-cols-5 px-0.5 py-1">
        {mainNavItems.map((tab) => {
          const active = isNavItemActive(pathname, tab.to);
          const Icon = tab.icon;
          return (
            <Link
              key={tab.to}
              to={tab.to}
              aria-current={active ? "page" : undefined}
              className="flex min-h-12 flex-col items-center justify-center gap-0.5 py-1 text-center"
            >
              <span
                className={cn(
                  "flex h-7 w-10 items-center justify-center rounded-full transition-colors",
                  active
                    ? "bg-[var(--nav-active-bg)] text-[var(--nav-active-fg)]"
                    : "text-muted-foreground",
                )}
              >
                <Icon className="h-[19px] w-[19px]" strokeWidth={active ? 2.4 : 1.9} />
              </span>
              <span
                className={cn(
                  "text-[10.5px] leading-tight tracking-tight",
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
  const {
    notifications,
    isOffline,
    toggleSimulatedOffline,
    authUser,
    cloudProfile,
    profileNeedsSetup,
    authReady,
    signInWithGoogle,
  } = useEdBridge();
  const realAvatarUrl =
    cloudProfile?.avatarDataUrl || cloudProfile?.photoURL || authUser?.photoURL || null;
  const realDisplayName = cloudProfile?.displayName || authUser?.displayName || "Me";
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const unread = notifications.filter((n) => !n.read).length;

  return (
    <header className="sticky top-0 z-40 border-b border-[#E8E1D9] bg-[#FAF8F5]/94 text-[#1A1715] backdrop-blur-xl shadow-[0_1px_0_rgba(26,23,21,0.03),0_10px_28px_-22px_rgba(26,23,21,0.22)]">
      <div className="mx-auto flex h-[66px] max-w-7xl items-center justify-between gap-3 px-4 sm:h-16 sm:px-6 md:grid md:grid-cols-[1fr_auto_1fr] lg:px-8">
        {/* Left: Crisp vector Brand mark + wordmark */}
        <div className="flex shrink-0 items-center justify-start">
          <Link
            to="/"
            className="flex min-h-11 shrink-0 items-center rounded-xl pr-2 transition-opacity hover:opacity-90"
          >
            <BrandWordmark subtitle="Makerere" />
          </Link>
        </div>

        {/* Center: Modern social-platform icon + label underline tabs with Home default */}
        <nav
          aria-label="Main navigation"
          className="hidden h-16 items-stretch justify-center gap-0.5 md:flex lg:gap-1"
        >
          {mainNavItems.map((item) => {
            const active = isNavItemActive(pathname, item.to);
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "group relative flex min-w-[76px] shrink-0 flex-col items-center justify-center gap-1 px-3 text-[11px] font-semibold whitespace-nowrap transition-colors lg:min-w-[88px] lg:px-4",
                  active
                    ? "text-primary"
                    : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground",
                )}
              >
                <Icon
                  className={cn(
                    "h-[19px] w-[19px] transition-transform duration-150 group-hover:scale-105",
                    active ? "text-primary" : "text-muted-foreground group-hover:text-foreground",
                  )}
                  strokeWidth={active ? 2.4 : 1.85}
                  aria-hidden="true"
                />
                <span className={active ? "font-bold tracking-tight" : "font-medium"}>
                  {item.label}
                </span>
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute inset-x-2 bottom-0 h-[3px] rounded-t-full transition-all duration-200",
                    active
                      ? "bg-primary opacity-100 shadow-[0_-2px_12px_rgba(235,100,36,0.65)]"
                      : "bg-primary/40 opacity-0 group-hover:opacity-45",
                  )}
                />
              </Link>
            );
          })}
        </nav>

        {/* Right: Balanced utility controls */}
        <div className="flex shrink-0 items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => {
              const nextOffline = !isOffline;
              toggleSimulatedOffline();
              toast.message(
                nextOffline
                  ? "Offline Mode enabled — browsing cached appeals"
                  : "Back online — live updates restored",
              );
            }}
            aria-pressed={isOffline}
            title={isOffline ? "Switch back online" : "Simulate offline mode"}
            className={cn(
              "hidden min-h-9 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[11px] font-semibold whitespace-nowrap transition-colors cursor-pointer sm:inline-flex",
              isOffline
                ? "border-amber-500/35 bg-amber-50 text-[#92400E]"
                : "border-border bg-secondary/70 text-muted-foreground hover:bg-secondary hover:text-foreground",
            )}
          >
            {isOffline ? (
              <>
                <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden lg:inline">Offline</span>
              </>
            ) : (
              <>
                <span className="h-2 w-2 rounded-full bg-primary" aria-hidden="true" />
                <Wifi className="h-3.5 w-3.5 text-primary sm:hidden" aria-hidden="true" />
                <span className="hidden lg:inline">Online</span>
              </>
            )}
          </button>

          <Link
            to="/notifications"
            aria-label="Notifications"
            title="Notifications"
            className={cn(
              "relative inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors",
              pathname === "/notifications"
                ? "bg-[var(--nav-active-bg)] text-primary"
                : "text-foreground hover:bg-secondary",
            )}
          >
            <Bell className="h-[19px] w-[19px]" />
            {unread > 0 && (
              <span className="absolute right-1 top-1 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-extrabold text-primary-foreground">
                {unread}
              </span>
            )}
          </Link>

          {authReady && !authUser ? (
            <button
              type="button"
              title="Sign in or create your Ed-Bridge account with Google"
              onClick={async () => {
                const ok = await signInWithGoogle();
                if (ok) toast.success("Signed in with Google.");
              }}
              className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full border border-primary/40 bg-accent px-3 text-[11px] font-bold text-primary whitespace-nowrap transition-colors hover:bg-primary/20 cursor-pointer"
            >
              <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sign in</span>
            </button>
          ) : authUser ? (
            <Link
              to={profileNeedsSetup ? "/onboarding" : "/student"}
              title={profileNeedsSetup ? "Finish profile setup" : realDisplayName}
              aria-label={profileNeedsSetup ? "Finish profile setup" : "Open my profile"}
              className={cn(
                "relative inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full p-0.5 transition-transform hover:scale-105",
                profileNeedsSetup ? "ring-2 ring-primary" : "ring-1 ring-border",
              )}
            >
              <UserAvatar name={realDisplayName} size={34} photoUrl={realAvatarUrl} />
              {profileNeedsSetup ? (
                <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white bg-primary" />
              ) : null}
            </Link>
          ) : null}

          <Button
            size="sm"
            onClick={() => navigate({ to: "/student", search: { ask: "1" } })}
            className="hidden min-h-10 shrink-0 rounded-full px-4 text-xs font-bold whitespace-nowrap sm:inline-flex"
          >
            <Shield className="h-3.5 w-3.5" />
            <span>Ask for support</span>
          </Button>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter({ onOpenUssd }: { onOpenUssd?: () => void }) {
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
            {onOpenUssd && (
              <button
                type="button"
                onClick={onOpenUssd}
                className="mt-1 inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-primary/35 bg-accent px-3.5 text-xs font-semibold text-primary transition-colors hover:bg-primary/20 cursor-pointer"
              >
                <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
                USSD Simulator (*384*8821#)
              </button>
            )}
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
                  Profile Setup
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
