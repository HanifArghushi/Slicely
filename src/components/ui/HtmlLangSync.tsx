"use client"

import { useEffect } from "react"
import { useLanguageStore } from "@/store/languageStore"

// keeps <html lang> in step with the in-app FI/EN switch, so browsers and
// screen readers know which language the page is actually showing
export function HtmlLangSync() {
  const language = useLanguageStore((state) => state.language)

  useEffect(() => {
    document.documentElement.lang = language
  }, [language])

  return null
}
