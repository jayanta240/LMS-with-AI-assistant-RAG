"use client";

import { useState } from "react";
import Sidebar from "./Sidebar";
import Header from "./Header";
import LanguageSwitcher from "./LanguageSwitcher";
import { useLanguage } from "@/components/providers/LanguageProvider";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {

  const [mobileOpen, setMobileOpen] = useState(false);
  const { t } = useLanguage();

  return (
    <div className="flex h-dvh overflow-hidden bg-[#f5f7fb]">

      <Sidebar
        mobileOpen={mobileOpen}
        onClose={() => setMobileOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">

        <div className="shrink-0">
          <Header
            onMenuClick={() => setMobileOpen(true)}
          />
        </div>

        <div className="flex h-12 shrink-0 items-center justify-end border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <span className="hidden text-xs font-medium text-slate-500 sm:inline">{t("Display language")}</span>
            <LanguageSwitcher />
          </div>
        </div>

        <main className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden">

          <div className="mx-auto w-full max-w-[1720px] px-4 py-5 sm:px-6 sm:py-7 lg:px-9 lg:py-8">
            {children}
          </div>

        </main>

      </div>

    </div>
  );
}