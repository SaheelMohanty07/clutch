"use client";

import { useMemo } from "react";
import { usePlanner } from "@/components/PlannerProvider";
import { SetupExams } from "@/components/SetupExams";
import { SetupSettings } from "@/components/SetupSettings";
import { SetupTopics } from "@/components/SetupTopics";

export default function SetupPage() {
  const {
    hydrated,
    state,
    hasData,
    addExam,
    deleteExam,
    updateSettings,
    addTopic,
    updateTopic,
    deleteTopic,
    loadSample,
    resetAll,
  } = usePlanner();

  const topicCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const t of state.topics) {
      counts.set(t.examId, (counts.get(t.examId) ?? 0) + 1);
    }
    return counts;
  }, [state.topics]);

  if (!hydrated) {
    return (
      <div className="space-y-4">
        <header>
          <h1 className="text-xl font-bold tracking-tight text-zinc-100">
            Setup
          </h1>
          <p className="text-xs text-zinc-500">Loading settings…</p>
        </header>
        <div className="h-32 animate-pulse rounded-2xl border border-zinc-800 bg-zinc-900/50" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <header className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-zinc-100">
            Setup
          </h1>
          <p className="text-xs text-zinc-400">
            Exams, daily study budget, and topics
          </p>
        </div>
      </header>

      <SetupSettings settings={state.settings} onUpdate={updateSettings} />

      <SetupExams
        exams={state.exams}
        topicCounts={topicCounts}
        onAddExam={addExam}
        onDeleteExam={deleteExam}
      />

      <SetupTopics
        exams={state.exams}
        topics={state.topics}
        onAddTopic={addTopic}
        onUpdateTopic={updateTopic}
        onDeleteTopic={deleteTopic}
      />

      <section className="flex gap-2 pt-1">
        <button
          type="button"
          onClick={loadSample}
          className="flex-1 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2.5 text-xs font-medium text-zinc-300 transition hover:border-zinc-700 hover:text-zinc-100"
        >
          Load sample subject
        </button>
        {hasData && (
          <button
            type="button"
            onClick={resetAll}
            className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-xs font-medium text-rose-300 transition hover:border-rose-500/40 hover:bg-rose-500/10"
          >
            Clear all
          </button>
        )}
      </section>
    </div>
  );
}
