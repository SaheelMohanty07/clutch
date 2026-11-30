"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  replan,
  type Exam,
  type ISODate,
  type Plan,
  type Settings,
  type Topic,
} from "@/lib/replan";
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

export type CheckInOutcome = "done" | "partial" | "missed";

interface PlannerContextValue {
  hydrated: boolean;
  state: PlannerState;
  today: ISODate;
  plan: Plan;
  hasData: boolean;
  loadSample: () => void;
  resetAll: () => void;
  checkInBlock: (topicId: string, hours: number, outcome: CheckInOutcome) => void;
  simulateMissingDays: (days?: number) => void;
  resetDemo: () => void;
  addExam: (name: string, date: ISODate) => void;
  deleteExam: (examId: string) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  addTopic: (input: Omit<Topic, "id" | "doneHours">) => void;
  updateTopic: (id: string, patch: Partial<Omit<Topic, "id">>) => void;
  deleteTopic: (id: string) => void;
}

const PlannerContext = createContext<PlannerContextValue | null>(null);

const round2 = (x: number) => Math.round(x * 100) / 100;

function makeId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

const subscribeNoop = () => () => {};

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

  const today = getTodayISO(hydrated ? state.dayOffset : 0);

  const plan = useMemo(
    () => replan(state.topics, state.exams, state.settings, today),
    [state.topics, state.exams, state.settings, today]
  );

  const update = useCallback(
    (updater: (prev: PlannerState) => PlannerState) => {
      const current = localPlannerStorage.load();
      localPlannerStorage.save(updater(current));
    },
    []
  );

  const loadSample = useCallback(() => {
    localPlannerStorage.save(getSampleState());
  }, []);

  const resetAll = useCallback(() => {
    localPlannerStorage.save(EMPTY_STATE);
  }, []);

  const checkInBlock = useCallback(
    (topicId: string, hours: number, outcome: CheckInOutcome) => {
      if (outcome === "missed") return;
      const delta = outcome === "done" ? hours : hours / 2;
      update((prev) => ({
        ...prev,
        topics: prev.topics.map((t) =>
          t.id === topicId ? { ...t, doneHours: round2(t.doneHours + delta) } : t
        ),
      }));
    },
    [update]
  );

  const simulateMissingDays = useCallback(
    (days = 3) => {
      update((prev) => ({
        ...prev,
        dayOffset: prev.dayOffset + days,
      }));
    },
    [update]
  );

  const resetDemo = useCallback(() => {
    localPlannerStorage.clear();
    localPlannerStorage.save(getSampleState());
  }, []);

  const addExam = useCallback(
    (name: string, date: ISODate) => {
      const trimmed = name.trim();
      if (!trimmed || !date) return;
      const exam: Exam = { id: makeId("exam"), name: trimmed, date };
      update((prev) => ({
        ...prev,
        exams: [...prev.exams, exam],
      }));
    },
    [update]
  );

  const deleteExam = useCallback(
    (examId: string) => {
      update((prev) => ({
        ...prev,
        exams: prev.exams.filter((e) => e.id !== examId),
        topics: prev.topics.filter((t) => t.examId !== examId),
      }));
    },
    [update]
  );

  const updateSettings = useCallback(
    (patch: Partial<Settings>) => {
      update((prev) => ({
        ...prev,
        settings: { ...prev.settings, ...patch },
      }));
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
      update((prev) => ({
        ...prev,
        topics: [...prev.topics, topic],
      }));
    },
    [update]
  );

  const updateTopic = useCallback(
    (id: string, patch: Partial<Omit<Topic, "id">>) => {
      update((prev) => ({
        ...prev,
        topics: prev.topics.map((t) => (t.id === id ? { ...t, ...patch } : t)),
      }));
    },
    [update]
  );

  const deleteTopic = useCallback(
    (id: string) => {
      update((prev) => ({
        ...prev,
        topics: prev.topics.filter((t) => t.id !== id),
      }));
    },
    [update]
  );

  const value = useMemo<PlannerContextValue>(
    () => ({
      hydrated,
      state,
      today,
      plan,
      hasData: state.exams.length > 0 || state.topics.length > 0,
      loadSample,
      resetAll,
      checkInBlock,
      simulateMissingDays,
      resetDemo,
      addExam,
      deleteExam,
      updateSettings,
      addTopic,
      updateTopic,
      deleteTopic,
    }),
    [
      hydrated,
      state,
      today,
      plan,
      loadSample,
      resetAll,
      checkInBlock,
      simulateMissingDays,
      resetDemo,
      addExam,
      deleteExam,
      updateSettings,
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
