import { cn } from "@/lib/utils";

/**
 * Hand-drawn organic brush underline inspired by warm editorial publishing.
 * Renders cleanly at any width with crisp tapered ink ends.
 */
export function AnthropicBrushUnderline({
  className,
  color = "#EB6424",
}: {
  className?: string;
  color?: string;
}) {
  return (
    <svg
      viewBox="0 0 260 18"
      fill="none"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={cn("pointer-events-none block w-full", className)}
    >
      <path
        d="M3 12.2C44 6.1 96 4.4 148 5.9C190 7.1 226 9.8 256 6.8"
        stroke={color}
        strokeWidth="5.4"
        strokeLinecap="round"
        strokeOpacity="0.82"
      />
      <path
        d="M14 14.8C68 10.2 132 8.7 196 10.6C218 11.2 239 12.1 252 10.1"
        stroke={color}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeOpacity="0.42"
      />
    </svg>
  );
}

/**
 * Soft organic painted brush sweep used as a background accent behind
 * editorial headers and private tuition poster cards.
 */
export function AnthropicBrushSweep({
  className,
  tone = "orange",
}: {
  className?: string;
  tone?: "orange" | "sand";
}) {
  const strokeMain = tone === "orange" ? "#EB6424" : "#D6C5B5";
  const strokeSoft = tone === "orange" ? "#FF9457" : "#EDE2D7";

  return (
    <svg
      viewBox="0 0 420 180"
      fill="none"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className={cn("pointer-events-none select-none", className)}
    >
      <path
        d="M-12 134C54 78 134 42 224 54C298 64 360 104 434 62"
        stroke={strokeMain}
        strokeWidth="34"
        strokeLinecap="round"
        strokeOpacity={tone === "orange" ? "0.14" : "0.42"}
      />
      <path
        d="M18 158C92 108 184 74 282 88C336 96 382 122 436 98"
        stroke={strokeSoft}
        strokeWidth="18"
        strokeLinecap="round"
        strokeOpacity={tone === "orange" ? "0.22" : "0.5"}
      />
      <path
        d="M42 42C118 18 198 22 276 44"
        stroke={strokeMain}
        strokeWidth="5"
        strokeLinecap="round"
        strokeOpacity={tone === "orange" ? "0.28" : "0.35"}
      />
    </svg>
  );
}

/**
 * Subtle hand-brushed circular ink ring accent wrapping the Ed-Bridge monogram
 * on private tuition cards so the white emblem reads with unmistakable clarity.
 */
export function AnthropicBrushHalo({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 132 132"
      fill="none"
      aria-hidden="true"
      className={cn("pointer-events-none select-none", className)}
    >
      <path
        d="M28 24C52 8 92 10 112 36C128 58 124 94 98 112C72 130 34 126 18 98C6 78 10 42 32 24"
        stroke="#EB6424"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeOpacity="0.48"
      />
      <path
        d="M18 38C28 14 68 6 96 20"
        stroke="#FF8A4C"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeOpacity="0.55"
      />
      <path
        d="M114 90C104 116 68 126 42 114"
        stroke="#C84B10"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeOpacity="0.38"
      />
    </svg>
  );
}

/**
 * Delicate hand-drawn organic curved divider edge for blending editorial
 * copy seamlessly into sunlit campus photography.
 */
export function AnthropicBrushDivider({
  className,
  fill = "#FFFBF7",
}: {
  className?: string;
  fill?: string;
}) {
  return (
    <svg
      viewBox="0 0 90 420"
      fill="none"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={cn("pointer-events-none select-none", className)}
    >
      <path d="M0 0H56C38 78 72 152 44 236C24 296 58 362 34 420H0V0Z" fill={fill} />
      <path
        d="M52 0C36 80 70 154 42 238C22 298 56 364 32 420"
        stroke="#EB6424"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeOpacity="0.35"
      />
    </svg>
  );
}
