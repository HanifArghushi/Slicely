"use client"

import { useLanguageStore } from "@/store/languageStore"
import { DEMO_CONTACT } from "@/lib/site"

export function Footer() {
  const { language } = useLanguageStore()

  const content = {
    fi: {
      contact: "Yhteystiedot",
      hours: "Aukioloajat",
      openAllDays: "Avoinna 24/7",
      demoLabel: "Portfoliodemo, ei oikea ravintola.",
      fictional: "Yhteystiedot ovat keksittyjä.",
    },
    en: {
      contact: "Contact",
      hours: "Opening Hours",
      openAllDays: "Open 24/7",
      demoLabel: "Portfolio demo, not a real restaurant.",
      fictional: "Contact details are fictional.",
    },
  }

  const t = content[language]

  return (
    <footer className="bg-gray-900 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Brand */}
          <div>
            <h3 className="text-xl font-bold text-red-500 mb-4">
              Slicely
            </h3>
            <p className="text-gray-400">
              {DEMO_CONTACT.address}
            </p>
          </div>

          {/* Contact */}
          <div>
            <h4 className="text-lg font-semibold mb-4">{t.contact}</h4>
            <p className="text-gray-400">
              <a href={`tel:${DEMO_CONTACT.phoneHref}`} className="hover:text-red-500 transition-colors">
                {DEMO_CONTACT.phoneDisplay}
              </a>
            </p>
            <p className="text-gray-400">{DEMO_CONTACT.email}</p>
            <p className="text-gray-500 text-sm mt-2">{t.fictional}</p>
          </div>

          {/* Hours */}
          <div>
            <h4 className="text-lg font-semibold mb-4">{t.hours}</h4>
            <p className="text-gray-400">{t.openAllDays}</p>
          </div>
        </div>

        <div className="border-t border-gray-800 mt-8 pt-8 text-center text-gray-500 text-sm">
          Slicely. {t.demoLabel}
        </div>
      </div>
    </footer>
  )
}
