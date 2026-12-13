"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  BookOpen,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  GraduationCap,
  Sparkles,
  Users,
  UserRoundCheck,
  Workflow,
} from "lucide-react";
import ReportSettings from "@/components/reports/ReportSettings";

type DashboardStats = {
  users?: number;
  active_users?: number;
  courses?: number;
  learning_hours?: number;
  completion_rate?: number;
  certificates_issued?: number;
};

function OverviewCard({
  label,
  value,
  helper,
  icon,
  tone,
}: {
  label: string;
  value: string;
  helper: string;
  icon: React.ReactNode;
  tone: "blue" | "indigo" | "green" | "violet";
}) {
  const tones = {
    blue: "bg-blue-50 text-blue-700 ring-blue-100",
    indigo: "bg-indigo-50 text-indigo-700 ring-indigo-100",
    green: "bg-emerald-50 text-emerald-700 ring-emerald-100",
    violet: "bg-violet-50 text-violet-700 ring-violet-100",
  };

  return (
    <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_8px_rgba(15,23,42,0.025)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(15,23,42,0.07)]">
      <div className="flex items-start justify-between gap-3">
        <div className={`flex h-10 w-10 items-center justify-center rounded-xl ring-1 ${tones[tone]}`}>
          {icon}
        </div>
        <span className="rounded-full bg-slate-50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">Overview</span>
      </div>
      <p className="mt-5 text-sm font-medium text-slate-500">{label}</p>
      <p className="mt-1 text-[30px] font-semibold leading-none tracking-tight text-slate-950">{value}</p>
      <p className="mt-2 text-xs leading-5 text-slate-500">{helper}</p>
    </article>
  );
}

function ActionLink({
  href,
  title,
  description,
  icon,
}: {
  href: string;
  title: string;
  description: string;
  icon: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className="group flex items-center gap-3 rounded-xl border border-slate-200/80 bg-white p-3.5 transition hover:border-blue-200 hover:bg-blue-50/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700 transition group-hover:bg-blue-100">
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-slate-800">{title}</span>
        <span className="mt-0.5 block text-xs leading-5 text-slate-500">{description}</span>
      </span>
      <ArrowRight size={16} className="shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-blue-600" />
    </Link>
  );
}

