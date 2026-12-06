import { test } from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_APP_SETTINGS,
  buildSnapshot,
  computeBlockTimes,
  countMissedDays,
  expandOffDays,
  foldAndRebuild,
  foldCheckInLog,
  formatDuration,
  formatHours,
  formatHoursNumber,
  getExamBudgets,
  rolloverIfNeeded,
  type AppSettings,
  type CheckInEntry,
} from "../src/lib/dayState";
import type { Block, Exam, Topic } from "../src/lib/replan";

const makeTopic = (
  id: string,
  examId: string,
  priority: number,
  estimatedHours: number,
  doneHours = 0
): Topic => ({
  id,
  examId,
  name: id,
  priority,
  estimatedHours,
  doneHours,
});

test("formatHours and formatHoursNumber strip trailing .0 and cap at 1 decimal", () => {
  assert.equal(formatHours(15), "15h");
  assert.equal(formatHours(4.5), "4.5h");
  assert.equal(formatHours(4.04), "4h");
  assert.equal(formatHours(1.26), "1.3h");
  assert.equal(formatHoursNumber(15), "15");
  assert.equal(formatHoursNumber(4.5), "4.5");
});

test("formatDuration formats hours and minutes cleanly", () => {
  assert.equal(formatDuration(1.5), "1h 30m");
  assert.equal(formatDuration(2), "2h");
  assert.equal(formatDuration(0.75), "45m");
  assert.equal(formatDuration(0.5), "30m");
});

test("computeBlockTimes spaces blocks by duration plus breakMinutes", () => {
  const blocks: Block[] = [
    { examId: "a", topicId: "t1", hours: 1.5, kind: "study" },
    { examId: "a", topicId: "t2", hours: 2, kind: "study" },
    { examId: "a", topicId: "t3", hours: 0.75, kind: "quick-revision" },
  ];
  assert.deepEqual(computeBlockTimes(blocks, "09:00", 15), [
    "09:00",
    "10:45",
    "13:00",
  ]);
});

test("expandOffDays combines offWeekdays (0=Mon..6=Sun) and offDates through last exam", () => {
  const exams: Exam[] = [{ id: "a", name: "A", date: "2026-12-07" }];
  // 2026-11-30 is Monday (0). 2026-12-05 is Saturday (5), 2026-12-06 is Sunday (6).
  const settings: AppSettings = {
    ...DEFAULT_APP_SETTINGS,
    offWeekdays: [5], // Saturday
    offDates: ["2026-12-02"],
  };
  assert.deepEqual(expandOffDays("2026-11-30", exams, settings), [
    "2026-12-02",
    "2026-12-05",
  ]);
});

test("foldCheckInLog adds done hours, half for partial, and zero for missed", () => {
  const topics = [
    makeTopic("t1", "a", 0.9, 5, 1),
    makeTopic("t2", "a", 0.7, 4, 0),
    makeTopic("t3", "a", 0.5, 3, 0.5),
  ];
  const log: CheckInEntry[] = [
    { date: "2026-11-30", topicId: "t1", blockHours: 2, status: "done" },
    { date: "2026-11-30", topicId: "t2", blockHours: 1.5, status: "partial" },
    { date: "2026-11-30", topicId: "t3", blockHours: 2, status: "missed" },
  ];
  const folded = foldCheckInLog(topics, log);
  assert.equal(folded[0].doneHours, 3);
  assert.equal(folded[1].doneHours, 0.75);
  assert.equal(folded[2].doneHours, 0.5);
});

