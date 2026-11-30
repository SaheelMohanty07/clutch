"use client";

import { useState, type FormEvent } from "react";
import type { Exam, ISODate } from "@/lib/replan";

export function SetupExams({
  exams,
  topicCounts,
  onAddExam,
  onDeleteExam,
}: {
  exams: Exam[];
  topicCounts: Map<string, number>;
  onAddExam: (name: string, date: ISODate) => void;
  onDeleteExam: (examId: string) => void;
}) {
  const [name, setName] = useState("");
  const [date, setDate] = useState("");

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !date) return;
    onAddExam(name, date);
    setName("");
    setDate("");
  };

  return (
    <section className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4">
      <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">
        Exams
      </h2>

      {exams.length === 0 ? (
        <p className="text-xs text-zinc-400">
          No exams yet. Add your first exam below.
        </p>
      ) : (
        <ul className="space-y-2">
          {exams.map((exam) => {
            const count = topicCounts.get(exam.id) ?? 0;
            return (
              <li
                key={exam.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-950/70 px-3 py-2.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-zinc-100">
                    {exam.name}
                  </p>
                  <p className="font-mono text-xs text-zinc-400 tabular-nums">
                    {exam.date} · {count} {count === 1 ? "topic" : "topics"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteExam(exam.id)}
                  className="shrink-0 rounded-lg border border-zinc-800 px-2.5 py-1 text-xs text-zinc-400 transition hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-300"
                >
                  Delete
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <form onSubmit={handleSubmit} className="space-y-2.5 border-t border-zinc-800 pt-3">
        <p className="text-xs font-medium text-zinc-300">Add exam</p>
        <input
          type="text"
          placeholder="Exam name (e.g. Algorithms)"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 outline-none focus:border-indigo-500"
        />
        <div className="flex gap-2">
          <input
            type="date"
            aria-label="Exam date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="min-w-0 flex-1 rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-indigo-500"
          />
          <button
            type="submit"
            disabled={!name.trim() || !date}
            className="shrink-0 rounded-xl bg-indigo-500 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Add exam
          </button>
        </div>
      </form>
    </section>
  );
}
