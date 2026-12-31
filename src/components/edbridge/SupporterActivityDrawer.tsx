import { useEffect, useState } from "react";
import { MessageCircle, Receipt, Send, ShieldCheck, Smartphone, X } from "lucide-react";
import { summarizeLedger, ugx } from "@/lib/edbridge/data";
import { useEdBridge } from "@/lib/edbridge/store";
import type { SupportRequest } from "@/lib/edbridge/types";
import { VerifiedSupporterTick } from "./VerifiedSupporterTick";

export function SupporterActivityDrawer({
  request,
  open,
  onClose,
  onSupportClick,
}: {
  request: SupportRequest | null;
  open: boolean;
  onClose: () => void;
  onSupportClick: (req: SupportRequest) => void;
}) {
  const { verifiedSupporterTick, addEncouragementComment, loadRequestActivity } = useEdBridge();
  const [tab, setTab] = useState<"comments" | "ledger">("comments");
  const [draft, setDraft] = useState("");
  const [postAsPrivate, setPostAsPrivate] = useState(false);

  useEffect(() => {
    if (open && request?.id) {
      void loadRequestActivity(request.id);
    }
  }, [open, request?.id, loadRequestActivity]);

  if (!open || !request) return null;

  const summary = summarizeLedger(request);
  const pct =
    summary.goalUGX > 0
      ? Math.min(100, Math.round((summary.raisedUGX * 100) / summary.goalUGX))
      : 0;

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    addEncouragementComment(request.id, draft, postAsPrivate ? "private" : "recognized");
    setDraft("");
  };

  const orderedGifts = [...summary.gifts].reverse();

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/68 backdrop-blur-[3px]"
      role="dialog"
      aria-modal="true"
      aria-label="Supporter Activity Drawer"
      onClick={onClose}
    >
      <aside
        className="flex h-full w-full max-w-md flex-col bg-card shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-primary">
              Supporter Activity
            </p>
            <h2 className="mt-0.5 truncate font-display text-base font-bold text-foreground">
              {request.aliasLabel}
            </h2>
            <p className="mt-0.5 truncate text-xs text-muted-foreground">{request.title}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close supporter activity"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border text-foreground hover:bg-secondary cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Live Progress Strip */}
        <div className="border-b border-border bg-secondary/70 px-5 py-3.5">
          <div className="flex items-baseline justify-between gap-2 text-xs tabular-nums">
            <span className="font-bold text-foreground">
              {ugx(summary.raisedUGX)} raised (demo)
            </span>
            <span className="font-semibold text-primary">{pct}%</span>
          </div>
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-secondary">
            <div
              className="h-full rounded-full bg-brand transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
          <p className="mt-1.5 text-[11px] text-muted-foreground">
            Goal {ugx(summary.goalUGX)} · {request.supporters} supporters · Planned payout: subject
            to agreement with the institution
          </p>
        </div>

        {/* Switcher Tabs */}
        <div className="grid grid-cols-2 border-b border-border px-5 pt-2">
          <button
            type="button"
            onClick={() => setTab("comments")}
            className={`flex min-h-[44px] items-center justify-center gap-1.5 border-b-2 text-xs font-semibold transition-colors cursor-pointer ${
              tab === "comments"
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            <MessageCircle className="h-4 w-4" />
            Notes ({request.updates.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("ledger")}
            className={`flex min-h-[44px] items-center justify-center gap-1.5 border-b-2 text-xs font-semibold transition-colors cursor-pointer ${
              tab === "ledger"
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            <Receipt className="h-4 w-4" />
            Live Ledger ({orderedGifts.length})
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {tab === "comments" ? (
            <div className="space-y-3">
              {request.updates.length === 0 ? (
                <p className="rounded-xl border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
                  No notes yet. Send the first word of encouragement below.
                </p>
              ) : (
                request.updates.map((u) => (
                  <article
                    key={u.id}
                    className={`rounded-2xl border p-3.5 ${
                      u.isGratitude
                        ? "border-primary/30 bg-accent"
                        : "border-border bg-secondary/45"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-foreground">
                        {u.authorLabel}
                        {u.authorVerifiedTick && <VerifiedSupporterTick size="xs" />}
                      </span>
                      <span className="text-[11px] text-muted-foreground">{u.date}</span>
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed text-foreground/90">{u.message}</p>
                  </article>
                ))
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/12 px-3 py-2 text-[11px] text-[#B45309]">
                Demo payment ledger: no real money moved. Phone numbers are masked for privacy.
              </div>
              {orderedGifts.length === 0 ? (
                <p className="rounded-xl border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
                  No demo gifts recorded yet.
                </p>
              ) : (
                orderedGifts.map((gift) => (
                  <div
                    key={gift.id}
                    className="rounded-2xl border border-border bg-secondary/60 p-3.5 text-xs tabular-nums"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="inline-flex items-center gap-1 font-bold text-foreground">
                          {gift.donorName ?? "Verified Supporter"}
                          {gift.donorVerifiedTick && <VerifiedSupporterTick size="xs" />}
                        </p>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                          {gift.channel} · {gift.time}
                        </p>
                      </div>
                      <span className="shrink-0 font-bold text-primary">{ugx(gift.amount)}</span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 border-t border-border/80 pt-2 text-[11px] text-muted-foreground">
                      <span>Ref: {gift.reference}</span>
                      {gift.prn && <span>PRN #{gift.prn}</span>}
                      {gift.maskedPhone && <span>{gift.maskedPhone}</span>}
                      {gift.otpReceipt && (
                        <span className="font-mono font-semibold text-foreground">
                          OTP {gift.otpReceipt}
                        </span>
                      )}
                      {gift.platformTipUGX && gift.platformTipUGX > 0 && (
                        <span>+{ugx(gift.platformTipUGX)} tip</span>
                      )}
                    </div>
                    {gift.encouragementNote && (
                      <p className="mt-2 text-xs italic text-foreground/85">
                        "{gift.encouragementNote}"
                      </p>
                    )}
                  </div>
                ))
              )}

              <div className="rounded-2xl border border-border bg-card p-3 text-[11px] text-muted-foreground">
                <p className="flex items-center gap-1.5 font-semibold text-foreground">
                  <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                  Surplus & payout disclosure
                </p>
                <p className="mt-1 leading-relaxed">
                  Up to {ugx(summary.goalUGX)} planned for the institution (subject to agreement).
                  Any extra above the goal stays with Ed-Bridge to cover running costs.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer Composer / Quick Support CTA */}
        <div className="border-t border-border bg-card px-5 py-3.5">
          {tab === "comments" ? (
            <form onSubmit={handleCommentSubmit} className="space-y-2">
              <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                <label className="inline-flex cursor-pointer items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={postAsPrivate}
                    onChange={(e) => setPostAsPrivate(e.target.checked)}
                    className="h-3.5 w-3.5 accent-[#EB6424]"
                  />
                  Post privately
                </label>
                {verifiedSupporterTick ? (
                  <span className="inline-flex items-center gap-1 font-semibold text-[#0284C7]">
                    <VerifiedSupporterTick size="xs" />
                    Blue tick attached
                  </span>
                ) : (
                  <span>Give UGX 1,000+ (demo) for a Blue Tick</span>
                )}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  maxLength={180}
                  placeholder="Leave an encouraging note..."
                  className="min-h-[44px] flex-1 rounded-xl border border-input bg-secondary px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25"
                />
                <button
                  type="submit"
                  aria-label="Send comment"
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 cursor-pointer"
                >
                  <Send className="h-4 w-4" />
                </button>
              </div>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => {
                onClose();
                onSupportClick(request);
              }}
              className="btn-glow-green flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl text-sm font-bold cursor-pointer"
            >
              <Smartphone className="h-4 w-4" />
              Contribute via Mobile Money (Demo)
            </button>
          )}
        </div>
      </aside>
    </div>
  );
}
