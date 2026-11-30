import { test } from "node:test";
import assert from "node:assert/strict";
import { replan, remainingHours, type Exam, type Settings, type Topic } from "../src/lib/replan";
import { sampleExams, sampleSettings, sampleTopics } from "../src/lib/sampleData";const topic = (id: string, examId: string, priority: number, estimatedHours: number, extra: Partial<Topic> = {}): Topic => ({
  id, examId, name: id, priority, estimatedHours, doneHours: 0, ...extra,
});

const noBuffer: Settings = { hoursPerDay: 4, bufferPct: 0 };

const totalScheduled = (p: ReturnType<typeof replan>) =>
  p.days.reduce((s, d) => s + d.plannedHours, 0);

// ---------- the basics ----------

test("on track: everything fits, nothing dropped, all hours scheduled", () => {
  const exams: Exam[] = [{ id: "a", name: "A", date: "2026-12-10" }];
  const topics = [topic("t1", "a", 0.9, 4), topic("t2", "a", 0.5, 4), topic("t3", "a", 0.3, 4)];
  const p = replan(topics, exams, { hoursPerDay: 4 }, "2026-11-30");
  assert.equal(p.overall, "on-track");
  assert.equal(p.exams[0].demandHours, 12);
  assert.deepEqual(p.exams[0].droppedTopicIds, []);
  assert.deepEqual(p.exams[0].shrunkTopicIds, []);
  assert.equal(p.exams[0].marksAtRiskPct, 0);
  assert.equal(Math.round(totalScheduled(p) * 100) / 100, 12);
});

test("tight: fits, but above 85% of usable hours", () => {
  const exams: Exam[] = [{ id: "a", name: "A", date: "2026-12-03" }]; // 3 study days x 4h = 12h
  const topics = [topic("t1", "a", 0.9, 5.5), topic("t2", "a", 0.5, 5)]; // 10.5h of 12h = 0.875
  const p = replan(topics, exams, noBuffer, "2026-11-30");
  assert.equal(p.overall, "tight");
  assert.deepEqual(p.exams[0].droppedTopicIds, []);
});

// ---------- missing days (the headline feature) ----------

test("missing days: the same plan gets worse, and the engine cuts the least valuable topics", () => {
  const before = replan(sampleTopics, sampleExams, sampleSettings, "2026-11-30");
  assert.notEqual(before.overall, "at-risk");

  // 8 days pass with no study at all: nothing is marked done
  const after = replan(sampleTopics, sampleExams, sampleSettings, "2026-12-08");
  assert.equal(after.overall, "at-risk");

  const coa = after.exams.find((e) => e.examId === "coa")!;
  assert.ok(coa.droppedTopicIds.length + coa.shrunkTopicIds.length > 0, "something must be cut");
  assert.ok(coa.marksAtRiskPct > 0);
  // the most important topic must survive in full
  assert.ok(!coa.droppedTopicIds.includes("coa-cache"));
  assert.ok(!coa.shrunkTopicIds.includes("coa-cache"));
  // the least important one is cut first
  const cut = [...coa.droppedTopicIds, ...coa.shrunkTopicIds];
  assert.ok(cut.includes("coa-mp"), "lowest value-per-hour topic should be cut");
});

test("missing one day when there is slack: nothing is lost, hours just move later", () => {
  const exams: Exam[] = [{ id: "a", name: "A", date: "2026-12-10" }];
  const topics = [topic("t1", "a", 0.9, 6), topic("t2", "a", 0.5, 6)];
  const day1 = replan(topics, exams, { hoursPerDay: 4 }, "2026-11-30");
  const day2 = replan(topics, exams, { hoursPerDay: 4 }, "2026-12-01");
  assert.equal(day2.overall, "on-track");
  assert.equal(day2.exams[0].plannedHours, day1.exams[0].plannedHours);
  assert.equal(Math.round(totalScheduled(day2) * 100) / 100, 12);
});

// ---------- not enough time ----------

