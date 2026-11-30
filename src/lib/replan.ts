/**
 * Clutch: replan engine (milestone 1)
 *
 * replan(topics, exams, settings, today) -> Plan
 *
 * Pure function: no database, no UI, no clock. Call it again whenever anything
 * changes (a missed day, a check-in, a new exam date) and show the new plan.
 *
 * How it works:
 *  1. Work out the hours each unfinished topic still needs.
 *  2. Count the study hours available before each exam (shared between exams).
 *  3. Go through exams nearest-first. If an exam needs more hours than are left
 *     for it, keep the topics with the best "priority per hour" and shrink or
 *     drop the rest. Report what that costs.
 *  4. Lay the kept hours out day by day: nearest exam first, then highest
 *     priority topic first.
 */

export type ISODate = string; // "YYYY-MM-DD"

export interface Topic {
  id: string;
  examId: string;
  name: string;
  /** 0..1, higher = more important (from past-paper frequency and marks) */
  priority: number;
  estimatedHours: number;
  /** hours already studied (partial progress counts) */
  doneHours: number;
  /** 0..1 from quizzes. undefined = not tested yet */
  mastery?: number;
}

export interface Exam {
  id: string;
  name: string;
  date: ISODate;
}

export interface Settings {
  hoursPerDay: number;
  /** override hours for specific dates, e.g. a free Sunday */
  hoursByDate?: Record<ISODate, number>;
  /** days with no study at all (travel, fest, sick) */
  offDays?: ISODate[];
  /** share of capacity kept free as slack. default 0.15 */
  bufferPct?: number;
  /** longest single block on one topic, in hours. default 2 */
  maxBlockHours?: number;
  /** a shrunk topic gets this fraction of its remaining hours. default 0.4 */
  quickRevisionFactor?: number;
}

export type Status = "on-track" | "tight" | "at-risk";
export type BlockKind = "study" | "quick-revision";

export interface Block {
  examId: string;
  topicId: string;
  hours: number;
  kind: BlockKind;
}

export interface DayPlan {
  date: ISODate;
  offDay: boolean;
  availableHours: number;
  blocks: Block[];
  plannedHours: number;
}

export interface ExamReport {
  examId: string;
  daysLeft: number;
  status: Status;
  /** hours still needed for every unfinished topic */
  demandHours: number;
  /** hours the plan actually schedules for this exam */
  plannedHours: number;
  /** usable hours before this exam, shared with nearer exams (after buffer) */
  usableHoursBeforeExam: number;
  /** planned hours of this and nearer exams / usable hours before this exam */
  load: number;
  droppedTopicIds: string[];
  shrunkTopicIds: string[];
  /** rough share of the exam's importance given up, 0..100. an estimate */
  marksAtRiskPct: number;
}

export interface Plan {
  today: ISODate;
  days: DayPlan[];
  exams: ExamReport[];
  overall: Status;
}

const EPS = 1e-9;
const ON_TRACK_MAX_LOAD = 0.85;
const SHRUNK_LOSS = 0.4; // quick revision is assumed to keep about 60% of a topic's value

// ---------- date helpers (UTC, so time zones can't shift a day) ----------

function dayNum(d: ISODate): number {
  const [y, m, day] = d.split("-").map(Number);
  return Math.round(Date.UTC(y, m - 1, day) / 86_400_000);
}

function fromDayNum(n: number): ISODate {
  return new Date(n * 86_400_000).toISOString().slice(0, 10);
}

const round2 = (x: number) => Math.round(x * 100) / 100;
const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));

// ---------- hours a topic still needs ----------

/**
 * Remaining hours, adjusted by quiz mastery:
 *   mastery 0.5 (or untested) -> x1.0
 *   mastery 1.0               -> x0.5
 *   mastery 0.0               -> x1.5
 */
export function remainingHours(t: Topic): number {
  const rem = Math.max(0, t.estimatedHours - t.doneHours);
  if (rem < EPS) return 0;
  const factor = t.mastery === undefined ? 1 : clamp(1.5 - t.mastery, 0.5, 1.5);
  return round2(rem * factor);
}

// ---------- main ----------

