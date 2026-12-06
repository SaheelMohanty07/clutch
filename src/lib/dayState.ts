import {
  replan,
  type Block,
  type Exam,
  type ExamReport,
  type ISODate,
  type Plan,
  type Settings,
  type Topic,
} from "@/lib/replan";

export interface Profile {
  name?: string;
}

export interface AppSettings {
  hoursPerDay: number;
  bufferPct: number;
  /** 0 = Monday .. 6 = Sunday */
  offWeekdays: number[];
  /** Specific YYYY-MM-DD off dates */
  offDates: ISODate[];
  /** HH:MM, default "09:00" */
  startTime: string;
  /** Minutes between blocks, default 15 */
  breakMinutes: number;
}

export type CheckInStatus = "done" | "partial" | "missed";

export interface CheckInEntry {
  date: ISODate;
  topicId: string;
  blockHours: number;
  status: CheckInStatus;
}

export interface DaySnapshot {
  date: ISODate;
  plan: Plan;
  loggedAt: number;
}

export interface ReplanBannerInfo {
  missedDays: number;
  hoursMoved: number;
}

export const DEFAULT_APP_SETTINGS: AppSettings = {
  hoursPerDay: 4,
  bufferPct: 0.15,
  offWeekdays: [],
  offDates: [],
  startTime: "09:00",
  breakMinutes: 15,
};

const round1 = (x: number) => {
  const r = Math.round(x * 10) / 10;
  return Object.is(r, -0) ? 0 : r;
};

const round2 = (x: number) => {
  const r = Math.round(x * 100) / 100;
  return Object.is(r, -0) ? 0 : r;
};

export function formatHoursNumber(h: number): string {
  return String(round1(h));
}

export function formatHours(h: number): string {
  return `${round1(h)}h`;
}

