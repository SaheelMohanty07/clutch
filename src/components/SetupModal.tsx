"use client";

import { useState } from "react";
import { Icon } from "@/components/Icon";

export interface SetupValues {
  hoursPerDay: number;
  bufferPct: number;
  offWeekdays: number[];
}

export function SetupModal({
  initial,
  onSave,
  onClose,
}: {
  initial: SetupValues;
  onSave: (values: SetupValues) => void;
  onClose: () => void;
}) {
  const [hoursPerDay, setHoursPerDay] = useState(String(initial.hoursPerDay));
  const [slackPct, setSlackPct] = useState(
    String(Math.round(initial.bufferPct * 100))
  );
  const [offWeekdays, setOffWeekdays] = useState<number[]>(initial.offWeekdays);

  function toggleWeekday(dayIndex: number) {
    setOffWeekdays((current) =>
      current.includes(dayIndex)
        ? current.filter((d) => d !== dayIndex)
        : [...current, dayIndex].sort((a, b) => a - b)
    );
  }

  function handleSave() {
    const parsedHours = parseFloat(hoursPerDay);
    const parsedSlack = parseFloat(slackPct);
    onSave({
      hoursPerDay:
        Number.isFinite(parsedHours) && parsedHours >= 0.5
          ? parsedHours
          : initial.hoursPerDay,
      bufferPct:
        Number.isFinite(parsedSlack) && parsedSlack >= 0 && parsedSlack <= 100
          ? parsedSlack / 100
          : initial.bufferPct,
      offWeekdays,
    });
    onClose();
  }

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <section
        aria-modal="true"
        className="setup-modal"
        role="dialog"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="modal-head">
          <div>
            <p className="eyebrow">QUICK SETUP</p>
            <h2>Shape your week</h2>
          </div>
          <button
            type="button"
            className="icon-button"
            onClick={onClose}
            aria-label="Close setup"
          >
            <Icon name="close" />
          </button>
        </div>
        <div className="field-grid">
          <label>
            Study hours / day
            <input
              type="number"
              value={hoursPerDay}
              min="1"
              max="12"
              step="0.5"
              onChange={(e) => setHoursPerDay(e.target.value)}
            />
          </label>
          <label>
            Slack to hold back
            <div className="input-suffix">
              <input
                type="number"
                value={slackPct}
                min="0"
                max="40"
                onChange={(e) => setSlackPct(e.target.value)}
              />
              <span>%</span>
            </div>
          </label>
        </div>
        <div className="off-days">
          <div>
            <strong>Off days</strong>
            <p>Tap days you can&apos;t study.</p>
          </div>
          <div className="day-row">
            {["M", "T", "W", "T", "F", "S", "S"].map((day, i) => (
              <button
                type="button"
                className={offWeekdays.includes(i) ? "selected" : ""}
                key={`${day}-${i}`}
                onClick={() => toggleWeekday(i)}
              >
                {day}
              </button>
            ))}
          </div>
        </div>
        <button
          type="button"
          className="primary-button full"
          onClick={handleSave}
        >
          Rebuild my plan <Icon name="rotate" size={18} />
        </button>
      </section>
    </div>
  );
}