test("not enough time: keeps best priority per hour, shrinks next, reports the cost", () => {
  const exams: Exam[] = [{ id: "a", name: "A", date: "2026-12-02" }]; // 2 days x 4h = 8h
  const topics = [
    topic("A", "a", 0.9, 4), // density 0.225
    topic("B", "a", 0.2, 4), // density 0.05
    topic("C", "a", 0.5, 2), // density 0.25
  ];
  const p = replan(topics, exams, noBuffer, "2026-11-30");
  const r = p.exams[0];
  assert.equal(r.status, "at-risk");
  assert.deepEqual(r.droppedTopicIds, []);
  assert.deepEqual(r.shrunkTopicIds, ["B"]); // 4h -> 2h quick revision
  assert.equal(r.plannedHours, 8);
  assert.equal(r.marksAtRiskPct, 5); // 0.2 * 0.4 / 1.6
  const kinds = p.days.flatMap((d) => d.blocks).filter((b) => b.topicId === "B").map((b) => b.kind);
  assert.deepEqual(kinds, ["quick-revision"]);
});

test("not enough time: when even a quick block does not fit, the topic is dropped", () => {
  const exams: Exam[] = [{ id: "a", name: "A", date: "2026-12-02" }];
  const topics = [topic("A", "a", 0.9, 4), topic("B", "a", 0.2, 4), topic("C", "a", 0.5, 2)];
  const p = replan(topics, exams, { hoursPerDay: 3, bufferPct: 0 }, "2026-11-30"); // 6h
  const r = p.exams[0];
  assert.deepEqual(r.droppedTopicIds, ["B"]);
  assert.equal(r.marksAtRiskPct, 12.5); // 0.2 / 1.6
  assert.ok(!p.days.flatMap((d) => d.blocks).some((b) => b.topicId === "B"));
});

// ---------- edge cases ----------

test("exams that are today or already over are ignored", () => {
  const exams: Exam[] = [
    { id: "x", name: "today", date: "2026-11-30" },
    { id: "y", name: "past", date: "2026-11-20" },
  ];
  const p = replan([topic("t", "x", 1, 3)], exams, noBuffer, "2026-11-30");
  assert.deepEqual(p.exams, []);
  assert.deepEqual(p.days, []);
  assert.equal(p.overall, "on-track");
});

test("exam tomorrow: only today is available", () => {
  const exams: Exam[] = [{ id: "a", name: "A", date: "2026-12-01" }];
  const topics = [topic("t1", "a", 0.9, 3), topic("t2", "a", 0.4, 3)];
  const p = replan(topics, exams, noBuffer, "2026-11-30");
  assert.equal(p.days.length, 1);
  assert.equal(p.days[0].plannedHours, 4);
  assert.equal(p.exams[0].status, "at-risk");
});

test("leftover time becomes a shorter revision block instead of being wasted", () => {
  const exams: Exam[] = [{ id: "a", name: "A", date: "2026-12-01" }]; // 4h today
  const topics = [topic("t1", "a", 0.9, 3), topic("t2", "a", 0.4, 3)];
  const p = replan(topics, exams, noBuffer, "2026-11-30");
  const r = p.exams[0];
  assert.deepEqual(r.shrunkTopicIds, ["t2"]);
  assert.deepEqual(r.droppedTopicIds, []);
  assert.equal(r.plannedHours, 4); // the whole day is used
  // a shorter-than-planned block loses more than a full quick-revision block would
  assert.ok(r.marksAtRiskPct > (0.4 * 0.4 * 100) / 1.3);
});

test("off days get no study hours and shrink capacity", () => {
  const exams: Exam[] = [{ id: "a", name: "A", date: "2026-12-04" }];
  const topics = [topic("t1", "a", 0.9, 4), topic("t2", "a", 0.5, 4)];
  const p = replan(topics, exams, { hoursPerDay: 4, bufferPct: 0, offDays: ["2026-12-01", "2026-12-02"] }, "2026-11-30");
  const off = p.days.filter((d) => d.offDay).map((d) => d.date);
  assert.deepEqual(off, ["2026-12-01", "2026-12-02"]);
  for (const d of p.days.filter((d) => d.offDay)) assert.equal(d.blocks.length, 0);
  assert.equal(p.exams[0].usableHoursBeforeExam, 8); // only 2 live days
});

test("hoursByDate overrides the daily default", () => {
  const exams: Exam[] = [{ id: "a", name: "A", date: "2026-12-03" }];
  const p = replan([topic("t", "a", 1, 2)], exams, { hoursPerDay: 2, bufferPct: 0, hoursByDate: { "2026-12-01": 6 } }, "2026-11-30");
  assert.equal(p.exams[0].usableHoursBeforeExam, 10);
});