export function formatDuration(hours: number): string {
  const totalMins = Math.round(hours * 60);
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

const WEEKDAYS_FULL = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

const WEEKDAYS_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const MONTHS_FULL = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

function parseUTCDate(iso: ISODate): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function formatHeroDate(iso: ISODate): string {
  const d = parseUTCDate(iso);
  const weekday = WEEKDAYS_FULL[d.getUTCDay()];
  const day = d.getUTCDate();
  const month = MONTHS_FULL[d.getUTCMonth()];
  return `${weekday}, ${day} ${month}`.toUpperCase();
}

export function formatShortDate(iso: ISODate): string {
  const d = parseUTCDate(iso);
  return `${d.getUTCDate()} ${MONTHS_SHORT[d.getUTCMonth()]}`;
}

export function formatWeekdayShort(iso: ISODate): string {
  const d = parseUTCDate(iso);
  return WEEKDAYS_SHORT[d.getUTCDay()];
}

export function formatSnapshotUpdated(
  loggedAt: number,
  snapshotDate: ISODate,
  nowMs: number
): string {
  const diff = Math.max(0, nowMs - loggedAt);
  if (diff < 60_000) return "PLAN UPDATED JUST NOW";
  if (diff < 3_600_000) {
    return `PLAN UPDATED ${Math.floor(diff / 60_000)} MIN AGO`;
  }
  if (diff < 86_400_000) {
    return `PLAN UPDATED ${Math.floor(diff / 3_600_000)} H AGO`;
  }
  return `PLAN UPDATED ${formatShortDate(snapshotDate).toUpperCase()}`;
}

export function getExamCode(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  if (words.length === 1) {
    return words[0].slice(0, 2).toUpperCase();
  }
  return "EX";
}

function addDaysISO(iso: ISODate, days: number): ISODate {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

/**
 * Expand offWeekdays (0 = Monday .. 6 = Sunday) and offDates into explicit
 * YYYY-MM-DD offDays for every date from today through the last exam date.
 */
export function expandOffDays(
  today: ISODate,
  exams: readonly Exam[],
  settings: AppSettings
): ISODate[] {
  const offWeekdaySet = new Set(settings.offWeekdays);
  const offSet = new Set(settings.offDates);

  if (exams.length === 0 || offWeekdaySet.size === 0) {
    return [...offSet].sort();
  }

  let lastExamDate = today;
  for (const exam of exams) {
    if (exam.date > lastExamDate) lastExamDate = exam.date;
  }

  let cursor = today;
  while (cursor <= lastExamDate) {
    const weekday = (parseUTCDate(cursor).getUTCDay() + 6) % 7;
    if (offWeekdaySet.has(weekday)) {
      offSet.add(cursor);
    }
    cursor = addDaysISO(cursor, 1);
  }

  return [...offSet].sort();
}

export function toEngineSettings(
  today: ISODate,
  exams: readonly Exam[],
  settings: AppSettings
): Settings {
  return {
    hoursPerDay: settings.hoursPerDay,
    bufferPct: settings.bufferPct,
    offDays: expandOffDays(today, exams, settings),
  };
}

export function foldCheckInLog(
  topics: readonly Topic[],
  log: readonly CheckInEntry[]
): Topic[] {
  if (log.length === 0) return topics.map((t) => ({ ...t }));

  const addedByTopic = new Map<string, number>();
  for (const entry of log) {
    const delta =
      entry.status === "done"
        ? entry.blockHours
        : entry.status === "partial"
          ? entry.blockHours / 2
          : 0;
    if (delta > 0) {
      addedByTopic.set(
        entry.topicId,
        round2((addedByTopic.get(entry.topicId) ?? 0) + delta)
      );
    }
  }

  return topics.map((t) => {
    const add = addedByTopic.get(t.id) ?? 0;
    return add > 0 ? { ...t, doneHours: round2(t.doneHours + add) } : { ...t };
  });
}

export function getCheckedOffHours(
  log: readonly CheckInEntry[],
  date: ISODate
): number {
  let sum = 0;
  for (const entry of log) {
    if (entry.date !== date) continue;
    if (entry.status === "done") sum += entry.blockHours;
    else if (entry.status === "partial") sum += entry.blockHours / 2;
  }
  return round2(sum);
}

export function countMissedDays(
  oldSnapshot: DaySnapshot,
  log: readonly CheckInEntry[],
  newToday: ISODate
): ReplanBannerInfo {
  if (newToday <= oldSnapshot.date) {
    return { missedDays: 0, hoursMoved: 0 };
  }

  let missedDays = 0;
  let hoursMoved = 0;

  for (const dayPlan of oldSnapshot.plan.days) {
    if (dayPlan.date < oldSnapshot.date || dayPlan.date >= newToday) continue;
    if (dayPlan.plannedHours <= 0) continue;

    if (dayPlan.date === oldSnapshot.date) {
      if (getCheckedOffHours(log, oldSnapshot.date) <= 0) {
        missedDays += 1;
        hoursMoved = round2(hoursMoved + dayPlan.plannedHours);
      }
    } else {
      const hasEntry = log.some((e) => e.date === dayPlan.date);
      if (!hasEntry) {
        missedDays += 1;
        hoursMoved = round2(hoursMoved + dayPlan.plannedHours);
      }
    }
  }

  return { missedDays, hoursMoved };
}

function parseClockMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return 9 * 60;
  return h * 60 + m;
}

function formatClockMinutes(totalMins: number): string {
  const wrapped = ((Math.round(totalMins) % 1440) + 1440) % 1440;
  const hh = Math.floor(wrapped / 60);
  const mm = wrapped % 60;
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}

export function computeBlockTimes(
  blocks: readonly Block[],
  startTime: string,
  breakMinutes: number
): string[] {
  let cursor = parseClockMinutes(startTime);
  const gap = Math.max(0, Number.isFinite(breakMinutes) ? breakMinutes : 0);
  return blocks.map((block) => {
    const label = formatClockMinutes(cursor);
    cursor += Math.round(block.hours * 60) + gap;
    return label;
  });
}

export function getExamBudgets(
  reports: readonly ExamReport[]
): Map<string, number> {
  const budgets = new Map<string, number>();
  let nearerPlanned = 0;
  for (const report of reports) {
    const usable = Math.max(0, round2(report.usableHoursBeforeExam - nearerPlanned));
    budgets.set(report.examId, usable);
    nearerPlanned = round2(nearerPlanned + report.plannedHours);
  }
  return budgets;
}

export function buildSnapshot(
  topics: readonly Topic[],
  exams: readonly Exam[],
  settings: AppSettings,
  today: ISODate,
  nowMs: number
): DaySnapshot {
  const plan = replan(
    topics,
    exams,
    toEngineSettings(today, exams, settings),
    today
  );
  return { date: today, plan, loggedAt: nowMs };
}

export interface RolloverInput {
  topics: Topic[];
  exams: Exam[];
  settings: AppSettings;
  checkInLog: CheckInEntry[];
  snapshot: DaySnapshot | null;
  replanBanner: ReplanBannerInfo | null;
}

export interface RolloverResult {
  topics: Topic[];
  checkInLog: CheckInEntry[];
  snapshot: DaySnapshot;
  replanBanner: ReplanBannerInfo | null;
  changed: boolean;
}

export function rolloverIfNeeded(
  input: RolloverInput,
  newToday: ISODate,
  nowMs: number
): RolloverResult {
  if (input.snapshot && input.snapshot.date === newToday) {
    return {
      topics: input.topics,
      checkInLog: input.checkInLog,
      snapshot: input.snapshot,
      replanBanner: input.replanBanner,
      changed: false,
    };
  }

  const banner = input.snapshot
    ? countMissedDays(input.snapshot, input.checkInLog, newToday)
    : { missedDays: 0, hoursMoved: 0 };

  const foldedTopics = foldCheckInLog(input.topics, input.checkInLog);
  const snapshot = buildSnapshot(
    foldedTopics,
    input.exams,
    input.settings,
    newToday,
    nowMs
  );

  return {
    topics: foldedTopics,
    checkInLog: [],
    snapshot,
    replanBanner: banner.missedDays >= 1 ? banner : null,
    changed: true,
  };
}

export function foldAndRebuild(
  input: Pick<RolloverInput, "topics" | "exams" | "settings" | "checkInLog">,
  today: ISODate,
  nowMs: number
): { topics: Topic[]; checkInLog: CheckInEntry[]; snapshot: DaySnapshot } {
  const foldedTopics = foldCheckInLog(input.topics, input.checkInLog);
  const snapshot = buildSnapshot(
    foldedTopics,
    input.exams,
    input.settings,
    today,
    nowMs
  );
  return {
    topics: foldedTopics,
    checkInLog: [],
    snapshot,
  };
}
