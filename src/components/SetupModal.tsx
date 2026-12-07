"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { formatShortDate } from "@/lib/dayState";
import type { ISODate } from "@/lib/replan";

export interface SetupValues {
  name?: string;
  hoursPerDay: number;
  bufferPct: number;
  offWeekdays: number[];
  offDates: ISODate[];
  startTime: string;
  breakMinutes: number;
}

export interface SetupAccountProps {
  enabled: boolean;
  email: string | null;
  dirty: boolean;
  confirmSignOut: boolean;
  signingOut: boolean;
  onSignOut: () => void;
  onForceSignOut: () => void;
  onCancelSignOut: () => void;
}

export function SetupModal({
  initial,
  account,
  onSave,
  onClose,
}: {
  initial: SetupValues;
  account: SetupAccountProps;
  onSave: (values: SetupValues) => void;
  onClose: () => void;
}) {
  const firstInputRef = useRef<HTMLInputElement>(null);
  const confirmRef = useRef<HTMLDivElement>(null);
  const [name, setName] = useState(initial.name ?? "");
  const [hoursPerDay, setHoursPerDay] = useState(String(initial.hoursPerDay));
  const [slackPct, setSlackPct] = useState(
    String(Math.round(initial.bufferPct * 100))
  );
  const [startTime, setStartTime] = useState(initial.startTime);
  const [breakMinutes, setBreakMinutes] = useState(String(initial.breakMinutes));
  const [offWeekdays, setOffWeekdays] = useState<number[]>(initial.offWeekdays);
  const [offDates, setOffDates] = useState<ISODate[]>(initial.offDates);
  const [newOffDate, setNewOffDate] = useState("");

  useEffect(() => {
    firstInputRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  useEffect(() => {
    if (account.confirmSignOut) {
      confirmRef.current?.scrollIntoView({ block: "nearest" });
    }
  }, [account.confirmSignOut]);

  function toggleWeekday(dayIndex: number) {
    setOffWeekdays((current) =>
      current.includes(dayIndex)
        ? current.filter((d) => d !== dayIndex)
        : [...current, dayIndex].sort((a, b) => a - b)
    );
  }

  function addOffDate() {
    if (!newOffDate || offDates.includes(newOffDate)) return;
    setOffDates((current) => [...current, newOffDate].sort());
    setNewOffDate("");
  }

  function removeOffDate(date: ISODate) {
    setOffDates((current) => current.filter((d) => d !== date));
  }

  function handleSave() {
    const parsedHours = parseFloat(hoursPerDay);
    const parsedSlack = parseFloat(slackPct);
    const parsedBreak = parseInt(breakMinutes, 10);
    onSave({
      name: name.trim() || undefined,
      hoursPerDay:
        Number.isFinite(parsedHours) && parsedHours >= 0.5
          ? parsedHours
          : initial.hoursPerDay,
      bufferPct:
        Number.isFinite(parsedSlack) && parsedSlack >= 0 && parsedSlack <= 100
          ? parsedSlack / 100
          : initial.bufferPct,
      offWeekdays,
      offDates,
      startTime: startTime || initial.startTime,
      breakMinutes:
        Number.isFinite(parsedBreak) && parsedBreak >= 0
          ? parsedBreak
          : initial.breakMinutes,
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

        <div className="field-stack">
          <label className="field-label">
            Your name
            <input
              ref={firstInputRef}
              type="text"
              className="field-input"
              placeholder="Optional"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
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

        <div className="field-grid">
          <label>
            Study starts at
            <input
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
            />
          </label>
          <label>
            Break between blocks (min)
            <input
              type="number"
              value={breakMinutes}
              min="0"
              max="120"
              step="5"
              onChange={(e) => setBreakMinutes(e.target.value)}
            />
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

        <div className="off-days">
          <div>
            <strong>One-off days</strong>
          </div>
          <div className="date-add-row">
            <input
              type="date"
              aria-label="One-off off date"
              className="field-input"
              value={newOffDate}
              onChange={(e) => setNewOffDate(e.target.value)}
            />
            <button
              type="button"
              className="setup-button"
              onClick={addOffDate}
            >
              Add
            </button>
          </div>
          {offDates.length > 0 && (
            <div className="date-chips">
              {offDates.map((d) => (
                <button
                  type="button"
                  key={d}
                  className="date-chip"
                  onClick={() => removeOffDate(d)}
                  aria-label={`Remove ${d}`}
                >
                  <span>{formatShortDate(d)}</span>
                  <Icon name="close" size={12} />
                </button>
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          className="primary-button full"
          onClick={handleSave}
        >
          Rebuild my plan <Icon name="rotate" size={18} />
        </button>

        {account.enabled && (
          <div className="account-section">
            <strong>Account</strong>
            {account.email ? (
              <>
                <div className="account-row">
                  <span>Signed in as {account.email}</span>
                  <button
                    type="button"
                    className="setup-button"
                    disabled={account.signingOut}
                    onClick={account.onSignOut}
                  >
                    Sign out
                  </button>
                </div>
                <p className="account-status">
                  {account.dirty ? "Not synced. Will retry." : "Synced"}
                </p>
                {account.confirmSignOut && (
                  <div className="account-confirm" ref={confirmRef}>
                    <p>Unsynced changes will be lost. Sign out anyway?</p>
                    <div className="account-confirm-actions">
                      <button
                        type="button"
                        className="setup-button"
                        onClick={account.onCancelSignOut}
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        className="danger-button"
                        onClick={account.onForceSignOut}
                      >
                        Sign out
                      </button>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="account-row">
                <span>Guest mode</span>
                <Link
                  href="/login"
                  className="setup-button"
                  onClick={onClose}
                >
                  Sign in
                </Link>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
