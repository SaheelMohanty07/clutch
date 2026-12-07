import type { Exam, ISODate, Topic } from "@/lib/replan";
import { sampleExams, sampleSettings, sampleTopics } from "@/lib/sampleData";
import {
  DEFAULT_APP_SETTINGS,
  buildSnapshot,
  type AppSettings,
  type CheckInEntry,
  type DaySnapshot,
  type Profile,
  type ReplanBannerInfo,
} from "@/lib/dayState";

export interface DemoBackup {
  topics: Topic[];
  exams: Exam[];
  settings: AppSettings;
  snapshot: DaySnapshot | null;
  checkInLog: CheckInEntry[];
}

export interface PlannerState {
  profile: Profile;
  topics: Topic[];
  exams: Exam[];
  settings: AppSettings;
  checkInLog: CheckInEntry[];
  snapshot: DaySnapshot | null;
  replanBanner: ReplanBannerInfo | null;
  dayOffset: number;
  demoBackup: DemoBackup | null;
  syncedAt: string | null;
  dirty: boolean;
}

export interface PlannerStorage {
  load(): PlannerState;
  save(state: PlannerState): void;
  clear(): void;
}

const STORAGE_KEY = "clutch.planner.v2";

export const EMPTY_STATE: PlannerState = {
  profile: {},
  topics: [],
  exams: [],
  settings: DEFAULT_APP_SETTINGS,
  checkInLog: [],
  snapshot: null,
  replanBanner: null,
  dayOffset: 0,
  demoBackup: null,
  syncedAt: null,
  dirty: false,
};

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
  const topics = sampleTopics.map((t) => ({ ...t }));
  const settings: AppSettings = {
    hoursPerDay: sampleSettings.hoursPerDay,
    bufferPct: sampleSettings.bufferPct ?? 0.15,
    offWeekdays: [],
    offDates: [...(sampleSettings.offDays ?? [])],
    startTime: DEFAULT_APP_SETTINGS.startTime,
    breakMinutes: DEFAULT_APP_SETTINGS.breakMinutes,
  };
  const snapshot = buildSnapshot(topics, exams, settings, realToday, now.getTime());

  return {
    profile: {},
    exams,
    topics,
    settings,
    checkInLog: [],
    snapshot,
    replanBanner: null,
    dayOffset: 0,
    demoBackup: null,
    syncedAt: null,
    dirty: false,
  };
}

function normalizeSettings(raw: unknown): AppSettings {
  if (!raw || typeof raw !== "object") return DEFAULT_APP_SETTINGS;
  const s = raw as Partial<AppSettings> & { offDays?: ISODate[] };
  return {
    hoursPerDay:
      typeof s.hoursPerDay === "number" && Number.isFinite(s.hoursPerDay)
        ? s.hoursPerDay
        : DEFAULT_APP_SETTINGS.hoursPerDay,
    bufferPct:
      typeof s.bufferPct === "number" && Number.isFinite(s.bufferPct)
        ? s.bufferPct
        : DEFAULT_APP_SETTINGS.bufferPct,
    offWeekdays: Array.isArray(s.offWeekdays) ? s.offWeekdays : [],
    offDates: Array.isArray(s.offDates)
      ? s.offDates
      : Array.isArray(s.offDays)
        ? s.offDays
        : [],
    startTime:
      typeof s.startTime === "string" && s.startTime
        ? s.startTime
        : DEFAULT_APP_SETTINGS.startTime,
    breakMinutes:
      typeof s.breakMinutes === "number" && Number.isFinite(s.breakMinutes)
        ? s.breakMinutes
        : DEFAULT_APP_SETTINGS.breakMinutes,
  };
}

function isValidState(raw: unknown): raw is PlannerState {
  if (!raw || typeof raw !== "object") return false;
  const obj = raw as Record<string, unknown>;
  return (
    Array.isArray(obj.topics) &&
    Array.isArray(obj.exams) &&
    typeof obj.settings === "object" &&
    obj.settings !== null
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
      const obj = parsed as Partial<PlannerState>;
      cachedState = {
        profile:
          obj.profile && typeof obj.profile === "object" ? obj.profile : {},
        topics: obj.topics ?? [],
        exams: obj.exams ?? [],
        settings: normalizeSettings(obj.settings),
        checkInLog: Array.isArray(obj.checkInLog) ? obj.checkInLog : [],
        snapshot:
          obj.snapshot && typeof obj.snapshot === "object"
            ? obj.snapshot
            : null,
        replanBanner:
          obj.replanBanner && typeof obj.replanBanner === "object"
            ? obj.replanBanner
            : null,
        dayOffset:
          typeof obj.dayOffset === "number" && Number.isFinite(obj.dayOffset)
            ? obj.dayOffset
            : 0,
        demoBackup:
          obj.demoBackup && typeof obj.demoBackup === "object"
            ? obj.demoBackup
            : null,
        syncedAt: typeof obj.syncedAt === "string" ? obj.syncedAt : null,
        dirty: Boolean(obj.dirty),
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
      // Ignore quota errors in restricted environments.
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

export function normalizeCloudState(
  raw: unknown
): Pick<
  PlannerState,
  "profile" | "topics" | "exams" | "settings" | "checkInLog" | "snapshot"
> {
  const obj = raw && typeof raw === "object" ? (raw as Partial<PlannerState>) : {};
  return {
    profile: obj.profile && typeof obj.profile === "object" ? obj.profile : {},
    topics: Array.isArray(obj.topics) ? obj.topics : [],
    exams: Array.isArray(obj.exams) ? obj.exams : [],
    settings: normalizeSettings(obj.settings),
    checkInLog: Array.isArray(obj.checkInLog) ? obj.checkInLog : [],
    snapshot:
      obj.snapshot && typeof obj.snapshot === "object" ? obj.snapshot : null,
  };
}
