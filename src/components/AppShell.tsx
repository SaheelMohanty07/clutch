"use client";

import { useEffect, useState, type ReactNode } from "react";
import { BottomNav } from "@/components/BottomNav";
import { ConflictModal } from "@/components/ConflictModal";
import { usePlanner } from "@/components/PlannerProvider";
import { SetupModal } from "@/components/SetupModal";
import { Sidebar } from "@/components/Sidebar";
import { Topbar } from "@/components/Topbar";
import { formatHours, formatSnapshotUpdated } from "@/lib/dayState";

export function AppShell({ children }: { children: ReactNode }) {
  const {
    hydrated,
    state,
    snapshot,
    accountEnabled,
    user,
    dirty,
    signingOut,
    hasConflict,
    conflictBusy,
    resolveConflict,
    signOut,
    forceSignOut,
    saveSetup,
  } = usePlanner();
  const [showSetup, setShowSetup] = useState(false);
  const [confirmSignOut, setConfirmSignOut] = useState(false);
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

  async function handleSignOut() {
    const ok = await signOut();
    if (ok) {
      setConfirmSignOut(false);
      setShowSetup(false);
    } else {
      setConfirmSignOut(true);
      setShowSetup(true);
    }
  }

  async function handleForceSignOut() {
    await forceSignOut();
    setConfirmSignOut(false);
    setShowSetup(false);
  }

  return (
    <div className="app-shell">
      <Sidebar
        name={state.profile.name}
        capacityLabel={`${formatHours(state.settings.hoursPerDay)} daily capacity`}
        accountEnabled={accountEnabled}
        userEmail={user?.email ?? null}
        onOpenSetup={() => {
          setConfirmSignOut(false);
          setShowSetup(true);
        }}
        onSignOut={handleSignOut}
      />

      <main>
        <Topbar
          updatedLabel={updatedLabel}
          onOpenSetup={() => {
            setConfirmSignOut(false);
            setShowSetup(true);
          }}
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
          account={{
            enabled: accountEnabled,
            email: user?.email ?? null,
            dirty,
            confirmSignOut,
            signingOut,
            onSignOut: handleSignOut,
            onForceSignOut: handleForceSignOut,
            onCancelSignOut: () => setConfirmSignOut(false),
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
          onClose={() => {
            setConfirmSignOut(false);
            setShowSetup(false);
          }}
        />
      )}

      {hasConflict && (
        <ConflictModal
          busy={conflictBusy}
          onUseCloud={() => {
            void resolveConflict("cloud");
          }}
          onUseLocal={() => {
            void resolveConflict("local");
          }}
        />
      )}
    </div>
  );
}
