import { Icon } from "@/components/Icon";
import type { Status } from "@/lib/replan";
import type { SubjectColor } from "@/components/StudyBlock";

export interface ExamOutlookItem {
  id: string;
  code: string;
  name: string;
  subtitle: string;
  status: Status;
  color: SubjectColor;
  barPct: number;
  neededLabel: string;
  usableLabel: string;
}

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

export function ExamOutlook({
  items,
  onAddExam,
}: {
  items: ExamOutlookItem[];
  onAddExam: () => void;
}) {
  return (
    <section className="panel exam-panel">
      <div className="section-heading compact">
        <div>
          <p className="eyebrow">THE NUMBERS</p>
          <h2>Exam outlook</h2>
        </div>
        <button
          type="button"
          className="icon-button"
          aria-label="Add exam"
          onClick={onAddExam}
        >
          <Icon name="plus" size={19} />
        </button>
      </div>

      {items.map((item) => {
        const bgClass = `${item.color}-bg`;
        const trackClass =
          item.color === "lime" ? "mini-track" : `mini-track ${item.color}-track`;

        return (
          <div className="exam-item" key={item.id}>
            <div className="exam-item-top">
              <span className={`subject-code ${bgClass}`}>{item.code}</span>
              <div>
                <strong>{item.name}</strong>
                <small>{item.subtitle}</small>
              </div>
              <span className={PILL_CLASS[item.status]}>
                {PILL_LABEL[item.status]}
              </span>
            </div>
            <div className={trackClass}>
              <span style={{ width: `${item.barPct}%` }} />
            </div>
            <div className="track-labels">
              <span>{item.neededLabel}</span>
              <span>{item.usableLabel}</span>
            </div>
          </div>
        );
      })}
    </section>
  );
}
