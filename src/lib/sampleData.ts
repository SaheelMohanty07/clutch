import type { Exam, Settings, Topic } from "./replan";

/**
 * Sample data only. Priorities and hours are made up so replan() can be tried
 * before the past-paper analysis exists. Replace with real data later.
 */

export const sampleExams: Exam[] = [
  { id: "coa", name: "Computer Architecture", date: "2026-12-14" },
  { id: "os", name: "Operating Systems", date: "2026-12-20" },
];

export const sampleTopics: Topic[] = [
  // Computer Architecture
  { id: "coa-reg", examId: "coa", name: "Register and stack organization", priority: 0.7, estimatedHours: 3, doneHours: 0 },
  { id: "coa-cycle", examId: "coa", name: "Instruction cycle and micro-operations", priority: 0.85, estimatedHours: 4, doneHours: 0 },
  { id: "coa-alu", examId: "coa", name: "ALU and shift unit design", priority: 0.6, estimatedHours: 4, doneHours: 0 },
  { id: "coa-booth", examId: "coa", name: "Booth's multiplication", priority: 0.8, estimatedHours: 3, doneHours: 0 },
  { id: "coa-cache", examId: "coa", name: "Cache mapping", priority: 0.9, estimatedHours: 5, doneHours: 0 },
  { id: "coa-vm", examId: "coa", name: "Virtual memory and paging", priority: 0.75, estimatedHours: 5, doneHours: 0 },
  { id: "coa-io", examId: "coa", name: "I/O: interrupts, DMA, IOP", priority: 0.7, estimatedHours: 4, doneHours: 0 },
  { id: "coa-mp", examId: "coa", name: "Multiprocessors and cache coherence", priority: 0.5, estimatedHours: 4, doneHours: 0 },

  // Operating Systems
  { id: "os-proc", examId: "os", name: "Processes and threads", priority: 0.7, estimatedHours: 3, doneHours: 0 },
  { id: "os-sched", examId: "os", name: "CPU scheduling", priority: 0.9, estimatedHours: 4, doneHours: 0 },
  { id: "os-sync", examId: "os", name: "Synchronization", priority: 0.85, estimatedHours: 5, doneHours: 0 },
  { id: "os-dead", examId: "os", name: "Deadlocks", priority: 0.75, estimatedHours: 3, doneHours: 0 },
  { id: "os-mem", examId: "os", name: "Memory management", priority: 0.65, estimatedHours: 4, doneHours: 0 },
  { id: "os-fs", examId: "os", name: "File systems", priority: 0.4, estimatedHours: 3, doneHours: 0 },
];

export const sampleSettings: Settings = {
  hoursPerDay: 4,
  offDays: [],
};