export function replan(
  topics: readonly Topic[],
  exams: readonly Exam[],
  settings: Settings,
  today: ISODate
): Plan {
  const buffer = settings.bufferPct ?? 0.15;
  const maxBlock = settings.maxBlockHours ?? 2;
  const quickFactor = settings.quickRevisionFactor ?? 0.4;
  const off = new Set(settings.offDays ?? []);
  const t0 = dayNum(today);

  const hoursOn = (n: number): number => {
    const d = fromDayNum(n);
    if (off.has(d)) return 0;
    const h = settings.hoursByDate?.[d] ?? settings.hoursPerDay;
    return Math.max(0, h);
  };

  // exams that are still ahead of us, nearest first (ties keep input order)
  const upcoming = exams
    .filter((e) => dayNum(e.date) > t0)
    .map((e, i) => ({ e, i, n: dayNum(e.date) }))
    .sort((a, b) => a.n - b.n || a.i - b.i);

  if (upcoming.length === 0) {
    return { today, days: [], exams: [], overall: "on-track" };
  }

  const lastDay = upcoming[upcoming.length - 1].n; // exam day itself is not a study day

  // usable hours strictly before a given day number, from today
  const capacityBefore = (n: number): number => {
    let sum = 0;
    for (let d = t0; d < n; d++) sum += hoursOn(d);
    return sum;
  };

  // kept hours per topic, and whether a topic was shrunk
  const kept = new Map<string, number>();
  const shrunk = new Set<string>();
  const dropped = new Set<string>();
  // how much of its planned quick-revision block a shrunk topic really got (0..1)
  const shrunkCoverage = new Map<string, number>();

  const reports: ExamReport[] = [];
  let keptSoFar = 0;

  for (const { e, n } of upcoming) {
    const mine = topics.filter((t) => t.examId === e.id);
    const items = mine
      .map((t) => ({ t, need: remainingHours(t) }))
      .filter((x) => x.need > EPS);

    const demand = round2(items.reduce((s, x) => s + x.need, 0));
    const usableBefore = capacityBefore(n) * (1 - buffer);
    let budget = Math.max(0, usableBefore - keptSoFar);

    // best priority per hour first; ties go to the more important topic
    const ranked = [...items].sort((a, b) => {
      const da = (a.t.priority + 1e-6) / a.need;
      const db = (b.t.priority + 1e-6) / b.need;
      return db - da || b.t.priority - a.t.priority;
    });

    const examDropped: string[] = [];
    const examShrunk: string[] = [];
    let examKept = 0;

    if (demand <= budget + EPS) {
      for (const x of items) {
        kept.set(x.t.id, x.need);
        examKept += x.need;
      }
    } else {
      for (const x of ranked) {
        if (x.need <= budget + EPS) {
          kept.set(x.t.id, x.need);
          budget -= x.need;
          examKept += x.need;
          continue;
        }
        // not enough room for the full topic: try a quick-revision block, and if
        // even that does not fit, a shorter one using whatever time is left
        const q = Math.min(x.need, Math.max(0.5, Math.ceil(x.need * quickFactor * 2) / 2));
        const give = q <= budget + EPS ? q : budget >= 0.5 ? Math.floor(budget * 2) / 2 : 0;
        if (give > 0) {
          kept.set(x.t.id, give);
          shrunk.add(x.t.id);
          shrunkCoverage.set(x.t.id, Math.min(1, give / q));
          examShrunk.push(x.t.id);
          budget -= give;
          examKept += give;
        } else {
          dropped.add(x.t.id);
          examDropped.push(x.t.id);
        }
      }
    }

    keptSoFar += examKept;

    const totalPriority = mine.reduce((s, t) => s + t.priority, 0);
    const risk = mine.reduce((s, t) => {
      if (dropped.has(t.id)) return s + t.priority;
      if (shrunk.has(t.id)) {
        // a full quick-revision block loses SHRUNK_LOSS of the topic; a shorter one loses more
        const cover = shrunkCoverage.get(t.id) ?? 1;
        return s + t.priority * (1 - (1 - SHRUNK_LOSS) * cover);
      }
      return s;
    }, 0);

    const load = usableBefore > EPS ? keptSoFar / usableBefore : examKept > EPS ? Infinity : 0;
    const cut = examDropped.length > 0 || examShrunk.length > 0;
    const status: Status = cut ? "at-risk" : load > ON_TRACK_MAX_LOAD ? "tight" : "on-track";

    reports.push({
      examId: e.id,
      daysLeft: n - t0,
      status,
      demandHours: demand,
      plannedHours: round2(examKept),
      usableHoursBeforeExam: round2(usableBefore),
      load: Number.isFinite(load) ? round2(load) : load,
      droppedTopicIds: examDropped,
      shrunkTopicIds: examShrunk,
      marksAtRiskPct: totalPriority > EPS ? Math.round((1000 * risk) / totalPriority) / 10 : 0,
    });
  }

  // ---------- lay the kept hours out day by day ----------

  const left = new Map(kept); // topicId -> hours still to schedule
  const days: DayPlan[] = [];

  for (let d = t0; d < lastDay; d++) {
    const date = fromDayNum(d);
    const available = hoursOn(d);
    const blocks: Block[] = [];
    let pool = available;

    for (const { e, n } of upcoming) {
      if (pool <= EPS) break;
      if (n <= d) continue; // that exam is already over

      const examTopics = topics
        .filter((t) => t.examId === e.id && (left.get(t.id) ?? 0) > EPS)
        .sort((a, b) => b.priority - a.priority);

      // keep cycling so a long day can hold several blocks, each capped at maxBlock
      let progress = true;
      while (pool > EPS && progress) {
        progress = false;
        for (const t of examTopics) {
          const need = left.get(t.id) ?? 0;
          if (need <= EPS || pool <= EPS) continue;
          const take = Math.min(need, maxBlock, pool);
          const kind: BlockKind = shrunk.has(t.id) ? "quick-revision" : "study";
          const prev = blocks.find((b) => b.topicId === t.id);
          if (prev) prev.hours += take;
          else blocks.push({ examId: e.id, topicId: t.id, hours: take, kind });
          left.set(t.id, need - take);
          pool -= take;
          progress = true;
        }
      }
    }

    for (const b of blocks) b.hours = round2(b.hours);
    days.push({
      date,
      offDay: available <= EPS,
      availableHours: available,
      blocks,
      plannedHours: round2(blocks.reduce((s, b) => s + b.hours, 0)),
    });
  }

  const order: Status[] = ["on-track", "tight", "at-risk"];
  const overall = reports.reduce<Status>(
    (w, r) => (order.indexOf(r.status) > order.indexOf(w) ? r.status : w),
    "on-track"
  );

  return { today, days, exams: reports, overall };
}
