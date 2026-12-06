import type { Metadata } from "next";
import { AppShell } from "@/components/AppShell";
import { PlannerProvider } from "@/components/PlannerProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "Clutch",
  description: "Adaptive exam study planner",
  icons: {
    icon: "/favicon.png",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>
        <PlannerProvider>
          <AppShell>{children}</AppShell>
        </PlannerProvider>
      </body>
    </html>
  );
}