export default function CompanyAdminDashboard({
  stats,
}: {
  stats: DashboardStats;
}) {
  const [userName, setUserName] = useState("there");
  const [companyName, setCompanyName] = useState("");

  useEffect(() => {
    const name =
      localStorage.getItem("user_name") ||
      localStorage.getItem("name") ||
      "";
    setUserName(name.trim().split(/\s+/)[0] || "there");
    setCompanyName(localStorage.getItem("company_name") || "");
  }, []);

  const users = stats.users ?? 0;
  const activeUsers = stats.active_users ?? 0;
  const courses = stats.courses ?? 0;
  const completionRate = stats.completion_rate ?? 0;
  const learningHours = stats.learning_hours ?? 0;
  const certificates = stats.certificates_issued ?? 0;

  return (
    <div className="space-y-7">
      <section className="relative overflow-hidden rounded-3xl border border-blue-100 bg-gradient-to-br from-white via-white to-blue-50 px-5 py-6 shadow-[0_8px_32px_rgba(37,99,235,0.06)] sm:px-8 sm:py-8">
        <div className="pointer-events-none absolute -right-12 -top-20 h-64 w-64 rounded-full bg-blue-100/50 blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 right-1/4 h-24 w-24 rounded-full bg-indigo-100/50 blur-2xl" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-100 bg-white/80 px-3 py-1.5 text-[11px] font-semibold text-blue-700 shadow-sm">
              <Sparkles size={13} />
              COMPANY WORKSPACE
            </div>
            <h2 className="mt-4 text-3xl font-semibold tracking-tight text-slate-950 sm:text-[34px]">
              Welcome back, {userName}
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600">
              {companyName
                ? `Here’s your ${companyName} learning overview. Manage your people, courses and learning operations from one place.`
                : "Here’s your learning overview. Manage your people, courses and learning operations from one place."}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/dashboard/employees"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
            >
              <Users size={16} />
              Manage employees
            </Link>
            <Link
              href="/dashboard/users"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-blue-200 bg-white px-4 py-2.5 text-sm font-semibold text-blue-700 transition hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
            >
              <GraduationCap size={17} />
              Assign courses
            </Link>
          </div>
        </div>
      </section>

      <section aria-label="Company learning metrics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <OverviewCard
          label="Total employees"
          value={users.toLocaleString()}
          helper="People registered in your company"
          icon={<Users size={19} />}
          tone="blue"
        />
        <OverviewCard
          label="Active employees"
          value={activeUsers.toLocaleString()}
          helper="Active in the last 30 days"
          icon={<UserRoundCheck size={19} />}
          tone="green"
        />
        <OverviewCard
          label="Available courses"
          value={courses.toLocaleString()}
          helper="Courses available to your organization"
          icon={<BookOpen size={19} />}
          tone="indigo"
        />
        <OverviewCard
          label="Course completion"
          value={`${completionRate.toLocaleString(undefined, { maximumFractionDigits: 1 })}%`}
          helper="Completed enrollments"
          icon={<CheckCircle2 size={19} />}
          tone="violet"
        />
      </section>

      <section className="grid gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(320px,0.85fr)]">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_8px_rgba(15,23,42,0.025)] sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-blue-700">Get things done</p>
              <h3 className="mt-1 text-lg font-semibold tracking-tight text-slate-900">Quick actions</h3>
              <p className="mt-1 text-sm text-slate-500">Jump straight to the tasks you manage most.</p>
            </div>
            <span className="rounded-full bg-blue-50 px-3 py-1 text-[11px] font-medium text-blue-700">Workspace shortcuts</span>
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <ActionLink href="/dashboard/departments" title="Departments" description="Organize teams and department details" icon={<Building2 size={18} />} />
            <ActionLink href="/dashboard/department-heads" title="Department heads" description="Manage department leadership" icon={<UserRoundCheck size={18} />} />
            <ActionLink href="/dashboard/courses" title="Course library" description="Create and maintain learning content" icon={<BookOpen size={18} />} />
            <ActionLink href="/dashboard/learning-delivery" title="Learning & delivery" description="Review learning operations and approvals" icon={<Workflow size={18} />} />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_8px_rgba(15,23,42,0.025)] sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-blue-700">Learning snapshot</p>
              <h3 className="mt-1 text-lg font-semibold tracking-tight text-slate-900">At a glance</h3>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
              <Award size={19} />
            </div>
          </div>
          <div className="mt-5 space-y-4">
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <span className="text-sm text-slate-600">Learning hours tracked</span>
              <span className="text-sm font-semibold tabular-nums text-slate-900">{learningHours.toLocaleString(undefined, { maximumFractionDigits: 1 })} h</span>
            </div>
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <span className="text-sm text-slate-600">Certificates issued</span>
              <span className="text-sm font-semibold tabular-nums text-slate-900">{certificates.toLocaleString()}</span>
            </div>
            <div className="flex items-center justify-between gap-3 pb-1">
              <span className="text-sm text-slate-600">Course completion</span>
              <span className="text-sm font-semibold tabular-nums text-slate-900">{completionRate.toLocaleString(undefined, { maximumFractionDigits: 1 })}%</span>
            </div>
            <div
              className="h-2 overflow-hidden rounded-full bg-slate-100"
              role="progressbar"
              aria-label="Course completion rate"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.min(100, Math.max(0, completionRate))}
            >
              <div className="h-full rounded-full bg-blue-600 transition-all" style={{ width: `${Math.min(100, Math.max(0, completionRate))}%` }} />
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2.5 text-xs leading-5 text-slate-600">
              <ClipboardCheck size={15} className="shrink-0 text-blue-600" />
              Metrics are based on the latest dashboard data returned by the LMS.
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
            <span className="text-xs text-slate-500">Need a detailed report?</span>
            <ReportSettings role="company_admin" />
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_8px_rgba(15,23,42,0.025)] sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-blue-700">Keep moving</p>
            <h3 className="mt-1 text-lg font-semibold tracking-tight text-slate-900">More workspace tools</h3>
            <p className="mt-1 text-sm text-slate-500">Other areas available to company administrators.</p>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/dashboard/company-admins" className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700">Company admins</Link>
          <Link href="/dashboard/certificate-approvals" className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700">Certificate approvals</Link>
          <Link href="/dashboard/certificate-management" className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700">Certificate management</Link>
          <Link href="/dashboard/audit-logs" className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700">Audit logs</Link>
          <Link href="/dashboard/files" className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700">Files & documents</Link>
          <Link href="/assistant" className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700">AI Assistant</Link>
        </div>
      </section>
    </div>
  );
}
