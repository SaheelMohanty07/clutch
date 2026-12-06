"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/Icon";

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className="bottom-nav" aria-label="Mobile navigation">
      <Link className={pathname === "/" ? "active" : ""} href="/">
        <Icon name="target" size={21} />
        <span>Today</span>
      </Link>
      <Link className={pathname.startsWith("/plan") ? "active" : ""} href="/plan">
        <Icon name="calendar" size={21} />
        <span>Plan</span>
      </Link>
      <Link className={pathname.startsWith("/exams") ? "active" : ""} href="/exams">
        <Icon name="chart" size={21} />
        <span>Exams</span>
      </Link>
    </nav>
  );
}
