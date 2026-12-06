import { Icon } from "@/components/Icon";

export type CheckInStatus = "done" | "partial" | "missed";
export type SubjectColor = "lime" | "violet" | "cyan" | "pink";

export function StudyBlock({
  time,
  duration,
  subject,
  topic,
  color,
  weight,
  isQuickRevision,
  status,
  showConnector,
  onCheckIn,
}: {
  time: string;
  duration: string;
  subject: string;
  topic: string;
  color: SubjectColor;
  weight: string;
  isQuickRevision: boolean;
  status: CheckInStatus | null;
  showConnector: boolean;
  onCheckIn: (action: CheckInStatus) => void;
}) {
  return (
    <article className={`study-block ${status ? `is-${status}` : ""}`}>
      <div className="time-column">
        <strong>{time}</strong>
        <span>{duration}</span>
        {showConnector && <i />}
      </div>
      <div className="block-card">
        <div className={`subject-line ${color}`}>
          <span />
          {subject}
        </div>
        <h3>{topic}</h3>
        <div className="block-footer">
          <span className="impact">
            <Icon name="target" size={15} />
            {weight}
            {isQuickRevision && <span className="pill">QUICK REVIEW</span>}
          </span>
          <div className="check-actions">
            {(["done", "partial", "missed"] as const).map((action) => (
              <button
                type="button"
                className={status === action ? "selected" : ""}
                key={action}
                onClick={() => onCheckIn(action)}
              >
                {action === "done" && <Icon name="check" size={14} />}
                {action[0].toUpperCase() + action.slice(1)}
              </button>
            ))}
          </div>
        </div>
      </div>
    </article>
  );
}
