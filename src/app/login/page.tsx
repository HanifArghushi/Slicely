"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { Button } from "@/components/ui";
import { useLanguageStore } from "@/store/languageStore";

const translations = {
  fi: {
    title: "Kirjaudu sisään",
    email: "Sähköposti",
    password: "Salasana",
    login: "Kirjaudu",
    error: "Virheellinen sähköposti tai salasana",
    errorGeneric: "Kirjautuminen epäonnistui",
  },
  en: {
    title: "Sign In",
    email: "Email",
    password: "Password",
    login: "Log in",
    error: "Invalid email or password",
    errorGeneric: "Login failed",
  },
};

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { language, setLanguage } = useLanguageStore();
  const t = translations[language];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const result = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      if (result?.error) {
        setError(t.error);
        setLoading(false);
        return;
      }

      // Small delay to ensure session cookie is set
      await new Promise(resolve => setTimeout(resolve, 300));

      //fetch session to get user role and redirect accordingly
      const response = await fetch("/api/auth/session", {
        cache: "no-store",
        credentials: "include",
      });
      const session = await response.json();
      const role = session?.user?.role;

      // Use window.location for full page reload to properly establish session
      if (role === "ADMIN") {
        window.location.href = "/admin";
      } else {
        // KITCHEN, or default to the kitchen board if role not found
        window.location.href = "/kitchen";
      }
    } catch {
      setError(t.errorGeneric);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4">
      <div className="bg-white p-6 sm:p-8 rounded-lg shadow-md w-full max-w-md">
        {/* Language Switcher */}
        <div className="flex justify-center mb-4 sm:mb-6 space-x-1">
          <button
            onClick={() => setLanguage("fi")}
            className={`px-3 py-1 rounded-md text-sm font-medium transition-colors ${
              language === "fi"
                ? "bg-red-600 text-white"
                : "text-gray-600 hover:bg-gray-100"
            }`}
          >
            FI
          </button>
          <button
            onClick={() => setLanguage("en")}
            className={`px-3 py-1 rounded-md text-sm font-medium transition-colors ${
              language === "en"
                ? "bg-red-600 text-white"
                : "text-gray-600 hover:bg-gray-100"
            }`}
          >
            EN
          </button>
        </div>

        <h1 className="text-xl sm:text-2xl font-bold text-center mb-4 sm:mb-6">{t.title}</h1>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="email" className="block text-sm font-medium mb-1">
              {t.email}
            </label>
            <input
              type="email"
              id="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500"
              required
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium mb-1">
              {t.password}
            </label>
            <input
              type="password"
              id="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500"
              required
            />
          </div>

          <Button
            type="submit"
            disabled={loading}
            loading={loading}
            className="w-full"
          >
            {t.login}
          </Button>
        </form>
      </div>
    </div>
  );
}
