"use client";

import { Languages } from "lucide-react";
import { SUPPORTED_LANGUAGES, useLanguage } from "@/components/providers/LanguageProvider";

export default function LanguageSwitcher() {
  const { language, setLanguage } = useLanguage();

  return (
    <div className="flex min-w-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2 py-1.5 shadow-sm">
      <Languages size={16} className="shrink-0 text-slate-500" aria-hidden="true" />
      <div className="flex max-w-[min(48vw,310px)] items-center gap-1 overflow-x-auto whitespace-nowrap [scrollbar-width:thin]">
        {SUPPORTED_LANGUAGES.map((item) => (
          <button
            key={item.code}
            type="button"
            onClick={() => setLanguage(item.code)}
            aria-pressed={language === item.code}
            title={item.label}
            className={`shrink-0 rounded-lg px-2 py-1 text-xs font-semibold transition ${language === item.code ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"}`}
          >
            {item.native}
          </button>
        ))}
      </div>
    </div>
  );
}
