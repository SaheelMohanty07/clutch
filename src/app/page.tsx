"use client";

import Link from "next/link";
import { useMemo } from "react";
import { DemoPanel } from "@/components/DemoPanel";
import { EmptyState } from "@/components/EmptyState";
import { ExamCard } from "@/components/ExamCard";
import { usePlanner } from "@/components/PlannerProvider";
import { StatusBadge } from "@/components/StatusBadge";
import { TodayBlockList } from "@/components/TodayBlockList";

export default function HomePage() {
  const {
    hydrated,
    state,
    today,
    plan,
    hasData,
    loadSample,
    checkInBlock,
    simulateMissingDays,
    resetDemo,
  } = usePlanner();

  const examsById = useMemo(
    () => new Map(state.exams.map((e) => [e.id, e])),
    [state.exams]
  );
  const topicsById = useMemo(
    () => new Map(state.topics.map((t) => [t.id, t])),
    [state.topics]
  );

  if (!hydrated) {
    return (
      <div className="space-y-4">
        <header className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-zinc-100">
              Clutch
            </h1>
            <p className="text-xs text-zinc-500">Loading your study plan…</p>
          </div>
        </header>
        <div className="h-28 animate-pulse rounded-2xl border border-zinc-800 bg-zinc-900/50" />
        <div className="h-36 animate-pulse rounded-2xl border border-zinc-800 bg-zinc-900/50" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-zinc-100">
            Clutch
          </h1>
          <p className="font-mono text-xs text-zinc-400 tabular-nums">
            {today}
            {state.dayOffset > 0 ? ` · simulated +${state.dayOffset}d` : ""}
          </p>
        </div>
        {hasData && <StatusBadge status={plan.overall} size="md" />}
      </header>

      {!hasData ? (
        <EmptyState onLoadSample={loadSample} />
      ) : (
        <>
          {plan.exams.length === 0 ? (
            <section className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5">
              <p className="text-sm font-medium text-zinc-200">
                No upcoming exams after {today}.
              </p>
              <p className="mt-1 text-xs text-zinc-400">
                Add a future exam in{" "}
                <Link href="/setup" className="text-indigo-400 underline">
                  Setup
                </Link>{" "}
                or reset the demo date below.
              </p>
            </section>
          ) : (
            <>
              <section className="space-y-3">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">
                  Exams
                </h2>
                <div className="space-y-3">
                  {plan.exams.map((report) => {
                    const exam = examsById.get(report.examId);
                    if (!exam) return null;
                    return (
                      <ExamCard
                        key={report.examId}
                        exam={exam}
                        report={report}
                        topicsById={topicsById}
                      />
                    );
                  })}
                </div>
              </section>

              <TodayBlockList
                day={plan.days[0]}
                topicsById={topicsById}
                examsById={examsById}
                onCheckIn={checkInBlock}
              />
            </>
          )}

          <DemoPanel
            today={today}
            dayOffset={state.dayOffset}
            onSimulateMissing3Days={() => simulateMissingDays(3)}
            onResetDemo={resetDemo}
          />
        </>
      )}
    </div>
  );
}
