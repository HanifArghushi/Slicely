"use client";

import KitchenHeader from "./KitchenHeader";
import SessionGuard from "@/components/SessionGuard";
import { ErrorBoundary } from "@/components/ui";

export default function KitchenLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <SessionGuard allowedRoles={["KITCHEN", "ADMIN"]}>
      <div className="min-h-screen bg-gray-100">
        <KitchenHeader />
        <main className="max-w-7xl mx-auto px-4 py-6">
          <ErrorBoundary>
            {children}
          </ErrorBoundary>
        </main>
      </div>
    </SessionGuard>
  );
}
