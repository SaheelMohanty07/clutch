"use client";

import { useState, type ReactNode } from "react";
import { BottomNav } from "@/components/BottomNav";
import { usePlanner } from "@/components/PlannerProvider";
import { SetupModal } from "@/components/SetupModal";
import { Sidebar } from "@/components/Sidebar";
import { Topbar } from "@/components/Topbar";

export function AppShell({ children }: { children: ReactNode }) {
  const { hydrated, state, updateSettings } = usePlanner();
  const [showSetup, setShowSetup] = useState(false);

  const capacityLabel = hydrated
    ? `${state.settings.hoursPerDay}h daily capacity`
    : "4h daily capacity";

  return (
    <div className="app-shell">
      <Sidebar
        capacityLabel={capacityLabel}
        onOpenSetup={() => setShowSetup(true)}
      />

      <main>
        <Topbar
          updatedLabel="PLAN UPDATED JUST NOW"
          onOpenSetup={() => setShowSetup(true)}
        />
        <div className="content">{hydrated ? children : null}</div>
      </main>

      <BottomNav />

      {showSetup && hydrated && (
        <SetupModal
          initial={{
            hoursPerDay: state.settings.hoursPerDay,
            bufferPct: state.settings.bufferPct ?? 0.15,
            offWeekdays: [],
          }}
          onSave={(vals) => {
            updateSettings({
              hoursPerDay: vals.hoursPerDay,
              bufferPct: vals.bufferPct,
            });
          }}
          onClose={() => setShowSetup(false)}
        />
      )}
    </div>
  );
}