test("topics already finished produce no blocks", () => {
  const exams: Exam[] = [{ id: "a", name: "A", date: "2026-12-10" }];
  const topics = [topic("done", "a", 0.9, 4, { doneHours: 4 }), topic("todo", "a", 0.5, 3)];
  const p = replan(topics, exams, noBuffer, "2026-11-30");
  const ids = new Set(p.days.flatMap((d) => d.blocks).map((b) => b.topicId));
  assert.deepEqual([...ids], ["todo"]);
  assert.equal(p.exams[0].demandHours, 3);
});

test("partial progress counts", () => {
  const exams: Exam[] = [{ id: "a", name: "A", date: "2026-12-10" }];
  const p = replan([topic("t", "a", 0.9, 4, { doneHours: 1.5 })], exams, noBuffer, "2026-11-30");
  assert.equal(p.exams[0].demandHours, 2.5);
});

// ---------- several exams ----------

test("nearest exam is scheduled first, and no day exceeds its hours", () => {
  const p = replan(sampleTopics, sampleExams, sampleSettings, "2026-11-30");
  for (const d of p.days) assert.ok(d.plannedHours <= d.availableHours + 1e-9);
  const firstOs = p.days.findIndex((d) => d.blocks.some((b) => b.examId === "os"));
  const lastCoa = p.days.map((d) => d.blocks.some((b) => b.examId === "coa")).lastIndexOf(true);
  assert.ok(firstOs >= lastCoa - 0, "OS work should not start before the nearer exam is covered");
  // nothing is scheduled on or after an exam's own date
  const coaDate = sampleExams[0].date;
  for (const d of p.days) {
    if (d.date >= coaDate) assert.ok(!d.blocks.some((b) => b.examId === "coa"));
  }
});

test("a far exam cannot use hours the near exam needs", () => {
  const exams: Exam[] = [
    { id: "near", name: "near", date: "2026-12-02" }, // 8h available
    { id: "far", name: "far", date: "2026-12-12" },
  ];
  const topics = [topic("n1", "near", 0.9, 6), topic("f1", "far", 0.9, 6)];
  const p = replan(topics, exams, noBuffer, "2026-11-30");
  const near = p.exams.find((e) => e.examId === "near")!;
  const far = p.exams.find((e) => e.examId === "far")!;
  assert.equal(near.status, "on-track");
  assert.equal(far.status, "on-track");
  assert.equal(near.plannedHours, 6);
  assert.equal(far.plannedHours, 6);
});

test("highest priority topic is scheduled first within a day", () => {
  const exams: Exam[] = [{ id: "a", name: "A", date: "2026-12-10" }];
  const topics = [topic("low", "a", 0.2, 2), topic("high", "a", 0.95, 2), topic("mid", "a", 0.6, 2)];
  const p = replan(topics, exams, noBuffer, "2026-11-30");
  assert.deepEqual(p.days[0].blocks.map((b) => b.topicId), ["high", "mid"]);
});

// ---------- mastery ----------

test("mastery scales remaining hours", () => {
  const base = topic("t", "a", 0.5, 4);
  assert.equal(remainingHours(base), 4); // untested
  assert.equal(remainingHours({ ...base, mastery: 0.5 }), 4);
  assert.equal(remainingHours({ ...base, mastery: 1 }), 2);
  assert.equal(remainingHours({ ...base, mastery: 0 }), 6);
  assert.equal(remainingHours({ ...base, mastery: 1, doneHours: 4 }), 0);
});

// ---------- purity ----------

test("replan does not mutate its inputs and is deterministic", () => {
  const freeze = <T,>(x: T): T => {
    Object.freeze(x);
    if (x && typeof x === "object") Object.values(x as object).forEach((v) => freeze(v));
    return x;
  };
  const topics = freeze(structuredClone(sampleTopics));
  const exams = freeze(structuredClone(sampleExams));
  const settings = freeze(structuredClone(sampleSettings));
  const a = replan(topics, exams, settings, "2026-12-05");
  const b = replan(topics, exams, settings, "2026-12-05");
  assert.deepEqual(a, b);
});

test("everything the engine keeps is actually scheduled", () => {
  for (const today of ["2026-11-30", "2026-12-04", "2026-12-08", "2026-12-12"]) {
    const p = replan(sampleTopics, sampleExams, sampleSettings, today);
    const planned = p.exams.reduce((s, e) => s + e.plannedHours, 0);
    assert.ok(Math.abs(planned - totalScheduled(p)) < 0.05, `mismatch on ${today}: ${planned} vs ${totalScheduled(p)}`);
  }
});
