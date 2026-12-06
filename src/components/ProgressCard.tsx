import { Icon } from "@/components/Icon";

export function ProgressCard({
  percent,
  checkedOffLabel,
}: {
  percent: number;
  checkedOffLabel: string;
}) {
  return (
    <article className="progress-card">
      <div className="card-heading">
        <span>Today’s progress</span>
        <strong>{percent}%</strong>
      </div>
      <div className="progress-track">
        <span style={{ width: `${percent}%` }} />
      </div>
      <p>
        <Icon name="clock" size={16} /> {checkedOffLabel}
      </p>
    </article>
  );
}
