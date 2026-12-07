"use client";

export function ConflictModal({
  busy,
  onUseCloud,
  onUseLocal,
}: {
  busy: boolean;
  onUseCloud: () => void;
  onUseLocal: () => void;
}) {
  return (
    <div className="modal-backdrop" role="presentation">
      <section
        aria-modal="true"
        className="setup-modal"
        role="dialog"
      >
        <div className="modal-head">
          <div>
            <p className="eyebrow">SYNC</p>
            <h2>Choose a plan</h2>
          </div>
        </div>
        <p className="conflict-copy">
          This device and your account both have changes.
        </p>
        <div className="conflict-actions">
          <button
            type="button"
            className="primary-button full"
            disabled={busy}
            onClick={onUseCloud}
          >
            Use account plan
          </button>
          <button
            type="button"
            className="setup-button conflict-secondary"
            disabled={busy}
            onClick={onUseLocal}
          >
            Use this device&apos;s plan
          </button>
        </div>
      </section>
    </div>
  );
}
