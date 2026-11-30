"use client";

import { useState, type FormEvent } from "react";
import type { Exam, Topic } from "@/lib/replan";

interface TopicDraft {
  name: string;
  examId: string;
  priority: number;
  estimatedHours: number;
}

export function SetupTopics({
  exams,
  topics,
  onAddTopic,
  onUpdateTopic,
  onDeleteTopic,
}: {
  exams: Exam[];
  topics: Topic[];
  onAddTopic: (input: Omit<Topic, "id" | "doneHours">) => void;
  onUpdateTopic: (id: string, patch: Partial<Omit<Topic, "id">>) => void;
  onDeleteTopic: (id: string) => void;
}) {
  const [name, setName] = useState("");
  const [selectedExamId, setSelectedExamId] = useState("");
  const [priority, setPriority] = useState(0.7);
  const [estimatedHours, setEstimatedHours] = useState("3");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<TopicDraft | null>(null);

  const effectiveExamId = exams.some((e) => e.id === selectedExamId)
    ? selectedExamId
    : (exams[0]?.id ?? "");

  const examsById = new Map(exams.map((e) => [e.id, e]));

  const handleAdd = (e: FormEvent) => {
    e.preventDefault();
    const hours = parseFloat(estimatedHours);
    if (!name.trim() || !effectiveExamId || !Number.isFinite(hours) || hours <= 0) {
      return;
    }
    onAddTopic({
      name: name.trim(),
      examId: effectiveExamId,
      priority,
      estimatedHours: hours,
    });
    setName("");
    setPriority(0.7);
    setEstimatedHours("3");
  };

  const startEdit = (topic: Topic) => {
    setEditingId(topic.id);
    setEditDraft({
      name: topic.name,
      examId: topic.examId,
      priority: topic.priority,
      estimatedHours: topic.estimatedHours,
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditDraft(null);
  };

  const saveEdit = (e: FormEvent) => {
    e.preventDefault();
    if (!editingId || !editDraft) return;
    const trimmed = editDraft.name.trim();
    if (!trimmed || !editDraft.examId || editDraft.estimatedHours <= 0) return;
    onUpdateTopic(editingId, {
      name: trimmed,
      examId: editDraft.examId,
      priority: editDraft.priority,
      estimatedHours: editDraft.estimatedHours,
    });
    cancelEdit();
  };

  return (
    <section className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4">
      <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">
        Topics
      </h2>

      {topics.length === 0 ? (
        <p className="text-xs text-zinc-400">
          {exams.length === 0
            ? "Add an exam above before creating topics."
            : "No topics yet. Add a topic below."}
        </p>
      ) : (
        <ul className="space-y-2.5">
          {topics.map((topic) => {
            const isEditing = editingId === topic.id && editDraft !== null;
            if (isEditing && editDraft) {
              return (
                <li
                  key={topic.id}
                  className="rounded-xl border border-indigo-500/40 bg-zinc-950 p-3"
                >
                  <form onSubmit={saveEdit} className="space-y-3">
                    <input
                      type="text"
                      value={editDraft.name}
                      onChange={(e) =>
                        setEditDraft({ ...editDraft, name: e.target.value })
                      }
                      className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-indigo-500"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={editDraft.examId}
                        onChange={(e) =>
                          setEditDraft({ ...editDraft, examId: e.target.value })
                        }
                        className="rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-2 text-xs text-zinc-100 outline-none focus:border-indigo-500"
                      >
                        {exams.map((ex) => (
                          <option key={ex.id} value={ex.id}>
                            {ex.name}
                          </option>
                        ))}
                      </select>
                      <input
                        type="number"
                        min={0.5}
                        max={50}
                        step={0.5}
                        value={editDraft.estimatedHours}
                        onChange={(e) => {
                          const v = parseFloat(e.target.value);
                          setEditDraft({
                            ...editDraft,
                            estimatedHours: Number.isFinite(v) ? v : 0,
                          });
                        }}
                        className="rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-2 text-xs text-zinc-100 tabular-nums outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between text-xs text-zinc-300">
                        <span>Priority</span>
                        <span className="font-mono tabular-nums">
                          {editDraft.priority.toFixed(2)}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        value={editDraft.priority}
                        onChange={(e) =>
                          setEditDraft({
                            ...editDraft,
                            priority: parseFloat(e.target.value),
                          })
                        }
                        className="mt-1 w-full accent-indigo-500"
                      />
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="submit"
                        className="flex-1 rounded-lg bg-indigo-500 py-2 text-xs font-semibold text-white hover:bg-indigo-400"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={cancelEdit}
                        className="flex-1 rounded-lg border border-zinc-700 py-2 text-xs text-zinc-300 hover:bg-zinc-800"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                </li>
              );
            }

            const exam = examsById.get(topic.examId);
            return (
              <li
                key={topic.id}
                className="flex items-start justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-950/70 px-3 py-2.5"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-zinc-100">
                    {topic.name}
                  </p>
                  <p className="mt-0.5 text-xs text-zinc-400 tabular-nums">
                    {exam?.name ?? topic.examId} · priority{" "}
                    {topic.priority.toFixed(2)} · {topic.estimatedHours}h
                    {topic.doneHours > 0 ? ` (${topic.doneHours}h done)` : ""}
                  </p>
                </div>
                <div className="flex shrink-0 gap-1.5">
                  <button
                    type="button"
                    onClick={() => startEdit(topic)}
                    className="rounded-lg border border-zinc-800 px-2.5 py-1 text-xs text-zinc-300 transition hover:border-zinc-700 hover:bg-zinc-800"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteTopic(topic.id)}
                    className="rounded-lg border border-zinc-800 px-2.5 py-1 text-xs text-zinc-400 transition hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-300"
                  >
                    Delete
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <form
        onSubmit={handleAdd}
        className="space-y-3 border-t border-zinc-800 pt-3"
      >
        <p className="text-xs font-medium text-zinc-300">Add topic</p>
        <input
          type="text"
          placeholder="Topic name (e.g. Dynamic programming)"
          value={name}
          onChange={(e) => setName(e.target.value)}
          disabled={exams.length === 0}
          className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 outline-none focus:border-indigo-500 disabled:opacity-50"
        />
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label
              htmlFor="topic-exam"
              className="block text-[11px] text-zinc-400"
            >
              Exam
            </label>
            <select
              id="topic-exam"
              value={effectiveExamId}
              onChange={(e) => setSelectedExamId(e.target.value)}
              disabled={exams.length === 0}
              className="mt-1 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-2.5 py-2 text-sm text-zinc-100 outline-none focus:border-indigo-500 disabled:opacity-50"
            >
              {exams.length === 0 ? (
                <option value="">No exams</option>
              ) : (
                exams.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.name}
                  </option>
                ))
              )}
            </select>
          </div>
          <div>
            <label
              htmlFor="topic-hours"
              className="block text-[11px] text-zinc-400"
            >
              Estimated hours
            </label>
            <input
              id="topic-hours"
              type="number"
              min={0.5}
              max={50}
              step={0.5}
              value={estimatedHours}
              onChange={(e) => setEstimatedHours(e.target.value)}
              disabled={exams.length === 0}
              className="mt-1 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 tabular-nums outline-none focus:border-indigo-500 disabled:opacity-50"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between text-xs text-zinc-300">
            <label htmlFor="topic-priority">Priority</label>
            <span className="font-mono text-zinc-200 tabular-nums">
              {priority.toFixed(2)}
            </span>
          </div>
          <input
            id="topic-priority"
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={priority}
            onChange={(e) => setPriority(parseFloat(e.target.value))}
            disabled={exams.length === 0}
            className="mt-1.5 w-full accent-indigo-500"
          />
        </div>

        <button
          type="submit"
          disabled={
            exams.length === 0 ||
            !name.trim() ||
            !effectiveExamId ||
            !(parseFloat(estimatedHours) > 0)
          }
          className="w-full rounded-xl bg-indigo-500 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Add topic
        </button>
      </form>
    </section>
  );
}
