import type { AppSettings, CheckInEntry, DaySnapshot, Profile } from "@/lib/dayState";
import type { Exam, Topic } from "@/lib/replan";

export interface SyncedPlannerState {
  profile: Profile;
  topics: Topic[];
  exams: Exam[];
  settings: AppSettings;
  checkInLog: CheckInEntry[];
  snapshot: DaySnapshot | null;
}

export interface CloudRow {
  state: SyncedPlannerState;
  updatedAt: string;
}

export type SyncDecision = "none" | "push" | "pull" | "conflict";

export interface DecideSyncInput {
  cloud: CloudRow | null;
  local: {
    state: SyncedPlannerState;
    syncedAt: string | null;
    dirty: boolean;
  };
  localHasData: boolean;
}

/**
 * Extract only the cloud-synced fields, excluding device-local state
 * (dayOffset, demoBackup, syncedAt, dirty, replanBanner).
 */
export function toSyncedState(input: SyncedPlannerState): SyncedPlannerState {
  return {
    profile: input.profile.name ? { name: input.profile.name } : {},
    topics: input.topics.map((t) => ({ ...t })),
    exams: input.exams.map((e) => ({ ...e })),
    settings: {
      hoursPerDay: input.settings.hoursPerDay,
      bufferPct: input.settings.bufferPct,
      offWeekdays: [...input.settings.offWeekdays],
      offDates: [...input.settings.offDates],
      startTime: input.settings.startTime,
      breakMinutes: input.settings.breakMinutes,
    },
    checkInLog: input.checkInLog.map((c) => ({ ...c })),
    snapshot: input.snapshot
      ? {
          date: input.snapshot.date,
          plan: input.snapshot.plan,
          loggedAt: input.snapshot.loggedAt,
        }
      : null,
  };
}

function isCloudNewer(cloudUpdatedAt: string, syncedAt: string | null): boolean {
  if (!syncedAt) return true;
  const cloudMs = Date.parse(cloudUpdatedAt);
  const syncedMs = Date.parse(syncedAt);
  if (Number.isFinite(cloudMs) && Number.isFinite(syncedMs)) {
    return cloudMs > syncedMs;
  }
  return cloudUpdatedAt !== syncedAt;
}

export function decideSync({
  cloud,
  local,
  localHasData,
}: DecideSyncInput): SyncDecision {
  if (!cloud) {
    return localHasData ? "push" : "none";
  }

  if (!localHasData) {
    return "pull";
  }

  if (isCloudNewer(cloud.updatedAt, local.syncedAt)) {
    return local.dirty ? "conflict" : "pull";
  }

  return local.dirty ? "push" : "none";
}
