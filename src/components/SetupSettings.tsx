"use client";

import { useState, type FormEvent } from "react";
import type { ISODate, Settings } from "@/lib/replan";

export function SetupSettings({
  settings,
  onUpdate,
}: {
  settings: Settings;
  onUpdate: (patch: Partial<Settings>) => void;
}) {
  const [newOffDay, setNewOffDay] = useState<ISODate>("");
  const offDays = settings.offDays ?? [];

  const handleHoursChange = (raw: string) => {
    const val = parseFloat(raw);
    if (Number.isFinite(val) && val >= 0 && val <= 24) {
      onUpdate({ hoursPerDay: val });
    }
  };

  const handleAddOffDay = (e: FormEvent) => {
    e.preventDefault();
    if (!newOffDay || offDays.includes(newOffDay)) return;
    const next = [...offDays, newOffDay].sort();
    onUpdate({ offDays: next });
    setNewOffDay("");
  };

  const handleRemoveOffDay = (date: ISODate) => {
    onUpdate({ offDays: offDays.filter((d) => d !== date) });
  };

  return (
    <section className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4">
      <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">
        Study Settings
      </h2>

      <div>
        <label
          htmlFor="hours-per-day"
          className="block text-xs font-medium text-zinc-300"
        >
          Hours per day
        </label>
        <input
          id="hours-per-day"
          type="number"
          min={0.5}
          max={24}
          step={0.5}
          value={settings.hoursPerDay}
          onChange={(e) => handleHoursChange(e.target.value)}
          className="mt-1.5 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 tabular-nums outline-none focus:border-indigo-500"
        />
      </div>

      <div>
        <label
          htmlFor="new-off-day"
          className="block text-xs font-medium text-zinc-300"
        >
          Off days
        </label>
        <form onSubmit={handleAddOffDay} className="mt-1.5 flex gap-2">
          <input
            id="new-off-day"
            type="date"
            value={newOffDay}
            onChange={(e) => setNewOffDay(e.target.value)}
            className="min-w-0 flex-1 rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-indigo-500"
          />
          <button
            type="submit"
            disabled={!newOffDay}
            className="shrink-0 rounded-xl bg-indigo-500 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Add
          </button>
        </form>

        {offDays.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-2">
            {offDays.map((day) => (
              <span
                key={day}
                className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 bg-zinc-800 px-2.5 py-1 font-mono text-xs text-zinc-200 tabular-nums"
              >
                {day}
                <button
                  type="button"
                  onClick={() => handleRemoveOffDay(day)}
                  aria-label={`Remove off day ${day}`}
                  className="text-zinc-400 hover:text-zinc-100"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
