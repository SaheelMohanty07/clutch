
"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  foldAndRebuild,
  rolloverIfNeeded,
  type AppSettings,
  type CheckInStatus,
  type DaySnapshot,
  type Profile,
} from "@/lib/dayState";
import type { Exam, ISODate, Plan, Topic } from "@/lib/replan";
import {
  EMPTY_STATE,
  getClientSnapshot,
  getSampleState,
  getServerSnapshot,
  getTodayISO,
  localPlannerStorage,
  subscribeStorage,
  type PlannerState,
} from "@/lib/storage";
import {
  getSupabaseBrowserClient,
  isSupabaseConfigured,
} from "@/lib/supabase";

export interface AuthUser {
  id: string;
  email: string;
}

interface PlannerContextValue {
  hydrated: boolean;
  state: PlannerState;
  today: ISODate;
  plan: Plan;
  snapshot: DaySnapshot | null;
  hasData: boolean;
  openAddExam: boolean;
  setOpenAddExam: (open: boolean) => void;
  accountEnabled: boolean;
  user: AuthUser | null;
  dirty: boolean;
  signingOut: boolean;
  signOut: () => Promise<boolean>;
  forceSignOut: () => Promise<void>;
  loadSample: () => void;
  resetAll: () => void;
  toggleCheckIn: (
    topicId: string,
    blockHours: number,
    status: CheckInStatus
  ) => void;
  simulateMissingDays: (days?: number) => void;
  resetDemo: () => void;
  dismissBanner: () => void;
  saveSetup: (profile: Profile, settings: AppSettings) => void;
  addExam: (name: string, date: ISODate) => void;
  updateExam: (id: string, patch: { name: string; date: ISODate }) => void;
  deleteExam: (examId: string) => void;
  addTopic: (input: Omit<Topic, "id" | "doneHours">) => void;
  updateTopic: (id: string, patch: Partial<Omit<Topic, "id">>) => void;
  deleteTopic: (id: string) => void;
}

const PlannerContext = createContext<PlannerContextValue | null>(null);

function makeId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

const subscribeNoop = () => () => { };
const EMPTY_PLAN: Plan = { today: "", days: [], exams: [], overall: "on-track" };

