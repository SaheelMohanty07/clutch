"use client";

import { useEffect, useState, type ReactNode } from "react";
import { BottomNav } from "@/components/BottomNav";
import { usePlanner } from "@/components/PlannerProvider";
import { SetupModal } from "@/components/SetupModal";
import { Sidebar } from "@/components/Sidebar";
import { Topbar } from "@/components/Topbar";
import { formatHours, formatSnapshotUpdated } from "@/lib/dayState";

export function AppShell({ children }: { children: ReactNode }) {
  const { hydrated, state, snapshot, saveSetup } = usePlanner();
  const [showSetup, setShowSetup] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 60_000);
    return () => window.clearInterval(id);
  }, []);

  if (!hydrated) return null;

  const updatedLabel = snapshot
    ? formatSnapshotUpdated(snapshot.loggedAt, snapshot.date, nowMs)
    : "PLAN UPDATED JUST NOW";

  return (
    <div className="app-shell">
      <Sidebar
        name={state.profile.name}
        capacityLabel={`${formatHours(state.settings.hoursPerDay)} daily capacity`}
        onOpenSetup={() => setShowSetup(true)}
      />

      <main>
        <Topbar
          updatedLabel={updatedLabel}
          onOpenSetup={() => setShowSetup(true)}
        />
        <div className="content">{children}</div>
      </main>

      <BottomNav />

      {showSetup && (
        <SetupModal
          initial={{
            name: state.profile.name,
            hoursPerDay: state.settings.hoursPerDay,
            bufferPct: state.settings.bufferPct,
            offWeekdays: state.settings.offWeekdays,
            offDates: state.settings.offDates,
            startTime: state.settings.startTime,
            breakMinutes: state.settings.breakMinutes,
          }}
          onSave={(vals) => {
            saveSetup(
              { name: vals.name },
              {
                hoursPerDay: vals.hoursPerDay,
                bufferPct: vals.bufferPct,
                offWeekdays: vals.offWeekdays,
                offDates: vals.offDates,
                startTime: vals.startTime,
                breakMinutes: vals.breakMinutes,
              }
            );
          }}
          onClose={() => setShowSetup(false)}
        />
      )}
    </div>
  );
}