test("countMissedDays counts days with planned hours and nothing checked off", () => {
  const exams: Exam[] = [{ id: "a", name: "A", date: "2026-12-10" }];
  const topics = [makeTopic("t1", "a", 0.9, 16)];
  const settings: AppSettings = {
    ...DEFAULT_APP_SETTINGS,
    hoursPerDay: 4,
    bufferPct: 0,
    offDates: ["2026-12-01"],
  };
  const snap = buildSnapshot(topics, exams, settings, "2026-11-30", 1000);

  // Day 1 (11-30): 4h planned, 12-01: off day (0h), 12-02: 4h planned.
  // With empty log -> 2 missed days, 8h moved.
  assert.deepEqual(countMissedDays(snap, [], "2026-12-03"), {
    missedDays: 2,
    hoursMoved: 8,
  });

  // If user only tapped "missed" on 11-30 (0 hours checked off), 11-30 still counts as missed.
  const missedTapLog: CheckInEntry[] = [
    { date: "2026-11-30", topicId: "t1", blockHours: 2, status: "missed" },
  ];
  assert.deepEqual(countMissedDays(snap, missedTapLog, "2026-12-03"), {
    missedDays: 2,
    hoursMoved: 8,
  });

  // If user checked off partial on 11-30, 11-30 is NOT missed -> only 12-02 missed (1 day, 4h).
  const partialTapLog: CheckInEntry[] = [
    { date: "2026-11-30", topicId: "t1", blockHours: 2, status: "partial" },
  ];
  assert.deepEqual(countMissedDays(snap, partialTapLog, "2026-12-03"), {
    missedDays: 1,
    hoursMoved: 4,
  });
});

test("rolloverIfNeeded folds log, clears it, updates snapshot, and sets banner", () => {
  const exams: Exam[] = [{ id: "a", name: "A", date: "2026-12-10" }];
  const topics = [makeTopic("t1", "a", 0.9, 10)];
  const settings: AppSettings = { ...DEFAULT_APP_SETTINGS, hoursPerDay: 4, bufferPct: 0 };
  const snap = buildSnapshot(topics, exams, settings, "2026-11-30", 1000);

  const sameDay = rolloverIfNeeded(
    {
      topics,
      exams,
      settings,
      checkInLog: [{ date: "2026-11-30", topicId: "t1", blockHours: 2, status: "done" }],
      snapshot: snap,
      replanBanner: null,
    },
    "2026-11-30",
    2000
  );
  assert.equal(sameDay.changed, false);
  assert.equal(sameDay.topics[0].doneHours, 0);

  const nextDay = rolloverIfNeeded(
    {
      topics,
      exams,
      settings,
      checkInLog: [],
      snapshot: snap,
      replanBanner: null,
    },
    "2026-12-02",
    3000
  );
  assert.equal(nextDay.changed, true);
  assert.equal(nextDay.snapshot.date, "2026-12-02");
  assert.deepEqual(nextDay.replanBanner, { missedDays: 2, hoursMoved: 8 });
  assert.deepEqual(nextDay.checkInLog, []);
});

test("foldAndRebuild folds log and rebuilds snapshot for same day", () => {
  const exams: Exam[] = [{ id: "a", name: "A", date: "2026-12-10" }];
  const topics = [makeTopic("t1", "a", 0.9, 6, 1)];
  const result = foldAndRebuild(
    {
      topics,
      exams,
      settings: { ...DEFAULT_APP_SETTINGS, bufferPct: 0 },
      checkInLog: [{ date: "2026-11-30", topicId: "t1", blockHours: 2, status: "done" }],
    },
    "2026-11-30",
    5000
  );
  assert.equal(result.topics[0].doneHours, 3);
  assert.deepEqual(result.checkInLog, []);
  assert.equal(result.snapshot.plan.exams[0].demandHours, 3);
});

test("getExamBudgets subtracts nearer exams plannedHours from usableHoursBeforeExam", () => {
  const exams: Exam[] = [
    { id: "near", name: "Near", date: "2026-12-02" }, // 2 days * 4h = 8h usable
    { id: "far", name: "Far", date: "2026-12-05" }, // 5 days * 4h = 20h usable
  ];
  const topics = [makeTopic("n1", "near", 0.9, 6), makeTopic("f1", "far", 0.9, 10)];
  const snap = buildSnapshot(
    topics,
    exams,
    { ...DEFAULT_APP_SETTINGS, hoursPerDay: 4, bufferPct: 0 },
    "2026-11-30",
    1000
  );
  const budgets = getExamBudgets(snap.plan.exams);
  assert.equal(budgets.get("near"), 8);
  assert.equal(budgets.get("far"), 14);
});
