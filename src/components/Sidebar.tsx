"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/Icon";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return "";
}

export function Sidebar({
  name,
  capacityLabel,
  onOpenSetup,
}: {
  name?: string;
  capacityLabel: string;
  onOpenSetup: () => void;
}) {
  const pathname = usePathname();
  const trimmedName = name?.trim() ?? "";

  return (
    <aside className="sidebar">
      <Link className="brand" href="/" aria-label="Clutch home">
        <span className="brand-mark">
          <Icon name="bolt" size={19} />
        </span>
        <span>clutch</span>
      </Link>
      <nav className="side-nav" aria-label="Main navigation">
        <Link className={pathname === "/" ? "active" : ""} href="/">
          <Icon name="target" />
          Today
        </Link>
        <Link className={pathname.startsWith("/plan") ? "active" : ""} href="/plan">
          <Icon name="calendar" />
          Plan
        </Link>
        <Link className={pathname.startsWith("/exams") ? "active" : ""} href="/exams">
          <Icon name="chart" />
          Exams
        </Link>
      </nav>
      <div className="sidebar-bottom">
        <button type="button" onClick={onOpenSetup}>
          <Icon name="settings" />
          Setup
        </button>
        <div className="student">
          {trimmedName ? (
            <>
              <span>{getInitials(trimmedName)}</span>
              <div>
                <strong>{trimmedName}</strong>
                <small>{capacityLabel}</small>
              </div>
            </>
          ) : (
            <div>
              <small>{capacityLabel}</small>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
