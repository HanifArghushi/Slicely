"use client";

import { signOut, useSession } from "next-auth/react";
import { Button, AnimatedLogo } from "@/components/ui";
import { useLanguageStore } from "@/store/languageStore";

const translations = {
  fi: { logout: "Kirjaudu ulos" },
  en: { logout: "Log out" },
};

interface AdminHeaderProps {
  onMenuToggle?: () => void;
}

export default function AdminHeader({ onMenuToggle }: AdminHeaderProps) {
  const { data: session } = useSession();
  const { language, setLanguage } = useLanguageStore();
  const t = translations[language];

  return (
    <header className="sticky top-0 z-50 bg-white shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* left side, hamburger + logo */}
          <div className="flex items-center gap-3">
            {/* hamburger menu, always visible */}
            <button
              onClick={onMenuToggle}
              className="p-2 rounded-md text-gray-600 hover:bg-gray-100"
              aria-label="Toggle menu"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            
            {/* Logo */}
            <AnimatedLogo />
          </div>

          {/* Right side controls */}
          <div className="flex items-center gap-2 sm:gap-4">
            {/* Language Switcher */}
            <div className="flex items-center space-x-1">
              <button
                onClick={() => setLanguage("fi")}
                className={`px-2 sm:px-3 py-1 rounded-md text-sm font-medium transition-colors ${
                  language === "fi"
                    ? "bg-red-600 text-white"
                    : "text-gray-600 hover:bg-gray-100"
                }`}
              >
                FI
              </button>
              <button
                onClick={() => setLanguage("en")}
                className={`px-2 sm:px-3 py-1 rounded-md text-sm font-medium transition-colors ${
                  language === "en"
                    ? "bg-red-600 text-white"
                    : "text-gray-600 hover:bg-gray-100"
                }`}
              >
                EN
              </button>
            </div>

            {/* user info, hidden on mobile */}
            {session?.user?.email && (
              <span className="text-sm text-gray-600 hidden lg:block">
                {session.user.email}
              </span>
            )}

            {/* Logout */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => signOut({ callbackUrl: "/login" })}
              className="text-xs sm:text-sm"
            >
              <span className="hidden sm:inline">{t.logout}</span>
              <svg className="w-5 h-5 sm:hidden" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
            </Button>
          </div>
        </div>
      </div>
    </header>
  );
}
