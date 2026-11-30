import type { Exam, ExamReport, Topic } from "@/lib/replan";
import { StatusBadge } from "@/components/StatusBadge";

function formatHours(h: number): string {
  const rounded = Math.round(h * 100) / 100;
  return `${rounded}h`;
}

export function ExamCard({
  exam,
  report,
  topicsById,
}: {
  exam: Exam;
  report: ExamReport;
  topicsById: Map<string, Topic>;
}) {
  const shrunkNames = report.shrunkTopicIds.map(
    (id) => topicsById.get(id)?.name ?? id
  );
  const droppedNames = report.droppedTopicIds.map(
    (id) => topicsById.get(id)?.name ?? id
  );

  return (
    <article className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-base font-semibold text-zinc-100">
            {exam.name}
          </h3>
          <p className="mt-0.5 text-xs text-zinc-400 tabular-nums">
            {report.daysLeft} {report.daysLeft === 1 ? "day" : "days"} left ·{" "}
            {exam.date}
          </p>
        </div>
        <StatusBadge status={report.status} />
      </div>

      <div className="mt-3 flex items-baseline justify-between border-t border-zinc-800/80 pt-3 text-xs">
        <span className="text-zinc-400">Hours planned vs needed</span>
        <span className="font-mono font-medium text-zinc-100 tabular-nums">
          {formatHours(report.plannedHours)} / {formatHours(report.demandHours)}
        </span>
      </div>

      {report.marksAtRiskPct > 0 && (
        <p className="mt-2 rounded-lg border border-rose-500/25 bg-rose-500/10 px-2.5 py-1.5 text-xs font-medium text-rose-300 tabular-nums">
          marks at risk ~{report.marksAtRiskPct}%
        </p>
      )}

      {shrunkNames.length > 0 && (
        <div className="mt-2.5 text-xs text-zinc-300">
          <span className="font-medium text-amber-300">Shrunk:</span>{" "}
          <span className="text-zinc-300">{shrunkNames.join(", ")}</span>
        </div>
      )}

      {droppedNames.length > 0 && (
        <div className="mt-1.5 text-xs text-zinc-300">
          <span className="font-medium text-rose-300">Dropped:</span>{" "}
          <span className="text-zinc-300">{droppedNames.join(", ")}</span>
        </div>
      )}
    </article>
  );
}
