import type { Status } from "@/lib/replan";

const STATUS_META: Record<
  Status,
  { label: string; badgeClass: string; dotClass: string }
> = {
  "on-track": {
    label: "On track",
    badgeClass:
      "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
    dotClass: "bg-emerald-400",
  },
  tight: {
    label: "Tight",
    badgeClass: "bg-amber-500/15 text-amber-300 border-amber-500/30",
    dotClass: "bg-amber-400",
  },
  "at-risk": {
    label: "At risk",
    badgeClass: "bg-rose-500/15 text-rose-300 border-rose-500/30",
    dotClass: "bg-rose-400",
  },
};

export function StatusBadge({
  status,
  size = "sm",
}: {
  status: Status;
  size?: "sm" | "md";
}) {
  const meta = STATUS_META[status];
  const sizeClass =
    size === "md"
      ? "px-3 py-1 text-xs font-semibold gap-2"
      : "px-2.5 py-0.5 text-[11px] font-medium gap-1.5";

  return (
    <span
      className={`inline-flex items-center rounded-full border ${meta.badgeClass} ${sizeClass}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
      {meta.label}
    </span>
  );
}
