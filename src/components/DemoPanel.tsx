"use client";

export function DemoPanel({
  today,
  dayOffset,
  onSimulateMissing3Days,
  onResetDemo,
}: {
  today: string;
  dayOffset: number;
  onSimulateMissing3Days: () => void;
  onResetDemo: () => void;
}) {
  return (
    <section className="rounded-2xl border border-zinc-800/90 bg-zinc-900/50 p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
          Demo
        </h2>
        <span className="font-mono text-xs text-zinc-400 tabular-nums">
          {today}
          {dayOffset > 0 ? ` (+${dayOffset}d)` : ""}
        </span>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={onSimulateMissing3Days}
          className="rounded-xl border border-zinc-700 bg-zinc-800 px-3 py-2.5 text-xs font-medium text-zinc-100 transition hover:border-zinc-600 hover:bg-zinc-700 active:scale-[0.98]"
        >
          Simulate missing 3 days
        </button>
        <button
          type="button"
          onClick={onResetDemo}
          className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-xs font-medium text-zinc-300 transition hover:border-zinc-700 hover:text-zinc-100 active:scale-[0.98]"
        >
          Reset demo
        </button>
      </div>
    </section>
  );
}
