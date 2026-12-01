"use client";

import { useState } from "react";
import { signOut } from "next-auth/react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { Button, AnimatedLogo } from "@/components/ui";
import { useLanguageStore } from "@/store/languageStore";

const translations = {
  fi: {
    title: "Keittiö",
    logout: "Kirjaudu ulos",
    dashboard: "Hallintapaneeli",
    orders: "Tilaukset",
    close: "Sulje",
  },
  en: {
    title: "Kitchen",
    logout: "Log out",
    dashboard: "Dashboard",
    orders: "Orders",
    close: "Close",
  },
};

export default function KitchenHeader() {
  const { language, setLanguage } = useLanguageStore();
  const t = translations[language];
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const pathname = usePathname();

  const navItems = [
    { href: "/kitchen", label: t.orders },
    { href: "/kitchen/dashboard", label: t.dashboard },
  ];

  return (
    <>
      <header className="sticky top-0 z-50 bg-white shadow-md overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-14 sm:h-16">
            {/* Left: hamburger menu + Logo */}
            <div className="flex items-center gap-3 overflow-hidden">
              <button
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                className="p-2 rounded-md text-gray-600 hover:bg-gray-100 transition-colors"
                aria-label="Open menu"
              >
                <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </button>

              <AnimatedLogo />
              <span className="hidden sm:inline-block rounded-md bg-gray-100 px-2 py-0.5 text-sm font-medium text-gray-700">
                {t.title}
              </span>
            </div>

            {/* Right side controls */}
            <div className="flex items-center gap-2 sm:gap-4">
              {/* Language Switcher */}
              <div className="flex items-center">
                <button
                  onClick={() => setLanguage('fi')}
                  className={`px-2 sm:px-3 py-1 rounded-l-md text-xs sm:text-sm font-medium transition-colors border ${
                    language === 'fi'
                      ? 'bg-red-600 text-white border-red-600'
                      : 'text-gray-600 hover:bg-gray-100 border-gray-300'
                  }`}
                >
                  FI
                </button>
                <button
                  onClick={() => setLanguage('en')}
                  className={`px-2 sm:px-3 py-1 rounded-r-md text-xs sm:text-sm font-medium transition-colors border-t border-b border-r ${
                    language === 'en'
                      ? 'bg-red-600 text-white border-red-600'
                      : 'text-gray-600 hover:bg-gray-100 border-gray-300'
                  }`}
                >
                  EN
                </button>
              </div>
              
              <Button
                size="sm"
                onClick={() => signOut({ callbackUrl: "/login" })}
                className="text-xs sm:text-sm"
              >
                {t.logout}
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Dropdown Menu */}
      {isMenuOpen && (
        <div className="fixed left-4 top-14 sm:top-16 mt-1 w-48 bg-white rounded-lg shadow-lg border border-gray-200 z-50">
          <nav className="py-1">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setIsMenuOpen(false)}
                className={`block px-4 py-2 text-sm transition-colors ${
                  pathname === item.href
                    ? "bg-red-50 text-red-600 font-medium"
                    : "text-gray-700 hover:bg-gray-50"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      )}
    </>
  );
}
