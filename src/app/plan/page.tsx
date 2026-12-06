"use client";

import { useMemo } from "react";
import { usePlanner } from "@/components/PlannerProvider";
import type { SubjectColor } from "@/components/StudyBlock";
import {
  formatHours,
  formatShortDate,
  formatWeekdayShort,
} from "@/lib/dayState";
import type { DayPlan, Exam, ISODate } from "@/lib/replan";

const SUBJECT_COLORS: SubjectColor[] = ["lime", "violet", "cyan", "pink"];

export default function PlanPage() {
  const { hydrated, state, today, plan } = usePlanner();

  const examsById = useMemo(
    () => new Map(state.exams.map((e, i) => [e.id, { exam: e, index: i }])),
    [state.exams]
  );
  const topicsById = useMemo(
    () => new Map(state.topics.map((t) => [t.id, t])),
    [state.topics]
  );

  if (!hydrated) return null;

  const dayMap = new Map<ISODate, DayPlan>();
  for (const day of plan.days) {
    dayMap.set(day.date, day);
  }

  const upcomingExams = state.exams.filter((e) => e.date > today);
  const examsByDate = new Map<ISODate, Array<{ exam: Exam; color: SubjectColor }>>();
  for (const exam of upcomingExams) {
    const entry = examsById.get(exam.id);
    const color = SUBJECT_COLORS[(entry?.index ?? 0) % SUBJECT_COLORS.length];
    const list = examsByDate.get(exam.date) ?? [];
    list.push({ exam, color });
    examsByDate.set(exam.date, list);
  }

  const allDates = [...new Set([...dayMap.keys(), ...examsByDate.keys()])].sort();

  return (
    <>
      <section className="hero">
        <div>
          <p className="eyebrow">PLAN</p>
          <h1>Your plan.</h1>
        </div>
      </section>

      <div className="plan-day-list">
        {allDates.map((date, index) => {
          const day = dayMap.get(date);
          const examsOnDate = examsByDate.get(date) ?? [];
          const isToday = date === today;
          const isOff = day ? day.offDay && examsOnDate.length === 0 : false;
          const showConnector = index < allDates.length - 1;

          return (
            <article
              key={date}
              className={`study-block plan-day ${isToday ? "is-today" : ""} ${isOff ? "is-off" : ""}`.trim()}
            >
              <div className="time-column">
                <strong>{formatWeekdayShort(date)}</strong>
                <span>{formatShortDate(date)}</span>
                {showConnector && <i />}
              </div>

              <div className="block-card">
                {examsOnDate.map(({ exam, color }) => (
                  <div className="plan-day-item" key={exam.id}>
                    <div className="plan-day-item-left">
                      <span
                        className={`subject-dot ${color === "lime" ? "" : color}`.trim()}
                      />
                      <span>{exam.name} exam</span>
                    </div>
                  </div>
                ))}

                {day && day.offDay && examsOnDate.length === 0 ? (
                  <p className="plan-off-text">Off day</p>
                ) : day && day.blocks.length > 0 ? (
                  <>
                    <div className="plan-day-items">
                      {day.blocks.map((block) => {
                        const entry = examsById.get(block.examId);
                        const topic = topicsById.get(block.topicId);
                        const color =
                          SUBJECT_COLORS[
                            (entry?.index ?? 0) % SUBJECT_COLORS.length
                          ];
                        return (
                          <div
                            className="plan-day-item"
                            key={`${block.examId}-${block.topicId}`}
                          >
                            <div className="plan-day-item-left">
                              <span
                                className={`subject-dot ${color === "lime" ? "" : color}`.trim()}
                              />
                              <span>{topic?.name ?? block.topicId}</span>
                            </div>
                            <span className="plan-day-hours">
                              {formatHours(block.hours)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                    <div className="plan-day-footer">
                      <span>{formatHours(day.plannedHours)} total</span>
                    </div>
                  </>
                ) : (
                  examsOnDate.length === 0 && (
                    <p className="plan-off-text">No blocks</p>
                  )
                )}
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}
