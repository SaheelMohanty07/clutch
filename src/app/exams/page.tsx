"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Icon } from "@/components/Icon";
import { usePlanner } from "@/components/PlannerProvider";
import type { SubjectColor } from "@/components/StudyBlock";
import {
  formatHours,
  formatShortDate,
  getExamBudgets,
  getExamCode,
} from "@/lib/dayState";
import { remainingHours, type Status, type Topic } from "@/lib/replan";

const SUBJECT_COLORS: SubjectColor[] = ["lime", "violet", "cyan", "pink"];

const PILL_LABEL: Record<Status, string> = {
  "on-track": "ON TRACK",
  tight: "TIGHT",
  "at-risk": "AT RISK",
};

const PILL_CLASS: Record<Status, string> = {
  "on-track": "pill",
  tight: "pill tight-pill",
  "at-risk": "pill risk-pill",
};

export default function ExamsPage() {
  const {
    hydrated,
    state,
    plan,
    openAddExam,
    setOpenAddExam,
    addExam,
    updateExam,
    deleteExam,
    addTopic,
    updateTopic,
    deleteTopic,
  } = usePlanner();

  const [showAddExamForm, setShowAddExamForm] = useState(openAddExam);
  const [newExamName, setNewExamName] = useState("");
  const [newExamDate, setNewExamDate] = useState("");

  const [editingExamId, setEditingExamId] = useState<string | null>(null);
  const [examDraftName, setExamDraftName] = useState("");
  const [examDraftDate, setExamDraftDate] = useState("");
  const [confirmDeleteExamId, setConfirmDeleteExamId] = useState<string | null>(
    null
  );

  const [addingTopicForExamId, setAddingTopicForExamId] = useState<
    string | null
  >(null);
  const [newTopicName, setNewTopicName] = useState("");
  const [newTopicPriority, setNewTopicPriority] = useState("0.7");
  const [newTopicHours, setNewTopicHours] = useState("3");

  const [editingTopicId, setEditingTopicId] = useState<string | null>(null);
  const [topicDraftName, setTopicDraftName] = useState("");
  const [topicDraftPriority, setTopicDraftPriority] = useState("0.7");
  const [topicDraftHours, setTopicDraftHours] = useState("3");

  useEffect(() => {
    if (openAddExam) {
      setOpenAddExam(false);
    }
  }, [openAddExam, setOpenAddExam]);

  const reportByExamId = useMemo(
    () => new Map(plan.exams.map((r) => [r.examId, r])),
    [plan.exams]
  );

  const budgets = useMemo(() => getExamBudgets(plan.exams), [plan.exams]);

  const shrunkSet = useMemo(() => {
    const s = new Set<string>();
    for (const r of plan.exams) {
      for (const id of r.shrunkTopicIds) s.add(id);
    }
    return s;
  }, [plan.exams]);

  const droppedSet = useMemo(() => {
    const s = new Set<string>();
    for (const r of plan.exams) {
      for (const id of r.droppedTopicIds) s.add(id);
    }
    return s;
  }, [plan.exams]);

  if (!hydrated) return null;

  function handleCreateExam(e: FormEvent) {
    e.preventDefault();
    if (!newExamName.trim() || !newExamDate) return;
    addExam(newExamName, newExamDate);
    setNewExamName("");
    setNewExamDate("");
    setShowAddExamForm(false);
  }

  function startEditExam(id: string, name: string, date: string) {
    setEditingExamId(id);
    setExamDraftName(name);
    setExamDraftDate(date);
    setConfirmDeleteExamId(null);
  }

  function handleSaveExam(e: FormEvent, id: string) {
    e.preventDefault();
    if (!examDraftName.trim() || !examDraftDate) return;
    updateExam(id, { name: examDraftName, date: examDraftDate });
    setEditingExamId(null);
  }

  function startAddTopic(examId: string) {
    setAddingTopicForExamId(examId);
    setNewTopicName("");
    setNewTopicPriority("0.7");
    setNewTopicHours("3");
    setEditingTopicId(null);
  }

  function handleCreateTopic(e: FormEvent, examId: string) {
    e.preventDefault();
    const p = parseFloat(newTopicPriority);
    const h = parseFloat(newTopicHours);
    if (
      !newTopicName.trim() ||
      !Number.isFinite(p) ||
      p < 0 ||
      p > 1 ||
      !Number.isFinite(h) ||
      h <= 0
    ) {
      return;
    }
    addTopic({
      examId,
      name: newTopicName.trim(),
      priority: p,
      estimatedHours: h,
    });
    setAddingTopicForExamId(null);
  }

  function startEditTopic(topic: Topic) {
    setEditingTopicId(topic.id);
    setTopicDraftName(topic.name);
    setTopicDraftPriority(String(topic.priority));
    setTopicDraftHours(String(topic.estimatedHours));
    setAddingTopicForExamId(null);
  }

  function handleSaveTopic(e: FormEvent, topicId: string) {
    e.preventDefault();
    const p = parseFloat(topicDraftPriority);
    const h = parseFloat(topicDraftHours);
    if (
      !topicDraftName.trim() ||
      !Number.isFinite(p) ||
      p < 0 ||
      p > 1 ||
      !Number.isFinite(h) ||
      h <= 0
    ) {
      return;
    }
    updateTopic(topicId, {
      name: topicDraftName.trim(),
      priority: p,
      estimatedHours: h,
    });
    setEditingTopicId(null);
  }

  return (
    <>
      <section className="hero">
        <div>
          <p className="eyebrow">EXAMS</p>
          <h1>Your exams.</h1>
        </div>
        <button
          type="button"
          className="primary-button"
          onClick={() => setShowAddExamForm((v) => !v)}
        >
          <Icon name="plus" size={18} />
          Add exam
        </button>
      </section>

      {showAddExamForm && (
        <form className="panel inline-form" onSubmit={handleCreateExam}>
          <div className="inline-form-grid two">
            <label className="field-label">
              Exam name
              <input
                type="text"
                className="field-input"
                value={newExamName}
                onChange={(e) => setNewExamName(e.target.value)}
                required
              />
            </label>
            <label className="field-label">
              Date
              <input
                type="date"
                className="field-input"
                value={newExamDate}
                onChange={(e) => setNewExamDate(e.target.value)}
                required
              />
            </label>
          </div>
          <div className="inline-form-actions">
            <button
              type="button"
              className="setup-button"
              onClick={() => setShowAddExamForm(false)}
            >
              Cancel
            </button>
            <button type="submit" className="primary-button">
              Save exam
            </button>
          </div>
        </form>
      )}

      <div className="page-stack">
        {state.exams.map((exam, examIndex) => {
          const color = SUBJECT_COLORS[examIndex % SUBJECT_COLORS.length];
          const bgClass = `${color}-bg`;
          const trackClass =
            color === "lime" ? "mini-track" : `mini-track ${color}-track`;

          const report = reportByExamId.get(exam.id);
          const examTopics = state.topics.filter((t) => t.examId === exam.id);
          const topicsLeft = examTopics.filter(
            (t) => remainingHours(t) > 0
          ).length;
          const demand =
            report?.demandHours ??
            examTopics.reduce((s, t) => s + remainingHours(t), 0);
          const usable = budgets.get(exam.id) ?? 0;
          const barPct =
            usable > 0 ? Math.min(100, (demand / usable) * 100) : 100;
          const status = report?.status ?? "on-track";

          return (
            <section className="panel exam-panel-card" key={exam.id}>
              <div className="exam-panel-head">
                <div className="exam-item-top">
                  <span className={`subject-code ${bgClass}`}>
                    {getExamCode(exam.name)}
                  </span>
                  <div>
                    <strong>{exam.name}</strong>
                    <small>
                      {formatShortDate(exam.date)} · {topicsLeft}{" "}
                      {topicsLeft === 1 ? "topic" : "topics"} left
                    </small>
                  </div>
                  <span className={PILL_CLASS[status]}>
                    {PILL_LABEL[status]}
                  </span>
                </div>

                <div className="exam-actions">
                  <button
                    type="button"
                    className="icon-button"
                    aria-label={`Edit ${exam.name}`}
                    onClick={() => startEditExam(exam.id, exam.name, exam.date)}
                  >
                    <Icon name="pencil" size={16} />
                  </button>
                  {confirmDeleteExamId === exam.id ? (
                    <>
                      <button
                        type="button"
                        className="danger-button"
                        onClick={() => {
                          deleteExam(exam.id);
                          setConfirmDeleteExamId(null);
                        }}
                      >
                        Delete
                      </button>
                      <button
                        type="button"
                        className="setup-button"
                        onClick={() => setConfirmDeleteExamId(null)}
                      >
                        Cancel
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      className="icon-button"
                      aria-label={`Delete ${exam.name}`}
                      onClick={() => setConfirmDeleteExamId(exam.id)}
                    >
                      <Icon name="trash" size={16} />
                    </button>
                  )}
                </div>
              </div>

              {editingExamId === exam.id && (
                <form
                  className="inline-form"
                  onSubmit={(e) => handleSaveExam(e, exam.id)}
                >
                  <div className="inline-form-grid two">
                    <label className="field-label">
                      Exam name
                      <input
                        type="text"
                        className="field-input"
                        value={examDraftName}
                        onChange={(e) => setExamDraftName(e.target.value)}
                        required
                      />
                    </label>
                    <label className="field-label">
                      Date
                      <input
                        type="date"
                        className="field-input"
                        value={examDraftDate}
                        onChange={(e) => setExamDraftDate(e.target.value)}
                        required
                      />
                    </label>
                  </div>
                  <div className="inline-form-actions">
                    <button
                      type="button"
                      className="setup-button"
                      onClick={() => setEditingExamId(null)}
                    >
                      Cancel
                    </button>
                    <button type="submit" className="primary-button">
                      Save
                    </button>
                  </div>
                </form>
              )}

              <div className={trackClass}>
                <span style={{ width: `${barPct}%` }} />
              </div>
              <div className="track-labels">
                <span>{formatHours(demand)} needed</span>
                <span>{formatHours(usable)} usable</span>
              </div>

              <div className="topic-list">
                {examTopics.map((topic) => {
                  const isEditing = editingTopicId === topic.id;
                  const isShrunk = shrunkSet.has(topic.id);
                  const isDropped = droppedSet.has(topic.id);

                  if (isEditing) {
                    return (
                      <form
                        className="inline-form"
                        key={topic.id}
                        onSubmit={(e) => handleSaveTopic(e, topic.id)}
                      >
                        <div className="inline-form-grid">
                          <label className="field-label">
                            Topic
                            <input
                              type="text"
                              className="field-input"
                              value={topicDraftName}
                              onChange={(e) =>
                                setTopicDraftName(e.target.value)
                              }
                              required
                            />
                          </label>
                          <label className="field-label">
                            Priority (0–1)
                            <input
                              type="number"
                              min="0"
                              max="1"
                              step="0.05"
                              className="field-input"
                              value={topicDraftPriority}
                              onChange={(e) =>
                                setTopicDraftPriority(e.target.value)
                              }
                              required
                            />
                          </label>
                          <label className="field-label">
                            Estimated hours
                            <input
                              type="number"
                              min="0.5"
                              max="50"
                              step="0.5"
                              className="field-input"
                              value={topicDraftHours}
                              onChange={(e) =>
                                setTopicDraftHours(e.target.value)
                              }
                              required
                            />
                          </label>
                        </div>
                        <div className="inline-form-actions">
                          <button
                            type="button"
                            className="danger-button"
                            onClick={() => {
                              deleteTopic(topic.id);
                              setEditingTopicId(null);
                            }}
                          >
                            <Icon name="trash" size={14} />
                            Delete
                          </button>
                          <button
                            type="button"
                            className="setup-button"
                            onClick={() => setEditingTopicId(null)}
                          >
                            Cancel
                          </button>
                          <button type="submit" className="primary-button">
                            Save
                          </button>
                        </div>
                      </form>
                    );
                  }

                  return (
                    <button
                      type="button"
                      className="topic-row"
                      key={topic.id}
                      onClick={() => startEditTopic(topic)}
                    >
                      <div className="topic-row-main">
                        <strong>{topic.name}</strong>
                        <small>
                          {formatHours(topic.doneHours)} of{" "}
                          {formatHours(topic.estimatedHours)} ·{" "}
                          {topic.priority.toFixed(2)}
                        </small>
                      </div>
                      <div className="topic-row-right">
                        {isShrunk && (
                          <span className="pill tight-pill">Quick review</span>
                        )}
                        {isDropped && (
                          <span className="pill risk-pill">Dropped</span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {addingTopicForExamId === exam.id ? (
                <form
                  className="inline-form"
                  onSubmit={(e) => handleCreateTopic(e, exam.id)}
                >
                  <div className="inline-form-grid">
                    <label className="field-label">
                      Topic
                      <input
                        type="text"
                        className="field-input"
                        value={newTopicName}
                        onChange={(e) => setNewTopicName(e.target.value)}
                        required
                      />
                    </label>
                    <label className="field-label">
                      Priority (0–1)
                      <input
                        type="number"
                        min="0"
                        max="1"
                        step="0.05"
                        className="field-input"
                        value={newTopicPriority}
                        onChange={(e) => setNewTopicPriority(e.target.value)}
                        required
                      />
                    </label>
                    <label className="field-label">
                      Estimated hours
                      <input
                        type="number"
                        min="0.5"
                        max="50"
                        step="0.5"
                        className="field-input"
                        value={newTopicHours}
                        onChange={(e) => setNewTopicHours(e.target.value)}
                        required
                      />
                    </label>
                  </div>
                  <div className="inline-form-actions">
                    <button
                      type="button"
                      className="setup-button"
                      onClick={() => setAddingTopicForExamId(null)}
                    >
                      Cancel
                    </button>
                    <button type="submit" className="primary-button">
                      Add topic
                    </button>
                  </div>
                </form>
              ) : (
                <div className="topic-add-wrap">
                  <button
                    type="button"
                    className="setup-button"
                    onClick={() => startAddTopic(exam.id)}
                  >
                    <Icon name="plus" size={16} />
                    <span>Add topic</span>
                  </button>
                </div>
              )}
            </section>
          );
        })}
      </div>
    </>
  );
}
