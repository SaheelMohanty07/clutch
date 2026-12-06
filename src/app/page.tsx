"use client";

import { useRouter } from "next/navigation";
import { useMemo } from "react";
import { ExamOutlook, type ExamOutlookItem } from "@/components/ExamOutlook";
import { Icon } from "@/components/Icon";
import { NextExamCard } from "@/components/NextExamCard";
import { usePlanner } from "@/components/PlannerProvider";
import { ProgressCard } from "@/components/ProgressCard";
import { StatusCard } from "@/components/StatusCard";
import { StudyBlock, type SubjectColor } from "@/components/StudyBlock";
import { TradeOffCheck } from "@/components/TradeOffCheck";
import { remainingHours } from "@/lib/replan";

const SUBJECT_COLORS: SubjectColor[] = ["lime", "violet", "cyan", "pink"];

export default function HomePage() {
  const router = useRouter();
  const {
    hydrated,
    state,
    today,
    plan,
    hasData,
    loadSample,
    checkInBlock,
    simulateMissingDays,
    resetDemo,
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
            onClick={() => router.push("/exams")}
          >
            Set up my own
          </button>
        </div>
      </section>
    );
  }

  const todayBlocks = plan.days[0]?.blocks ?? [];
  const furthestExam = plan.exams[plan.exams.length - 1];
  const available = furthestExam?.usableHoursBeforeExam ?? 0;
  const needed = plan.exams.reduce((s, e) => s + e.demandHours, 0);
  const nearestExamReport = plan.exams[0];
  const nearestExam = nearestExamReport
    ? examsById.get(nearestExamReport.examId)?.exam
    : undefined;

  const examOutlookItems: ExamOutlookItem[] = plan.exams.map((report) => {
    const entry = examsById.get(report.examId);
    const examName = entry?.exam.name ?? report.examId;
    const color = SUBJECT_COLORS[(entry?.index ?? 0) % SUBJECT_COLORS.length];
    const topicsLeft = state.topics.filter(
      (t) => t.examId === report.examId && remainingHours(t) > 0
    ).length;
    const budget = Math.max(0, report.usableHoursBeforeExam);
    const barPct =
      budget > 0 ? Math.min(100, (report.demandHours / budget) * 100) : 100;

    return {
      id: report.examId,
      code: examName.slice(0, 2).toUpperCase(),
      name: examName,
      subtitle: `${entry?.exam.date ?? ""} · ${topicsLeft} topics left`,
      status: report.status,
      color,
      barPct,
      neededLabel: `${report.demandHours}h needed`,
      usableLabel: `${budget}h usable`,
    };
  });

  return (
    <>
      <section className="hero" id="today">
        <div>
          <p className="eyebrow">{today}</p>
          <h1>
            {plan.overall === "at-risk" ? "Still recoverable." : "Good day."}
          </h1>
          <p className="hero-copy">
            {todayBlocks.length === 0
              ? "Nothing planned today."
              : `${todayBlocks.length} focused blocks today.`}
          </p>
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
          availableLabel={`${available}h`}
          neededLabel={`${needed}h`}
          slackLeftLabel="15% slack protected"
          slackRightLabel={
            available >= needed
              ? `+${Math.round((available - needed) * 10) / 10}h clear`
              : `−${Math.round((needed - available) * 10) / 10}h short`
          }
        />
        <ProgressCard percent={0} checkedOffLabel="0 of 0 hours checked off" />
        {nearestExam && nearestExamReport && (
          <NextExamCard
            name={nearestExam.name}
            dateLabel={nearestExam.date}
            daysLeftLabel={`${nearestExamReport.daysLeft} days left`}
            status={nearestExamReport.status}
          />
        )}
      </section>

      <div className="dashboard-grid">
        <section className="schedule-section">
          <div className="section-heading">
            <div>
              <p className="eyebrow">YOUR DAY</p>
              <h2>Study blocks</h2>
            </div>
            <span className="total-time">
              {plan.days[0]?.plannedHours ?? 0}h total
            </span>
          </div>

          <div className="blocks">
            {todayBlocks.map((block, index) => {
              const entry = examsById.get(block.examId);
              const topic = topicsById.get(block.topicId);
              const color =
                SUBJECT_COLORS[(entry?.index ?? 0) % SUBJECT_COLORS.length];

              return (
                <StudyBlock
                  key={`${block.examId}-${block.topicId}`}
                  time="09:00"
                  duration={`${block.hours}h`}
                  subject={entry?.exam.name ?? block.examId}
                  topic={topic?.name ?? block.topicId}
                  color={color}
                  weight={`Priority · ${(topic?.priority ?? 0).toFixed(2)}`}
                  isQuickRevision={block.kind === "quick-revision"}
                  status={null}
                  showConnector={index < todayBlocks.length - 1}
                  onCheckIn={(action) =>
                    checkInBlock(block.topicId, block.hours, action)
                  }
                />
              );
            })}
          </div>
        </section>

        <aside className="right-rail" id="exams">
          <ExamOutlook
            items={examOutlookItems}
            onAddExam={() => router.push("/exams")}
          />
          <TradeOffCheck
            hasCuts={false}
            title="Nothing sacrificed"
            emptyMessage="Everything still fits, including your 15% safety buffer. Keep this pace."
            rows={[]}
            moreCount={0}
            marksRiskRows={[]}
          />
        </aside>
      </div>
    </>
  );
}