export function PlannerProvider({ children }: { children: ReactNode }) {
  const hydrated = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false
  );
  const state = useSyncExternalStore(
    subscribeStorage,
    getClientSnapshot,
    getServerSnapshot
  );
  const [openAddExam, setOpenAddExam] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      const u = data.session?.user;
      setUser(u ? { id: u.id, email: u.email ?? "" } : null);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      const u = session?.user;
      setUser(u ? { id: u.id, email: u.email ?? "" } : null);
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const today = getTodayISO(hydrated ? state.dayOffset : 0);
  const hasData = state.exams.length > 0 || state.topics.length > 0;

  useEffect(() => {
    if (!hydrated || !hasData) return;
    const result = rolloverIfNeeded(state, today, Date.now());
    if (result.changed) {
      localPlannerStorage.save({
        ...state,
        topics: result.topics,
        checkInLog: result.checkInLog,
        snapshot: result.snapshot,
        replanBanner: result.replanBanner,
      });
    }
  }, [hydrated, hasData, state, today]);

  const update = useCallback(
    (updater: (prev: PlannerState) => PlannerState) => {
      const current = localPlannerStorage.load();
      localPlannerStorage.save(updater(current));
    },
    []
  );

  const forceSignOut = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    setSigningOut(true);
    try {
      if (supabase) {
        await supabase.auth.signOut();
      }
      localPlannerStorage.clear();
      setUser(null);
    } finally {
      setSigningOut(false);
    }
  }, []);

  const signOut = useCallback(async (): Promise<boolean> => {
    await forceSignOut();
    return true;
  }, [forceSignOut]);

  const loadSample = useCallback(() => {
    localPlannerStorage.save(getSampleState());
  }, []);

  const resetAll = useCallback(() => {
    localPlannerStorage.save(EMPTY_STATE);
  }, []);

  const toggleCheckIn = useCallback(
    (topicId: string, blockHours: number, status: CheckInStatus) => {
      update((prev) => {
        const currentToday = getTodayISO(prev.dayOffset);
        const existingIndex = prev.checkInLog.findIndex(
          (e) => e.date === currentToday && e.topicId === topicId
        );
        let nextLog = [...prev.checkInLog];
        if (existingIndex >= 0) {
          if (prev.checkInLog[existingIndex].status === status) {
            nextLog.splice(existingIndex, 1);
          } else {
            nextLog[existingIndex] = {
              date: currentToday,
              topicId,
              blockHours,
              status,
            };
          }
        } else {
          nextLog = [
            ...nextLog,
            { date: currentToday, topicId, blockHours, status },
          ];
        }
        return { ...prev, checkInLog: nextLog };
      });
    },
    [update]
  );

  const simulateMissingDays = useCallback(
    (days = 3) => {
      update((prev) => {
        const backup =
          prev.demoBackup ?? {
            topics: prev.topics.map((t) => ({ ...t })),
            exams: prev.exams.map((e) => ({ ...e })),
            settings: {
              ...prev.settings,
              offWeekdays: [...prev.settings.offWeekdays],
              offDates: [...prev.settings.offDates],
            },
            snapshot: prev.snapshot,
            checkInLog: prev.checkInLog.map((c) => ({ ...c })),
          };
        const nextOffset = prev.dayOffset + days;
        const nextToday = getTodayISO(nextOffset);
        const rolled = rolloverIfNeeded(prev, nextToday, Date.now());
        return {
          ...prev,
          topics: rolled.topics,
          checkInLog: rolled.checkInLog,
          snapshot: rolled.snapshot,
          replanBanner: rolled.replanBanner,
          dayOffset: nextOffset,
          demoBackup: backup,
        };
      });
    },
    [update]
  );

  const resetDemo = useCallback(() => {
    update((prev) => {
      const realToday = getTodayISO(0);
      if (prev.demoBackup) {
        const restoredBase: PlannerState = {
          ...prev,
          topics: prev.demoBackup.topics.map((t) => ({ ...t })),
          exams: prev.demoBackup.exams.map((e) => ({ ...e })),
          settings: {
            ...prev.demoBackup.settings,
            offWeekdays: [...prev.demoBackup.settings.offWeekdays],
            offDates: [...prev.demoBackup.settings.offDates],
          },
          checkInLog: prev.demoBackup.checkInLog.map((c) => ({ ...c })),
          snapshot: prev.demoBackup.snapshot,
          replanBanner: null,
          dayOffset: 0,
          demoBackup: null,
        };
        const rolled = rolloverIfNeeded(restoredBase, realToday, Date.now());
        return {
          ...restoredBase,
          topics: rolled.topics,
          checkInLog: rolled.checkInLog,
          snapshot: rolled.snapshot,
          replanBanner: null,
        };
      }
      const rebuilt = foldAndRebuild(prev, realToday, Date.now());
      return {
        ...prev,
        topics: rebuilt.topics,
        checkInLog: rebuilt.checkInLog,
        snapshot: rebuilt.snapshot,
        replanBanner: null,
        dayOffset: 0,
        demoBackup: null,
      };
    });
  }, [update]);

  const dismissBanner = useCallback(() => {
    update((prev) => ({ ...prev, replanBanner: null }));
  }, [update]);

  const saveSetup = useCallback(
    (profile: Profile, settings: AppSettings) => {
      update((prev) => {
        const currentToday = getTodayISO(prev.dayOffset);
        const rebuilt = foldAndRebuild(
          { ...prev, settings },
          currentToday,
          Date.now()
        );
        return {
          ...prev,
          profile: { name: profile.name?.trim() || undefined },
          settings,
          topics: rebuilt.topics,
          checkInLog: rebuilt.checkInLog,
          snapshot: rebuilt.snapshot,
        };
      });
    },
    [update]
  );

  const addExam = useCallback(
    (name: string, date: ISODate) => {
      const trimmed = name.trim();
      if (!trimmed || !date) return;
      const exam: Exam = { id: makeId("exam"), name: trimmed, date };
      update((prev) => {
        const currentToday = getTodayISO(prev.dayOffset);
        const exams = [...prev.exams, exam];
        const rebuilt = foldAndRebuild(
          { ...prev, exams },
          currentToday,
          Date.now()
        );
        return {
          ...prev,
          exams,
          topics: rebuilt.topics,
          checkInLog: rebuilt.checkInLog,
          snapshot: rebuilt.snapshot,
        };
      });
    },
    [update]
  );

  const updateExam = useCallback(
    (id: string, patch: { name: string; date: ISODate }) => {
      const trimmed = patch.name.trim();
      if (!trimmed || !patch.date) return;
      update((prev) => {
        const currentToday = getTodayISO(prev.dayOffset);
        const exams = prev.exams.map((e) =>
          e.id === id ? { ...e, name: trimmed, date: patch.date } : e
        );
        const rebuilt = foldAndRebuild(
          { ...prev, exams },
          currentToday,
          Date.now()
        );
        return {
          ...prev,
          exams,
          topics: rebuilt.topics,
          checkInLog: rebuilt.checkInLog,
          snapshot: rebuilt.snapshot,
        };
      });
    },
    [update]
  );

  const deleteExam = useCallback(
    (examId: string) => {
      update((prev) => {
        const currentToday = getTodayISO(prev.dayOffset);
        const exams = prev.exams.filter((e) => e.id !== examId);
        const topics = prev.topics.filter((t) => t.examId !== examId);
        const rebuilt = foldAndRebuild(
          { ...prev, exams, topics },
          currentToday,
          Date.now()
        );
        return {
          ...prev,
          exams,
          topics: rebuilt.topics,
          checkInLog: rebuilt.checkInLog,
          snapshot: rebuilt.snapshot,
        };
      });
    },
    [update]
  );

  const addTopic = useCallback(
    (input: Omit<Topic, "id" | "doneHours">) => {
      const trimmed = input.name.trim();
      if (!trimmed || !input.examId) return;
      const topic: Topic = {
        ...input,
        id: makeId("topic"),
        name: trimmed,
        doneHours: 0,
      };
      update((prev) => {
        const currentToday = getTodayISO(prev.dayOffset);
        const topics = [...prev.topics, topic];
        const rebuilt = foldAndRebuild(
          { ...prev, topics },
          currentToday,
          Date.now()
        );
        return {
          ...prev,
          topics: rebuilt.topics,
          checkInLog: rebuilt.checkInLog,
          snapshot: rebuilt.snapshot,
        };
      });
    },
    [update]
  );

  const updateTopic = useCallback(
    (id: string, patch: Partial<Omit<Topic, "id">>) => {
      update((prev) => {
        const currentToday = getTodayISO(prev.dayOffset);
        const topics = prev.topics.map((t) =>
          t.id === id ? { ...t, ...patch } : t
        );
        const rebuilt = foldAndRebuild(
          { ...prev, topics },
          currentToday,
          Date.now()
        );
        return {
          ...prev,
          topics: rebuilt.topics,
          checkInLog: rebuilt.checkInLog,
          snapshot: rebuilt.snapshot,
        };
      });
    },
    [update]
  );

  const deleteTopic = useCallback(
    (id: string) => {
      update((prev) => {
        const currentToday = getTodayISO(prev.dayOffset);
        const topics = prev.topics.filter((t) => t.id !== id);
        const rebuilt = foldAndRebuild(
          { ...prev, topics },
          currentToday,
          Date.now()
        );
        return {
          ...prev,
          topics: rebuilt.topics,
          checkInLog: rebuilt.checkInLog,
          snapshot: rebuilt.snapshot,
        };
      });
    },
    [update]
  );

  const plan = state.snapshot?.plan ?? EMPTY_PLAN;

  const value = useMemo<PlannerContextValue>(
    () => ({
      hydrated,
      state,
      today,
      plan,
      snapshot: state.snapshot,
      hasData,
      openAddExam,
      setOpenAddExam,
      accountEnabled: isSupabaseConfigured,
      user,
      dirty: false,
      signingOut,
      signOut,
      forceSignOut,
      loadSample,
      resetAll,
      toggleCheckIn,
      simulateMissingDays,
      resetDemo,
      dismissBanner,
      saveSetup,
      addExam,
      updateExam,
      deleteExam,
      addTopic,
      updateTopic,
      deleteTopic,
    }),
    [
      hydrated,
      state,
      today,
      plan,
      hasData,
      openAddExam,
      user,
      signingOut,
      signOut,
      forceSignOut,
      loadSample,
      resetAll,
      toggleCheckIn,
      simulateMissingDays,
      resetDemo,
      dismissBanner,
      saveSetup,
      addExam,
      updateExam,
      deleteExam,
      addTopic,
      updateTopic,
      deleteTopic,
    ]
  );

  return (
    <PlannerContext.Provider value={value}>{children}</PlannerContext.Provider>
  );
}

export function usePlanner(): PlannerContextValue {
  const ctx = useContext(PlannerContext);
  if (!ctx) {
    throw new Error("usePlanner must be used inside PlannerProvider");
  }
  return ctx;
}
