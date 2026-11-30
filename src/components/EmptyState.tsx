"use client";

import Link from "next/link";

export function EmptyState({ onLoadSample }: { onLoadSample: () => void }) {
  return (
    <section className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-6">
      <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-300">
        Adaptive Study Planner
      </div>
      <h2 className="text-lg font-semibold tracking-tight text-zinc-100">
        Ready to plan your exams?
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-zinc-400">
        Load a sample Computer Architecture &amp; OS schedule to see how Clutch
        adapts when you fall behind, or add your own exams and topics.
      </p>

      <div className="mt-6 flex flex-col gap-3">
        <button
          type="button"
          onClick={onLoadSample}
          className="w-full rounded-xl bg-indigo-500 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-400 active:scale-[0.99]"
        >
          Load sample subject
        </button>
        <Link
          href="/setup"
          className="w-full rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-3 text-center text-sm font-medium text-zinc-200 transition hover:border-zinc-600 hover:bg-zinc-800"
        >
          Set up my own
        </Link>
      </div>
    </section>
  );
}
