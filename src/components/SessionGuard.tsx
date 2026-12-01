"use client";

import { useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";

interface SessionGuardProps {
  allowedRoles: string[];
  children: React.ReactNode;
}

//checks session on mount and when tab gains focus
// and redirects to login if session is invalid or role not allowed
export default function SessionGuard({ allowedRoles, children }: SessionGuardProps) {
  const { data: session, status } = useSession();
  const router = useRouter();

  useEffect(() => {
    //check session validity
    const checkSession = () => {
      if (status === "loading") return;
      
      if (status === "unauthenticated") {
        router.push("/login");
        return;
      }

      if (session?.user?.role && !allowedRoles.includes(session.user.role)) {
        // wrong role,  redirect to appropriate page
        if (session.user.role === "ADMIN") {
          router.push("/admin");
        } else if (session.user.role === "KITCHEN") {
          router.push("/kitchen");
        } else {
          router.push("/login");
        }
      }
    };

    // check on mount
    checkSession();

    // check when tab becomes visible
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        router.refresh();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [session, status, allowedRoles, router]);

  // show nothing while checking
  if (status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-600"></div>
      </div>
    );
  }

  //don't render if not authenticated or wrong role
  if (status === "unauthenticated") {
    return null;
  }

  if (session?.user?.role && !allowedRoles.includes(session.user.role)) {
    return null;
  }

  return <>{children}</>;
}
