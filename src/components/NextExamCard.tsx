import { Icon } from "@/components/Icon";
import type { Status } from "@/lib/replan";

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

export function NextExamCard({
  name,
  dateLabel,
  daysLeftLabel,
  status,
}: {
  name: string;
  dateLabel: string;
  daysLeftLabel: string;
  status: Status;
}) {
  return (
    <article className="next-exam-card">
      <div className="card-heading">
        <span>Next exam</span>
        <span className={PILL_CLASS[status]}>{PILL_LABEL[status]}</span>
      </div>
      <strong>{name}</strong>
      <div className="exam-meta">
        <span>
          <Icon name="calendar" size={15} /> {dateLabel}
        </span>
        <span className="days-left">{daysLeftLabel}</span>
      </div>
    </article>
  );
}
