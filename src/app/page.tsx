"use client";

import { useRouter } from "next/navigation";
import { useMemo } from "react";
import { ExamOutlook, type ExamOutlookItem } from "@/components/ExamOutlook";
import { Icon } from "@/components/Icon";
import { NextExamCard } from "@/components/NextExamCard";
import { usePlanner } from "@/components/PlannerProvider";
import { ProgressCard } from "@/components/ProgressCard";
import { ReplanBanner } from "@/components/ReplanBanner";
import { StatusCard } from "@/components/StatusCard";
import { StudyBlock, type SubjectColor } from "@/components/StudyBlock";
import {
  TradeOffCheck,
  type CutRowItem,
  type MarksRiskItem,
} from "@/components/TradeOffCheck";
import {
  computeBlockTimes,
  formatDuration,
  formatHeroDate,
  formatHours,
  formatHoursNumber,
  formatShortDate,
  getCheckedOffHours,
  getExamBudgets,
  getExamCode,
} from "@/lib/dayState";
import { remainingHours } from "@/lib/replan";

const SUBJECT_COLORS: SubjectColor[] = ["lime", "violet", "cyan", "pink"];

function getImpactLabel(priority: number): string {
  if (priority >= 0.8) return "High impact";
  if (priority >= 0.5) return "Medium impact";
  return "Low impact";
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export default function HomePage() {
  const router = useRouter();
  const {
    hydrated,
    state,
    today,
    plan,
    hasData,
    setOpenAddExam,
    loadSample,
    toggleCheckIn,
    simulateMissingDays,
    resetDemo,
    dismissBanner,
  } = usePlanner();

  const examsById = useMemo(
    () => new Map(state.exams.map((e, i) => [e.id, { exam: e, index: i }])),
    [state.exams]
  );
  const topicsById = useMemo(
    () => new Map(state.topics.map((t) => [t.id, t])),
    [state.topics]
  );

  if (!hydrated) return null;

  if (!hasData) {
    return (
      <section className="panel">
        <p className="eyebrow">GET STARTED</p>
        <h1>Nothing planned yet.</h1>
        <p className="hero-copy">
          Load a sample subject to see how Clutch works, or add your own exams.
        </p>
        <div className="check-actions" style={{ marginTop: 22, gap: 10 }}>
          <button type="button" className="demo-button" onClick={loadSample}>
            Load sample subject
          </button>
          <button
            type="button"
            className="setup-button"
            onClick={() => {
              setOpenAddExam(true);
              router.push("/exams");
            }}
          >
            Set up my own
          </button>
        </div>
      </section>
    );
  }

  const todayPlan = plan.days[0];
  const todayBlocks = todayPlan?.blocks ?? [];
  const blockTimes = computeBlockTimes(
    todayBlocks,
    state.settings.startTime,
    state.settings.breakMinutes
  );

  const firstName = state.profile.name?.trim().split(/\s+/)[0];
  const greeting = getGreeting();
  const greetingHeading = firstName
    ? `${greeting}, ${firstName}.`
    : `${greeting}.`;

  let heroHeading = greetingHeading;
  let heroCopy = "Nothing planned today.";
  if (todayBlocks.length > 0) {
    if (plan.overall === "at-risk") {
      heroHeading = "Still recoverable.";
      heroCopy = "The easy plan is gone. Here’s the smartest one left.";
    } else if (plan.overall === "tight") {
      const countLabel =
        todayBlocks.length === 1
          ? "1 block today."
          : `${todayBlocks.length} blocks today.`;
      heroCopy = `${countLabel} Slack is nearly gone, so every block counts.`;
    } else {
      const countLabel =
        todayBlocks.length === 1
          ? "1 focused block today."
          : `${todayBlocks.length} focused blocks today.`;
      heroCopy = `${countLabel} Finish these and you stay ahead.`;
    }
  }

  const furthestExam = plan.exams[plan.exams.length - 1];
  const available = furthestExam?.usableHoursBeforeExam ?? 0;
  const needed = plan.exams.reduce((s, e) => s + e.demandHours, 0);
  const bufferPct = Math.round(state.settings.bufferPct * 100);

  const totalTodayHours = todayBlocks.reduce((s, b) => s + b.hours, 0);
  const checkedOffHours = getCheckedOffHours(state.checkInLog, today);
  const dailyPercent =
    totalTodayHours > 0
      ? Math.round((checkedOffHours / totalTodayHours) * 100)
      : 0;

  const nearestExamReport = plan.exams[0];
  const nearestExam = nearestExamReport
    ? examsById.get(nearestExamReport.examId)?.exam
    : undefined;

  const budgets = getExamBudgets(plan.exams);
  const examOutlookItems: ExamOutlookItem[] = plan.exams.map((report) => {
    const entry = examsById.get(report.examId);
    const examName = entry?.exam.name ?? report.examId;
    const examDate = entry?.exam.date ?? today;
    const color = SUBJECT_COLORS[(entry?.index ?? 0) % SUBJECT_COLORS.length];
    const topicsLeft = state.topics.filter(
      (t) => t.examId === report.examId && remainingHours(t) > 0
    ).length;
    const budget = budgets.get(report.examId) ?? 0;
    const barPct =
      budget > 0 ? Math.min(100, (report.demandHours / budget) * 100) : 100;

    return {
      id: report.examId,
      code: getExamCode(examName),
      name: examName,
      subtitle: `${formatShortDate(examDate)} · ${topicsLeft} ${topicsLeft === 1 ? "topic" : "topics"} left`,
      status: report.status,
      color,
      barPct,
      neededLabel: `${formatHours(report.demandHours)} needed`,
      usableLabel: `${formatHours(budget)} usable`,
    };
  });

  const keptHoursByTopic = new Map<string, number>();
  for (const d of plan.days) {
    for (const b of d.blocks) {
      keptHoursByTopic.set(
        b.topicId,
        (keptHoursByTopic.get(b.topicId) ?? 0) + b.hours
      );
    }
  }

  const cutCandidates: Array<{ priority: number; row: CutRowItem }> = [];
  const examsWithCuts = plan.exams.filter(
    (e) => e.shrunkTopicIds.length > 0 || e.droppedTopicIds.length > 0
  );

  for (const report of examsWithCuts) {
    for (const tid of report.shrunkTopicIds) {
      const topic = topicsById.get(tid);
      const keptH = keptHoursByTopic.get(tid) ?? 0;
      cutCandidates.push({
        priority: topic?.priority ?? 0,
        row: {
          id: tid,
          name: topic?.name ?? tid,
          detail: `${formatDuration(keptH)} quick review`,
          dropped: false,
        },
      });
    }
    for (const tid of report.droppedTopicIds) {
      const topic = topicsById.get(tid);
      cutCandidates.push({
        priority: topic?.priority ?? 0,
        row: {
          id: tid,
          name: topic?.name ?? tid,
          detail: "Dropped",
          dropped: true,
        },
      });
    }
  }

  cutCandidates.sort((a, b) => b.priority - a.priority);
  const hasCuts = cutCandidates.length > 0;
  const visibleRows = cutCandidates.slice(0, 5).map((c) => c.row);
  const moreCount = Math.max(0, cutCandidates.length - 5);

  const marksRiskRows: MarksRiskItem[] =
    examsWithCuts.length === 1
      ? [
          {
            id: examsWithCuts[0].examId,
            label: "Estimated marks at risk",
            value: `~${formatHoursNumber(examsWithCuts[0].marksAtRiskPct)}%`,
          },
        ]
      : examsWithCuts.map((r) => {
          const examName = examsById.get(r.examId)?.exam.name ?? r.examId;
          return {
            id: r.examId,
            label: `Estimated marks at risk · ${getExamCode(examName)}`,
            value: `~${formatHoursNumber(r.marksAtRiskPct)}%`,
          };
        });

  const banner = state.replanBanner;
  const totalCutCount = cutCandidates.length;
  const bannerMessage = banner
    ? totalCutCount === 0
      ? `${formatHoursNumber(banner.hoursMoved)} hours were moved. Nothing was cut.`
      : `${formatHoursNumber(banner.hoursMoved)} hours were moved. ${totalCutCount} lower-impact ${totalCutCount === 1 ? "topic was" : "topics were"} trimmed.`
    : "";

  return (
    <>
      {banner && (
        <ReplanBanner
          title={`Plan rebuilt after ${banner.missedDays} missed ${banner.missedDays === 1 ? "day" : "days"}`}
          message={bannerMessage}
          onDismiss={dismissBanner}
        />
      )}

      <section className="hero" id="today">
        <div>
          <p className="eyebrow">{formatHeroDate(today)}</p>
          <h1>{heroHeading}</h1>
          <p className="hero-copy">{heroCopy}</p>
        </div>
        <button
          type="button"
          className="demo-button"
          onClick={
            state.dayOffset > 0 ? resetDemo : () => simulateMissingDays(3)
          }
        >
          <Icon name="spark" size={18} />
          {state.dayOffset > 0 ? "Reset demo" : "Miss 3 days — demo"}
        </button>
      </section>

      <section className="overview-grid" aria-label="Plan overview">
        <StatusCard
          status={plan.overall}
          availableLabel={formatHours(available)}
          neededLabel={formatHours(needed)}
          slackLeftLabel={`${bufferPct}% slack protected`}
          slackRightLabel={
            available >= needed
              ? `+${formatHours(available - needed)} clear`
              : `−${formatHours(needed - available)} short`
          }
        />
        <ProgressCard
          percent={dailyPercent}
          checkedOffLabel={`${formatHoursNumber(checkedOffHours)} of ${formatHoursNumber(totalTodayHours)} hours checked off`}
        />
        <NextExamCard
          name={nearestExam?.name ?? "None upcoming"}
          dateLabel={nearestExam ? formatShortDate(nearestExam.date) : "—"}
          daysLeftLabel={
            nearestExamReport
              ? `${nearestExamReport.daysLeft} ${nearestExamReport.daysLeft === 1 ? "day" : "days"} left`
              : "0 days left"
          }
          status={nearestExamReport?.status ?? "on-track"}
        />
      </section>

      <div className="dashboard-grid">
        <section className="schedule-section">
          <div className="section-heading">
            <div>
              <p className="eyebrow">YOUR DAY</p>
              <h2>Study blocks</h2>
            </div>
            <span className="total-time">
              {formatDuration(totalTodayHours)} total
            </span>
          </div>

          <div className="blocks">
            {todayBlocks.map((block, index) => {
              const entry = examsById.get(block.examId);
              const topic = topicsById.get(block.topicId);
              const color =
                SUBJECT_COLORS[(entry?.index ?? 0) % SUBJECT_COLORS.length];
              const priority = topic?.priority ?? 0;
              const checkInEntry = state.checkInLog.find(
                (e) => e.date === today && e.topicId === block.topicId
              );

              return (
                <StudyBlock
                  key={`${block.examId}-${block.topicId}`}
                  time={blockTimes[index]}
                  duration={formatDuration(block.hours)}
                  subject={entry?.exam.name ?? block.examId}
                  topic={topic?.name ?? block.topicId}
                  color={color}
                  weight={`${getImpactLabel(priority)} · ${priority.toFixed(2)}`}
                  isQuickRevision={block.kind === "quick-revision"}
                  status={checkInEntry?.status ?? null}
                  showConnector={index < todayBlocks.length - 1}
                  onCheckIn={(action) =>
                    toggleCheckIn(block.topicId, block.hours, action)
                  }
                />
              );
            })}
          </div>
        </section>

        <aside className="right-rail" id="exams">
          <ExamOutlook
            items={examOutlookItems}
            onAddExam={() => {
              setOpenAddExam(true);
              router.push("/exams");
            }}
          />
          <TradeOffCheck
            hasCuts={hasCuts}
            title={hasCuts ? "What changed" : "Nothing sacrificed"}
            emptyMessage={
              plan.overall === "tight"
                ? "Everything still fits, but the slack is thin."
                : `Everything still fits, including your ${bufferPct}% safety buffer. Keep this pace.`
            }
            rows={visibleRows}
            moreCount={moreCount}
            marksRiskRows={marksRiskRows}
          />
        </aside>
      </div>
    </>
  );
}
