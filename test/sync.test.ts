import { test } from "node:test";
import assert from "node:assert/strict";
import { decideSync, toSyncedState } from "../src/lib/sync";
import { DEFAULT_APP_SETTINGS } from "../src/lib/dayState";
import { EMPTY_STATE, type PlannerState } from "../src/lib/storage";

const baseSynced = toSyncedState(EMPTY_STATE);

test("toSyncedState keeps planner fields and excludes dayOffset and demoBackup", () => {
  const fullState: PlannerState = {
    profile: { name: "Alex" },
    exams: [{ id: "e1", name: "Math", date: "2026-12-20" }],
    topics: [
      {
        id: "t1",
        examId: "e1",
        name: "Calculus",
        priority: 0.9,
        estimatedHours: 4,
        doneHours: 1,
      },
    ],
    settings: { ...DEFAULT_APP_SETTINGS, hoursPerDay: 5 },
    checkInLog: [
      { date: "2026-12-08", topicId: "t1", blockHours: 2, status: "done" },
    ],
    snapshot: null,
    replanBanner: { missedDays: 2, hoursMoved: 8 },
    dayOffset: 3,
    demoBackup: {
      topics: [],
      exams: [],
      settings: DEFAULT_APP_SETTINGS,
      snapshot: null,
      checkInLog: [],
    },
    syncedAt: "2026-12-08T00:00:00.000Z",
    dirty: true,
  };

  const serialized = JSON.parse(
    JSON.stringify(toSyncedState(fullState))
  ) as Record<string, unknown>;

  assert.equal("dayOffset" in serialized, false);
  assert.equal("demoBackup" in serialized, false);
  assert.equal("replanBanner" in serialized, false);
  assert.equal("syncedAt" in serialized, false);
  assert.equal("dirty" in serialized, false);
  assert.deepEqual(Object.keys(serialized).sort(), [
    "checkInLog",
    "exams",
    "profile",
    "settings",
    "snapshot",
    "topics",
  ]);
  assert.deepEqual(serialized.profile, { name: "Alex" });
  assert.equal((serialized.exams as unknown[]).length, 1);
  assert.equal((serialized.topics as unknown[]).length, 1);
  assert.equal((serialized.checkInLog as unknown[]).length, 1);
});

test("decideSync handles missing cloud row", () => {
  assert.equal(
    decideSync({
      cloud: null,
      local: { state: baseSynced, syncedAt: null, dirty: false },
      localHasData: true,
    }),
    "push"
  );

  assert.equal(
    decideSync({
      cloud: null,
      local: { state: baseSynced, syncedAt: null, dirty: false },
      localHasData: false,
    }),
    "none"
  );
});

test("decideSync pulls when cloud row exists and local is empty", () => {
  assert.equal(
    decideSync({
      cloud: { state: baseSynced, updatedAt: "2026-12-08T10:00:00.000Z" },
      local: { state: baseSynced, syncedAt: null, dirty: false },
      localHasData: false,
    }),
    "pull"
  );
});

test("decideSync resolves newer cloud row based on local dirty flag", () => {
  assert.equal(
    decideSync({
      cloud: { state: baseSynced, updatedAt: "2026-12-08T10:05:00.000Z" },
      local: {
        state: baseSynced,
        syncedAt: "2026-12-08T10:00:00.000Z",
        dirty: false,
      },
      localHasData: true,
    }),
    "pull"
  );

  assert.equal(
    decideSync({
      cloud: { state: baseSynced, updatedAt: "2026-12-08T10:05:00.000Z" },
      local: {
        state: baseSynced,
        syncedAt: "2026-12-08T10:00:00.000Z",
        dirty: true,
      },
      localHasData: true,
    }),
    "conflict"
  );

  assert.equal(
    decideSync({
      cloud: { state: baseSynced, updatedAt: "2026-12-08T10:05:00.000Z" },
      local: {
        state: baseSynced,
        syncedAt: null,
        dirty: true,
      },
      localHasData: true,
    }),
    "conflict"
  );
});

test("decideSync resolves non-newer cloud row based on local dirty flag", () => {
  assert.equal(
    decideSync({
      cloud: { state: baseSynced, updatedAt: "2026-12-08T10:00:00.000Z" },
      local: {
        state: baseSynced,
        syncedAt: "2026-12-08T10:00:00.000Z",
        dirty: true,
      },
      localHasData: true,
    }),
    "push"
  );

  assert.equal(
    decideSync({
      cloud: { state: baseSynced, updatedAt: "2026-12-08T10:00:00.000Z" },
      local: {
        state: baseSynced,
        syncedAt: "2026-12-08T10:00:00.000Z",
        dirty: false,
      },
      localHasData: true,
    }),
    "none"
  );
});
