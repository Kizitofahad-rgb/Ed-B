import { motion } from "framer-motion";
import { CheckCircle2 } from "lucide-react";

/**
 * Refined light-green ripple along the connection line when support succeeds.
 */
export function MintConnectionRipple({
  recipientName,
  actionLabel,
}: {
  recipientName: string;
  actionLabel: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      role="status"
      aria-live="polite"
      className="relative overflow-hidden rounded-2xl border border-[#EB6424]/35 bg-[#EB6424]/10 p-4 text-foreground shadow-[0_8px_24px_-12px_rgba(235,100,36,0.3)]"
    >
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="inline-flex items-center gap-1.5 font-semibold text-[#FF805D]">
          <CheckCircle2 className="h-4 w-4" /> {actionLabel}
        </span>
        <span className="text-muted-foreground">Recorded in Impact Passport</span>
      </div>

      {/* Animated ember-orange connection pulse */}
      <div className="mt-3 flex items-center gap-3">
        <span className="shrink-0 rounded-full border border-border bg-secondary px-2.5 py-0.5 text-[11px] font-semibold text-foreground">
          You
        </span>

        <div className="relative h-6 flex-1">
          <svg viewBox="0 0 180 24" className="h-full w-full" preserveAspectRatio="none">
            <line
              x1="0"
              y1="12"
              x2="180"
              y2="12"
              stroke="#EB6424"
              strokeOpacity="0.3"
              strokeWidth="1.5"
            />
            <motion.line
              x1="0"
              y1="12"
              x2="180"
              y2="12"
              stroke="#EB6424"
              strokeWidth="2.5"
              strokeDasharray="32 148"
              initial={{ strokeDashoffset: 180 }}
              animate={{ strokeDashoffset: [180, -32] }}
              transition={{ duration: 1.35, repeat: 2, ease: "easeInOut" }}
            />
          </svg>
          <motion.span
            initial={{ scale: 0.4, opacity: 0.9 }}
            animate={{ scale: 2.1, opacity: 0 }}
            transition={{ duration: 1.2, repeat: 2, ease: "easeOut" }}
            className="absolute right-0 top-1/2 h-4 w-4 -translate-y-1/2 rounded-full border border-[#EB6424]"
          />
        </div>

        <span className="shrink-0 rounded-full border border-[#EB6424]/45 bg-[#EB6424]/20 px-2.5 py-0.5 text-[11px] font-semibold text-[#C84B10]">
          {recipientName.split(" ")[0]}
        </span>
      </div>
    </motion.div>
  );
}
