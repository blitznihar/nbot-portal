import * as React from "react";
import { cn } from "../../lib/utils";

type BadgeTone = "neutral" | "teal" | "amber" | "rose" | "violet";

const tones: Record<BadgeTone, string> = {
  neutral: "border-portal-line bg-portal-field text-portal-ink",
  teal: "border-teal-200 bg-teal-50 text-teal-800",
  amber: "border-amber-200 bg-amber-50 text-amber-800",
  rose: "border-rose-200 bg-rose-50 text-rose-800",
  violet: "border-violet-200 bg-violet-50 text-violet-800"
};

export function Badge({ className, tone = "neutral", ...props }: React.HTMLAttributes<HTMLSpanElement> & { tone?: BadgeTone }) {
  return (
    <span
      className={cn("inline-flex h-6 items-center rounded-md border px-2 text-xs font-medium", tones[tone], className)}
      {...props}
    />
  );
}
