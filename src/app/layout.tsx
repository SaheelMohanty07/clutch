import type { Metadata } from "next";
import { BottomNav } from "@/components/BottomNav";
import { PlannerProvider } from "@/components/PlannerProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "Clutch — Adaptive Exam Study Planner",
  description: "Adaptive exam study planner that replans when life happens.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full dark antialiased">
      <body className="min-h-full bg-zinc-950 text-zinc-100 flex flex-col">
        <PlannerProvider>
          <main className="mx-auto w-full max-w-md flex-1 px-4 pt-5 pb-24">
            {children}
          </main>
          <BottomNav />
        </PlannerProvider>
      </body>
    </html>
  );
}
