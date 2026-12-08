import { Suspense } from "react";
import Sidebar from "@/components/Sidebar";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto flex max-w-[1600px]">
      {/* Sidebar reads usePathname(); a Suspense boundary lets dynamic
          routes like /verify/[kind]/[...id] prerender around it. */}
      <Suspense fallback={<div className="hidden w-60 shrink-0 md:block" />}>
        <Sidebar />
      </Suspense>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
