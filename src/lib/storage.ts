import type { Exam, ISODate, Settings, Topic } from "@/lib/replan";
import { sampleExams, sampleSettings, sampleTopics } from "@/lib/sampleData";

export interface PlannerState {
  topics: Topic[];
  exams: Exam[];
  settings: Settings;
  dayOffset: number;
}

/**
 * Minimal persistence boundary so localStorage can be swapped for Supabase later
 * without changing UI components or the replanning engine.
 */
export interface PlannerStorage {
  load(): PlannerState;
  save(state: PlannerState): void;
  clear(): void;
}

const STORAGE_KEY = "clutch.planner.v1";

export const DEFAULT_SETTINGS: Settings = {
  hoursPerDay: 4,
  offDays: [],
};

export const EMPTY_STATE: PlannerState = {
  topics: [],
  exams: [],
  settings: DEFAULT_SETTINGS,
  dayOffset: 0,
};

/** Local calendar date as YYYY-MM-DD, shifted by dayOffset days. */
export function getTodayISO(dayOffset = 0, now = new Date()): ISODate {
  const shifted = new Date(
    Date.UTC(now.getFullYear(), now.getMonth(), now.getDate() + dayOffset)
  );
  return shifted.toISOString().slice(0, 10);
}

function addDaysISO(iso: ISODate, days: number): ISODate {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

function diffDaysISO(from: ISODate, to: ISODate): number {
  const [fy, fm, fd] = from.split("-").map(Number);
  const [ty, tm, td] = to.split("-").map(Number);
  return Math.round(
    (Date.UTC(ty, tm - 1, td) - Date.UTC(fy, fm - 1, fd)) / 86_400_000
  );
}

export function getSampleState(now = new Date()): PlannerState {
  const realToday = getTodayISO(0, now);
  const anyUpcoming = sampleExams.some((e) => e.date > realToday);
  const exams = anyUpcoming
    ? sampleExams.map((e) => ({ ...e }))
    : sampleExams.map((e) => ({
        ...e,
        date: addDaysISO(realToday, diffDaysISO("2026-11-30", e.date)),
      }));

  return {
    exams,
    topics: sampleTopics.map((t) => ({ ...t })),
    settings: {
      ...sampleSettings,
      offDays: [...(sampleSettings.offDays ?? [])],
    },
    dayOffset: 0,
  };
}

function isValidState(raw: unknown): raw is PlannerState {
  if (!raw || typeof raw !== "object") return false;
  const obj = raw as Record<string, unknown>;
  return (
    Array.isArray(obj.topics) &&
    Array.isArray(obj.exams) &&
    typeof obj.settings === "object" &&
    obj.settings !== null &&
    typeof (obj.settings as Settings).hoursPerDay === "number" &&
    typeof obj.dayOffset === "number"
  );
}

let cachedRaw: string | null | undefined = undefined;
let cachedState: PlannerState = EMPTY_STATE;
const listeners = new Set<() => void>();

function notifyListeners() {
  for (const listener of listeners) listener();
}

export const localPlannerStorage: PlannerStorage = {
  load(): PlannerState {
    if (typeof window === "undefined") return EMPTY_STATE;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw === cachedRaw) return cachedState;
      cachedRaw = raw;
      if (!raw) {
        cachedState = EMPTY_STATE;
        return cachedState;
      }
      const parsed: unknown = JSON.parse(raw);
      if (!isValidState(parsed)) {
        cachedState = EMPTY_STATE;
        return cachedState;
      }
      cachedState = {
        topics: parsed.topics,
        exams: parsed.exams,
        settings: {
          hoursPerDay: parsed.settings.hoursPerDay,
          offDays: Array.isArray(parsed.settings.offDays)
            ? parsed.settings.offDays
            : [],
          hoursByDate: parsed.settings.hoursByDate,
          bufferPct: parsed.settings.bufferPct,
          maxBlockHours: parsed.settings.maxBlockHours,
          quickRevisionFactor: parsed.settings.quickRevisionFactor,
        },
        dayOffset: Number.isFinite(parsed.dayOffset) ? parsed.dayOffset : 0,
      };
      return cachedState;
    } catch {
      cachedState = EMPTY_STATE;
      return cachedState;
    }
  },

  save(state: PlannerState): void {
    if (typeof window === "undefined") return;
    const serialized = JSON.stringify(state);
    cachedRaw = serialized;
    cachedState = state;
    try {
      window.localStorage.setItem(STORAGE_KEY, serialized);
    } catch {
      // Ignore storage quota errors in restricted environments.
    }
    notifyListeners();
  },

  clear(): void {
    if (typeof window === "undefined") return;
    cachedRaw = null;
    cachedState = EMPTY_STATE;
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors.
    }
    notifyListeners();
  },
};

export function subscribeStorage(listener: () => void): () => void {
  listeners.add(listener);
  if (typeof window === "undefined") {
    return () => listeners.delete(listener);
  }
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY || e.key === null) {
      cachedRaw = undefined;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function getServerSnapshot(): PlannerState {
  return EMPTY_STATE;
}

export function getClientSnapshot(): PlannerState {
  return localPlannerStorage.load();
}
