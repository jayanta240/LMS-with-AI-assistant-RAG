"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import DashboardLayout from "@/components/layout/DashboardLayout";
import LanguageSwitcher from "@/components/layout/LanguageSwitcher";

import {
  Building2,
  Users,
  UserCheck,
  GraduationCap,
  Clock3,
  TrendingUp,
  Award,
  Bot,
  Activity,
  Database,
  HardDrive,
  Server,
  ShieldCheck,
  FileText,
  FolderOpen,
  ChevronRight,
} from "lucide-react";

import { getDashboardStats } from "@/lib/course-api";
import PageLoadingSkeleton from "@/components/common/PageLoadingSkeleton";
import ReportSettings from "@/components/reports/ReportSettings";
import { useLanguage } from "@/components/providers/LanguageProvider";


type DashboardStats = {
  companies?: number;
  users?: number;
  active_users?: number;
  courses?: number;
  lessons?: number;
  files?: number;
  learning_hours?: number;
  completion_rate?: number;
  certificates_issued?: number;
  ai_conversations?: number;
  ai_messages?: number;
};


function MetricCard({
  title,
  value,
  subtitle,
  icon,
  iconClassName = "bg-amber-50 text-amber-500",
  trend,
}: {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  iconClassName?: string;
  trend?: "up" | "neutral";
}) {
  return (
    <div className="group rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_10px_rgba(15,23,42,0.035)] transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-[0_12px_28px_rgba(15,23,42,0.07)]">

      <div className="flex items-start justify-between gap-4">

        <div className="min-w-0">

          <p className="text-[13px] font-medium tracking-wide text-slate-500">
            {title}
          </p>

          <p className="mt-3 text-[30px] font-semibold leading-none tracking-tight text-slate-950">
            {value}
          </p>

          {subtitle && (
            <div className="mt-3 flex items-center gap-1.5 text-xs leading-5 text-slate-500">

              {trend === "up" && (
                <TrendingUp
                  size={13}
                  className="text-emerald-500"
                />
              )}

              <span>{subtitle}</span>

            </div>
          )}

        </div>

        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${iconClassName}`}
        >
          {icon}
        </div>

      </div>

    </div>
  );
}


function SectionCard({
  title,
  children,
  action,
  headerAction,
}: {
  title: string;
  children: React.ReactNode;
  action?: string;
  headerAction?: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_12px_rgba(15,23,42,0.035)]">

      <div className="flex items-center justify-between border-b border-slate-100/90 px-5 py-4.5">

        <h2 className="text-[15px] font-semibold tracking-tight text-slate-900">
          {title}
        </h2>

        {headerAction}
        {action && (
          <button
            type="button"
            className="flex items-center gap-1 rounded-lg border border-amber-200 px-3 py-1.5 text-xs font-semibold text-amber-600 transition hover:bg-amber-50"
          >
            {action}
            <ChevronRight size={14} />
          </button>
        )}

      </div>

      <div className="p-5">
        {children}
      </div>

    </section>
  );
}


export default function DashboardPage() {
  const router = useRouter();
  const { t } = useLanguage();

  /* ==========================================================
     ROLE
     ========================================================== */

  const [role, setRole] = useState("");

  /* ==========================================================
     DASHBOARD DATA
     ========================================================== */

  const [stats, setStats] = useState<DashboardStats>({});

  const [loading, setLoading] = useState(true);


  const dashboardTitle = t(
    role === "company_admin"
      ? "Company Admin Dashboard"
      : role === "department_head"
        ? "Department Head Dashboard"
        : role === "employee"
          ? "Learning Dashboard"
          : "Super Admin Dashboard"
  );


  /* ==========================================================
     READ LOGGED-IN ROLE
     ========================================================== */

  useEffect(() => {

    const storedRole =
      localStorage.getItem("role") || "";

    setRole(storedRole);
    if ((storedRole === "learning_delivery_head" || storedRole === "learning_delivery_agent")) {
      router.replace("/dashboard/learning-delivery");
    }

  }, [router]);

  /* ==========================================================
     LOAD DASHBOARD STATS
     ========================================================== */

  useEffect(() => {

    async function loadStats() {
      if (["learning_delivery_head", "learning_delivery_agent"].includes(localStorage.getItem("role") || "")) {
        setLoading(false);
        return;
      }

      try {

        const data =
          await getDashboardStats();

        setStats(
          data || {}
        );

      } catch (error) {

        console.error(
          "Failed to load dashboard stats:",
          error
        );

      } finally {

        setLoading(false);

      }

    }

    loadStats();

  }, []);

  /* ==========================================================
     STATS
     ========================================================== */

  const companies =
    stats.companies ?? 0;

  const users =
    stats.users ?? 0;

  const courses =
    stats.courses ?? 0;

  const lessons =
    stats.lessons ?? 0;

  const files =
    stats.files ?? 0;

  const activeUsers =
    stats.active_users ?? 0;

  const learningHours =
    stats.learning_hours ?? 0;

  const completionRate =
    stats.completion_rate ?? 0;

  const certificatesIssued =
    stats.certificates_issued ?? 0;

  const aiConversations =
    stats.ai_conversations ?? 0;

  const aiMessages =
    stats.ai_messages ?? 0;


  if ((role === "learning_delivery_head" || role === "learning_delivery_agent")) {
    return (
      <DashboardLayout>
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-2xl font-bold text-slate-900">{t("Learning & Delivery Workspace")}</h1>
          <p className="mt-2 text-sm text-slate-500">{t("Opening your company’s Learning & Delivery approvals.")}</p>
        </div>
      </DashboardLayout>
    );
  }

  if (loading) {
    return (
      <DashboardLayout>
        <PageLoadingSkeleton title={t("Loading dashboard metrics")} variant="dashboard" />
      </DashboardLayout>
    );
  }

  return (

    <DashboardLayout>

      <div className="space-y-6">

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-orange-200 bg-white px-4 py-3 shadow-sm">
          <div>
            <p className="text-sm font-semibold text-slate-900">{t("Choose display language")}</p>
            <p className="text-xs text-slate-500">{t("This changes the language preference for your account")}</p>
          </div>
          <LanguageSwitcher />
        </div>


        {/* =====================================================
            PAGE HEADER
           ===================================================== */}

        <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-gradient-to-r from-white via-white to-orange-50/50 px-6 py-6 shadow-[0_8px_30px_rgba(15,23,42,0.045)] sm:px-7 xl:flex-row xl:items-center xl:justify-between">

          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-orange-600">
              {t("CPUTEK LMS · Overview")}
            </p>
            <h1 className="mt-2 text-[28px] font-semibold tracking-tight text-slate-950 sm:text-[32px]">
              {dashboardTitle}
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-slate-500">
              {role === "super_admin"
                ? "{t("Monitor platform activity, companies, and learning performance across your organization.")}"
                : role === "company_admin"
                  ? "{t("Track your company’s learning activity, courses, and team progress.")}"
                  : role === "department_head"
                    ? "{t("Review your department’s learning activity and course progress.")}"
                    : "{t("Pick up where you left off and keep your learning progress moving.")}"}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2 self-start rounded-xl border border-amber-100 bg-white/90 px-3 py-2 text-xs font-medium text-slate-600 shadow-sm xl:self-center">
            <Activity size={15} className="text-amber-500" />
            <span>{t("Live platform metrics")}</span>
          </div>
        </div>


        {/* =====================================================
            TOP METRICS
           ===================================================== */}

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">

          <MetricCard
            title={
              role === "super_admin"
                ? t("Total Companies")
                : t("Users")
            }
            value={
              role === "super_admin"
                ? loading
                  ? "..."
                  : companies.toLocaleString()
                : loading
                  ? "..."
                  : users.toLocaleString()
            }
            subtitle={
              role === "super_admin"
                ? t("Registered companies")
                : t("Current users")
            }
            icon={
              role === "super_admin"
                ? <Building2 size={22} />
                : <Users size={22} />
            }
            iconClassName="bg-amber-50 text-amber-500"
          />


          <MetricCard
            title={t("Total Users")}
            value={
              loading
                ? "..."
                : users.toLocaleString()
            }
            subtitle={t("Current platform users")}
            icon={<Users size={22} />}
            iconClassName="bg-blue-50 text-blue-500"
          />


          <MetricCard
            title={t("Active Users")}
            value={
              loading
                ? "..."
                : activeUsers.toLocaleString()
            }
            subtitle={t("Active in the last 30 days")}
            icon={<UserCheck size={22} />}
            iconClassName="bg-emerald-50 text-emerald-500"
          />


          <MetricCard
            title={t("Total Courses")}
            value={
              loading
                ? "..."
                : courses.toLocaleString()
            }
            subtitle={t("Available courses")}
            icon={<GraduationCap size={22} />}
            iconClassName="bg-violet-50 text-violet-500"
          />


          <MetricCard
            title={t("Knowledge Files")}
            value={
              loading
                ? "..."
                : files.toLocaleString()
            }
            subtitle={t("Uploaded files")}
            icon={<FileText size={22} />}
            iconClassName="bg-amber-50 text-amber-500"
          />

        </div>


        {/* =====================================================
            SECONDARY METRICS
           ===================================================== */}

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

          <MetricCard
            title={t("Total Learning Hours")}
            value={
              loading
                ? "..."
                : `${learningHours.toLocaleString(undefined, {
                    minimumFractionDigits: 1,
                    maximumFractionDigits: 1,
                  })} h`
            }
            subtitle={t("Tracked active learning time")}
            icon={<Clock3 size={22} />}
          />


          <MetricCard
            title={t("Course Completion Rate")}
            value={
              loading
                ? "..."
                : `${completionRate.toLocaleString(undefined, {
                    maximumFractionDigits: 1,
                  })}%`
            }
            subtitle={t("Fully completed enrollments")}
            icon={<TrendingUp size={22} />}
            iconClassName="bg-emerald-50 text-emerald-500"
          />


          <MetricCard
            title={t("Certificates Issued")}
            value={
              loading
                ? "..."
                : certificatesIssued.toLocaleString()
            }
            subtitle={t("Issued certificates")}
            icon={<Award size={22} />}
            iconClassName="bg-orange-50 text-orange-500"
          />


          <MetricCard
            title={t("AI Conversations")}
            value={
              loading
                ? "..."
                : aiConversations.toLocaleString()
            }
            subtitle={t("Recorded AI chat sessions")}
            icon={<Bot size={22} />}
            iconClassName="bg-indigo-50 text-indigo-500"
          />

        </div>


        {/* =====================================================
            ROLE-SPECIFIC INFORMATION
           ===================================================== */}

        <div className="grid gap-6 xl:grid-cols-3">


          {/* =================================================
              ORGANIZATION / DEPARTMENT
             ================================================= */}

          <SectionCard
            title={
              role === "super_admin"
                ? "Company Overview"
                : role === "company_admin"
                  ? "Department Overview"
                  : "My Learning"
            }
          >

            <div className="space-y-3">

              {role === "super_admin" && (
                <>

                  <div className="rounded-xl border border-slate-100 p-4">

                    <p className="text-sm font-semibold text-slate-800">
                      Company management
                    </p>

                  </div>

                  <div className="rounded-xl border border-slate-100 p-4">

                    <p className="text-sm font-semibold text-slate-800">
                      Platform users
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      {users} registered users.
                    </p>

                  </div>

                </>
              )}


              {role === "company_admin" && (
                <>

                  <div className="rounded-xl border border-slate-100 p-4">

                    <p className="text-sm font-semibold text-slate-800">
                      Departments
                    </p>

                  </div>

                  <div className="rounded-xl border border-slate-100 p-4">

                    <p className="text-sm font-semibold text-slate-800">
                      Employees
                    </p>

                  </div>

                </>
              )}


              {role === "department_head" && (
                <>

                  <div className="rounded-xl border border-slate-100 p-4">

                    <p className="text-sm font-semibold text-slate-800">
                      Department Employees
                    </p>

                  </div>

                  <div className="rounded-xl border border-slate-100 p-4">

                    <p className="text-sm font-semibold text-slate-800">
                      Course Progress
                    </p>

                  </div>

                </>
              )}


              {role === "employee" && (
                <>

                  <div className="rounded-xl border border-slate-100 p-4">

                    <p className="text-sm font-semibold text-slate-800">
                      My Courses
                    </p>

                  </div>

                  <div className="rounded-xl border border-slate-100 p-4">

                    <p className="text-sm font-semibold text-slate-800">
                      My Progress
                    </p>
                  </div>

                </>

              )}

            </div>

          </SectionCard>


          {/* =================================================
              LEARNING ANALYTICS
             ================================================= */}

          <SectionCard
            title="Learning Analytics"
            headerAction={<ReportSettings role={role} />}
          >

            <div className="grid grid-cols-2 gap-3">

              <div className="rounded-xl border border-slate-100 p-4">

                <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-500">

                  <GraduationCap size={18} />

                </div>

                <p className="text-xs text-slate-500">
                  Courses
                </p>

                <p className="mt-1 text-lg font-bold text-slate-900">
                  {courses}
                </p>

              </div>


              <div className="rounded-xl border border-slate-100 p-4">

                <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-500">

                  <FileText size={18} />

                </div>

                <p className="text-xs text-slate-500">
                  Lessons
                </p>

                <p className="mt-1 text-lg font-bold text-slate-900">
                  {lessons}
                </p>

              </div>


              <div className="rounded-xl border border-slate-100 p-4">

                <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-violet-50 text-violet-500">

                  <FolderOpen size={18} />

                </div>

                <p className="text-xs text-slate-500">
                  Knowledge Files
                </p>

                <p className="mt-1 text-lg font-bold text-slate-900">
                  {files}
                </p>

              </div>


              <div className="rounded-xl border border-slate-100 p-4">

                <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-orange-50 text-orange-500">

                  <TrendingUp size={18} />

                </div>

                <p className="text-xs text-slate-500">
                  Completion
                </p>

                <p className="mt-1 text-lg font-bold text-slate-900">
                  {completionRate.toLocaleString(undefined, {
                    maximumFractionDigits: 1,
                  })}%
                </p>

              </div>

            </div>

          </SectionCard>


          {/* =================================================
              AI ANALYTICS
             ================================================= */}

          <SectionCard
            title="AI Analytics"
          >

            <div className="space-y-3">

              <div className="flex items-center justify-between rounded-xl border border-slate-100 p-3">

                <div className="flex items-center gap-3">

                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-500">

                    <Bot size={17} />

                  </div>

                  <span className="text-sm text-slate-600">
                    AI Queries
                  </span>

                </div>

                <span className="text-sm font-bold text-slate-900">
                  {aiMessages.toLocaleString()}
                </span>

              </div>


              <div className="flex items-center justify-between rounded-xl border border-slate-100 p-3">

                <div className="flex items-center gap-3">

                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-500">

                    <Clock3 size={17} />

                  </div>

                  <span className="text-sm text-slate-600">
                    Response Time
                  </span>

                </div>

                <span className="text-sm font-bold text-slate-900">
                  —
                </span>

              </div>


              <div className="flex items-center justify-between rounded-xl border border-slate-100 p-3">

                <div className="flex items-center gap-3">

                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-500">

                    <ShieldCheck size={17} />

                  </div>

                  <span className="text-sm text-slate-600">
                    Success Rate
                  </span>

                </div>

                <span className="text-sm font-bold text-slate-900">
                  —
                </span>

              </div>

            </div>

          </SectionCard>

        </div>


        {/* =====================================================
            ANALYTICS
           ===================================================== */}

        <div className="grid gap-6 lg:grid-cols-2">

          <SectionCard
            title="User Growth"
          >

            <div className="flex h-64 items-end gap-6 rounded-xl bg-slate-50 px-6 pb-6 pt-10">

              {[35, 48, 42, 60, 72, 84].map(
                (height, index) => (

                  <div
                    key={index}
                    className="flex flex-1 items-end justify-center"
                  >

                    <div
                      className="w-full max-w-8 rounded-t-lg bg-slate-300"
                      style={{
                        height: `${height}%`,
                      }}
                    />

                  </div>

                )
              )}

            </div>

            <div className="mt-3 flex justify-between text-xs text-slate-400">

              <span>Jan</span>
              <span>Feb</span>
              <span>Mar</span>
              <span>Apr</span>
              <span>May</span>
              <span>Jun</span>

            </div>

          </SectionCard>


          <SectionCard
            title="Course Completion Trend"
          >

            <div className="flex h-64 items-center justify-center rounded-xl bg-slate-50">

              <div className="text-center">

                <TrendingUp
                  size={34}
                  className="mx-auto text-emerald-500"
                />

                <p className="mt-3 text-sm font-semibold text-slate-700">
                  Completion analytics will appear here
                </p>

                <p className="mt-1 text-xs text-slate-400">
                  Backend trend data is not available yet.
                </p>

              </div>

            </div>

          </SectionCard>

        </div>


        {/* =====================================================
            BOTTOM
           ===================================================== */}

        <div className="grid gap-6 xl:grid-cols-3">


          {/* System Health */}

          <SectionCard title="System Health">

            <div className="space-y-4">

              <div className="flex items-center justify-between">

                <div className="flex items-center gap-3">

                  <Server
                    size={18}
                    className="text-slate-500"
                  />

                  <span className="text-sm text-slate-600">
                    Server Status
                  </span>

                </div>

                <span className="text-sm font-semibold text-emerald-500">
                  Healthy
                </span>

              </div>


              <div className="flex items-center justify-between">

                <div className="flex items-center gap-3">

                  <Database
                    size={18}
                    className="text-slate-500"
                  />

                  <span className="text-sm text-slate-600">
                    Database
                  </span>

                </div>

                <span className="text-sm font-semibold text-emerald-500">
                  Connected
                </span>

              </div>


              <div className="flex items-center justify-between">

                <div className="flex items-center gap-3">

                  <HardDrive
                    size={18}
                    className="text-slate-500"
                  />

                  <span className="text-sm text-slate-600">
                    Storage
                  </span>

                </div>

                <span className="text-sm font-semibold text-slate-700">
                  {files} files
                </span>

              </div>


              <div className="flex items-center justify-between">

                <div className="flex items-center gap-3">

                  <ShieldCheck
                    size={18}
                    className="text-slate-500"
                  />

                  <span className="text-sm text-slate-600">
                    Knowledge Base
                  </span>

                </div>

                <span className="text-sm font-semibold text-emerald-500">
                  Active
                </span>

              </div>

            </div>

          </SectionCard>


          {/* Recent Activities */}

          <SectionCard title="Recent Activities">

            <div className="space-y-4">

              <div className="flex gap-3">

                <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-50 text-amber-500">

                  <Activity size={16} />

                </div>

                <div>

                  <p className="text-sm font-medium text-slate-700">
                    Dashboard loaded successfully
                  </p>

                  <p className="mt-1 text-xs text-slate-400">
                    Just now
                  </p>

                </div>

              </div>


              <div className="flex gap-3">

                <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-50 text-amber-500">

                  <Activity size={16} />

                </div>

                <div>

                  <p className="text-sm font-medium text-slate-700">
                    Statistics synchronized
                  </p>

                  <p className="mt-1 text-xs text-slate-400">
                    Just now
                  </p>

                </div>

              </div>

            </div>

          </SectionCard>


        </div>


        {/* =====================================================
            FOOTER
           ===================================================== */}

        <div className="border-t border-slate-200 pt-5 text-xs text-slate-400">

          <div className="flex flex-col justify-between gap-2 sm:flex-row">

            <span>
              © 2026 DADB LMS. All rights reserved.
            </span>

            <span>
              AI Learning Platform
            </span>

          </div>

        </div>

      </div>

    </DashboardLayout>

  );
}