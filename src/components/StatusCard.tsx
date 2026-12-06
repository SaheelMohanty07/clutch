import type { Status } from "@/lib/replan";

const STATUS_LABEL: Record<Status, string> = {
  "on-track": "ON TRACK",
  tight: "TIGHT",
  "at-risk": "AT RISK",
};

export function StatusCard({
  status,
  availableLabel,
  neededLabel,
  slackLeftLabel,
  slackRightLabel,
}: {
  status: Status;
  availableLabel: string;
  neededLabel: string;
  slackLeftLabel: string;
  slackRightLabel: string;
}) {
  const variantClass =
    status === "at-risk" ? "risk" : status === "tight" ? "tight" : "";

  return (
    <article className={`status-card ${variantClass}`.trim()}>
      <div className="status-top">
        <span className="status-pulse" />
        <span>{STATUS_LABEL[status]}</span>
      </div>
      <div className="status-main">
        <div>
          <strong>{availableLabel}</strong>
          <span>available</span>
        </div>
        <div className="versus">vs</div>
        <div>
          <strong>{neededLabel}</strong>
          <span>needed</span>
        </div>
      </div>
      <div className="slack-line">
        <span>{slackLeftLabel}</span>
        <span>{slackRightLabel}</span>
      </div>
    </article>
  );
}
