"use client";

import Link from "next/link";
import { Icon } from "@/components/Icon";

export function Topbar({
  updatedLabel,
  onOpenSetup,
}: {
  updatedLabel: string;
  onOpenSetup: () => void;
}) {
  return (
    <header className="topbar">
      <Link className="brand mobile-brand" href="/">
        <span className="brand-mark">
          <Icon name="bolt" size={17} />
        </span>
        <span>clutch</span>
      </Link>
      <div className="date-label">
        <span className="live-dot" />
        {updatedLabel}
      </div>
      <button type="button" className="setup-button" onClick={onOpenSetup}>
        <Icon name="settings" size={18} />
        <span>Setup</span>
      </button>
    </header>
  );
}
