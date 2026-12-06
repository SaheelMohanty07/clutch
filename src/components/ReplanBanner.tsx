import { Icon } from "@/components/Icon";

export function ReplanBanner({
  title,
  message,
  onDismiss,
}: {
  title: string;
  message: string;
  onDismiss: () => void;
}) {
  return (
    <div className="replan-banner">
      <span className="banner-icon">
        <Icon name="rotate" />
      </span>
      <div>
        <strong>{title}</strong>
        <p>{message}</p>
      </div>
      <button type="button" onClick={onDismiss} aria-label="Dismiss">
        <Icon name="close" size={18} />
      </button>
    </div>
  );
}
