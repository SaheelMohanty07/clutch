"use client";

import { useState } from "react";
import type { Block, DayPlan, Exam, Topic } from "@/lib/replan";
import type { CheckInOutcome } from "@/components/PlannerProvider";

function formatHours(h: number): string {
  const rounded = Math.round(h * 100) / 100;
  return `${rounded}h`;
}

export function TodayBlockList({
  day,
  topicsById,
  examsById,
  onCheckIn,
}: {
  day: DayPlan | undefined;
  topicsById: Map<string, Topic>;
  examsById: Map<string, Exam>;
  onCheckIn: (topicId: string, hours: number, outcome: CheckInOutcome) => void;
}) {
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleAction = (block: Block, outcome: CheckInOutcome) => {
    const topicName = topicsById.get(block.topicId)?.name ?? "Topic";
    onCheckIn(block.topicId, block.hours, outcome);
    if (outcome === "done") {
      setFeedback(`Logged +${formatHours(block.hours)} on ${topicName}`);
    } else if (outcome === "partial") {
      setFeedback(`Logged +${formatHours(block.hours / 2)} on ${topicName}`);
    } else {
      setFeedback(`Marked missed for ${topicName} — no hours added`);
    }
  };

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">
          Today
        </h2>
        {day && (
          <span className="text-xs text-zinc-400 tabular-nums">
            {day.offDay
              ? "Off day"
              : `${formatHours(day.plannedHours)} / ${formatHours(day.availableHours)}`}
          </span>
        )}
      </div>

      {feedback && (
        <p className="rounded-xl border border-indigo-500/25 bg-indigo-500/10 px-3 py-2 text-xs text-indigo-200">
          {feedback}
        </p>
      )}

      {!day || day.offDay ? (
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 text-sm text-zinc-400">
          {day?.offDay
            ? "Today is marked as an off day. Rest up or edit off days in Setup."
            : "No study blocks scheduled for today."}
        </div>
      ) : day.blocks.length === 0 ? (
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 text-sm text-zinc-400">
          All scheduled work is complete for today.
        </div>
      ) : (
        <ul className="space-y-2.5">
          {day.blocks.map((block) => {
            const topic = topicsById.get(block.topicId);
            const exam = examsById.get(block.examId);
            return (
              <li
                key={`${block.examId}-${block.topicId}`}
                className="rounded-2xl border border-zinc-800 bg-zinc-900/80 p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-zinc-100">
                        {topic?.name ?? block.topicId}
                      </p>
                      {block.kind === "quick-revision" && (
                        <span className="rounded-full border border-amber-500/30 bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-300">
                          quick revision
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-zinc-400">
                      {exam?.name ?? block.examId}
                      {topic
                        ? ` · ${formatHours(topic.doneHours)}/${formatHours(topic.estimatedHours)} done`
                        : ""}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-lg bg-zinc-800 px-2.5 py-1 font-mono text-xs font-semibold text-zinc-100 tabular-nums">
                    {formatHours(block.hours)}
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => handleAction(block, "done")}
                    className="rounded-xl border border-indigo-500/40 bg-indigo-500/15 px-3 py-2 text-xs font-semibold text-indigo-200 transition hover:bg-indigo-500/25 active:scale-[0.98]"
                  >
                    Done
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAction(block, "partial")}
                    className="rounded-xl border border-zinc-700 bg-zinc-800/80 px-3 py-2 text-xs font-medium text-zinc-200 transition hover:bg-zinc-800 active:scale-[0.98]"
                  >
                    Partial
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAction(block, "missed")}
                    className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-400 transition hover:border-zinc-700 hover:text-zinc-200 active:scale-[0.98]"
                  >
                    Missed
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
