"use client";

import { useState } from "react";
import AdminHeader from "./AdminHeader";
import AdminSidebar from "./AdminSidebar";
import SessionGuard from "@/components/SessionGuard";
import { ErrorBoundary } from "@/components/ui";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <SessionGuard allowedRoles={["ADMIN"]}>
      <div className="min-h-screen bg-gray-100">
        <AdminHeader onMenuToggle={() => setSidebarOpen(!sidebarOpen)} />
        <AdminSidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        <main className="p-4 sm:p-6 max-w-7xl mx-auto">
          <ErrorBoundary>
            {children}
          </ErrorBoundary>
        </main>
      </div>
    </SessionGuard>
  );
}
