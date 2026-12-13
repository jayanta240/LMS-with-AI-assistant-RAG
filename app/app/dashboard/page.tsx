"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import DashboardLayout from "@/components/layout/DashboardLayout";
import {
  Users,
  UserCheck,
  GraduationCap,
  Clock3,
  TrendingUp,
  Award,
  Bot,
  Activity,
  FileText,
  UsersRound,
  Building2 as BuildingIcon,
  ClipboardList,
} from "lucide-react";

import { getDashboardStats } from "@/lib/course-api";
import PageLoadingSkeleton from "@/components/common/PageLoadingSkeleton";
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


export default function DashboardPage() {
  const router = useRouter();
  /* ==========================================================
     ROLE
     ========================================================== */

  const [role, setRole] = useState("");

  /* ==========================================================
     DASHBOARD DATA
     ========================================================== */

  const [stats, setStats] = useState<DashboardStats>({});

  const [loading, setLoading] = useState(true);


  const dashboardTitle = (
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
          <h1 className="text-2xl font-bold text-slate-900">{"Learning & Delivery Workspace"}</h1>
          <p className="mt-2 text-sm text-slate-500">{"Opening your company’s Learning & Delivery approvals."}</p>
        </div>
      </DashboardLayout>
    );
  }

  if (loading) {
    return (
      <DashboardLayout>
        <PageLoadingSkeleton title={"Loading dashboard metrics"} variant="dashboard" />
      </DashboardLayout>
    );
  }

  return (

    <DashboardLayout>

      <div className="space-y-6">

        {/* =====================================================
            PAGE HEADER
           ===================================================== */}

        <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-gradient-to-r from-white via-white to-orange-50/50 px-6 py-6 shadow-[0_8px_30px_rgba(15,23,42,0.045)] sm:px-7 xl:flex-row xl:items-center xl:justify-between">

          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-orange-600">
              {"CPUTEK LMS · Overview"}
            </p>
            <h1 className="mt-2 text-[28px] font-semibold tracking-tight text-slate-950 sm:text-[32px]">
              {dashboardTitle}
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-slate-500">
              {role === "super_admin"
                ? "Monitor platform activity, companies, and learning performance across your organization."
                : role === "company_admin"
                  ? "Track your company’s learning activity, courses, and team progress."
                  : role === "department_head"
                    ? "Review your department’s learning activity and course progress."
                    : "Pick up where you left off and keep your learning progress moving."}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2 self-start rounded-xl border border-amber-100 bg-white/90 px-3 py-2 text-xs font-medium text-slate-600 shadow-sm xl:self-center">
            <Activity size={15} className="text-amber-500" />
            <span>{"Live platform metrics"}</span>
          </div>
        </div>


        {/* =====================================================
            TOP METRICS
           ===================================================== */}

        <div className={`grid gap-4 sm:grid-cols-2 ${role === "super_admin" ? "xl:grid-cols-5" : "xl:grid-cols-4"}`}>

          {role === "super_admin" && (
            <MetricCard
              title="Total Companies"
              value={loading ? "..." : companies.toLocaleString()}
              subtitle="Registered companies"
              icon={<Building2 size={22} />}
              iconClassName="bg-amber-50 text-amber-500"
            />
          )}


          <MetricCard
            title={"Total Users"}
            value={
              loading
                ? "..."
                : users.toLocaleString()
            }
            subtitle={"Current platform users"}
            icon={<Users size={22} />}
            iconClassName="bg-blue-50 text-blue-500"
          />


          <MetricCard
            title={"Active Users"}
            value={
              loading
                ? "..."
                : activeUsers.toLocaleString()
            }
            subtitle={"Active in the last 30 days"}
            icon={<UserCheck size={22} />}
            iconClassName="bg-emerald-50 text-emerald-500"
          />


          <MetricCard
            title={"Total Courses"}
            value={
              loading
                ? "..."
                : courses.toLocaleString()
            }
            subtitle={"Available courses"}
            icon={<GraduationCap size={22} />}
            iconClassName="bg-violet-50 text-violet-500"
          />


          <MetricCard
            title={"Knowledge Files"}
            value={
              loading
                ? "..."
                : files.toLocaleString()
            }
            subtitle={"Uploaded files"}
            icon={<FileText size={22} />}
            iconClassName="bg-amber-50 text-amber-500"
          />

        </div>


        {/* =====================================================
            SECONDARY METRICS
           ===================================================== */}

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

          <MetricCard
            title={"Total Learning Hours"}
            value={
              loading
                ? "..."
                : `${learningHours.toLocaleString(undefined, {
                    minimumFractionDigits: 1,
                    maximumFractionDigits: 1,
                  })} h`
            }
            subtitle={"Tracked active learning time"}
            icon={<Clock3 size={22} />}
          />


          <MetricCard
            title={"Course Completion Rate"}
            value={
              loading
                ? "..."
                : `${completionRate.toLocaleString(undefined, {
                    maximumFractionDigits: 1,
                  })}%`
            }
            subtitle={"Fully completed enrollments"}
            icon={<TrendingUp size={22} />}
            iconClassName="bg-emerald-50 text-emerald-500"
          />


          <MetricCard
            title={"Certificates Issued"}
            value={
              loading
                ? "..."
                : certificatesIssued.toLocaleString()
            }
            subtitle={"Issued certificates"}
            icon={<Award size={22} />}
            iconClassName="bg-orange-50 text-orange-500"
          />


          <MetricCard
            title={"AI Conversations"}
            value={
              loading
                ? "..."
                : aiConversations.toLocaleString()
            }
            subtitle={"Recorded AI chat sessions"}
            icon={<Bot size={22} />}
            iconClassName="bg-indigo-50 text-indigo-500"
          />

        </div>


        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_12px_rgba(15,23,42,0.035)] sm:p-6">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-900">Quick access</h2>
            <p className="mt-1 text-sm text-slate-500">Go directly to the areas you use most.</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {(role === "super_admin"
              ? [
                  { label: "Companies", description: "Manage registered organizations", href: "/dashboard/companies", icon: BuildingIcon },
                  { label: "Courses", description: "Manage learning content", href: "/dashboard/courses", icon: GraduationCap },
                  { label: "Audit logs", description: "Review recorded system events", href: "/dashboard/audit-logs", icon: ClipboardList },
                  { label: "Files & documents", description: "Manage knowledge resources", href: "/dashboard/files", icon: FolderOpen },
                  { label: "AI Assistant", description: "Open the LMS assistant", href: "/assistant", icon: Bot },
                ]
              : role === "department_head"
                ? [
                    { label: "Employees", description: "View your team", href: "/dashboard/employees", icon: UsersRound },
                    { label: "Courses", description: "Browse available learning", href: "/dashboard/courses", icon: GraduationCap },
                    { label: "Assignment approvals", description: "Review pending assignments", href: "/dashboard/course-assignment-approvals", icon: ClipboardList },
                    { label: "Learning & Delivery", description: "Review learning materials", href: "/dashboard/learning-delivery", icon: FolderOpen },
                  ]
                : role === "employee"
                  ? [
                      { label: "My learning", description: "Continue assigned learning", href: "/learning/dashboard", icon: GraduationCap },
                      { label: "Certificate requests", description: "View certificate requests", href: "/dashboard/certificate-approvals", icon: Award },
                    ]
                  : [
                      { label: "Employees", description: "Manage your workforce", href: "/dashboard/employees", icon: UsersRound },
                      { label: "Departments", description: "Manage company departments", href: "/dashboard/departments", icon: BuildingIcon },
                      { label: "Courses", description: "Manage learning content", href: "/dashboard/courses", icon: GraduationCap },
                      { label: "Learning & Delivery", description: "Manage learning approvals", href: "/dashboard/learning-delivery", icon: ClipboardList },
                      { label: "Files & documents", description: "Manage knowledge resources", href: "/dashboard/files", icon: FolderOpen },
                      { label: "AI Assistant", description: "Open the LMS assistant", href: "/assistant", icon: Bot },
                    ]
            ).map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="group flex items-center gap-3 rounded-xl border border-slate-200 p-4 transition-colors hover:border-slate-300 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)]"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600 transition-colors group-hover:bg-white">
                    <Icon size={19} />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-slate-800">{item.label}</span>
                    <span className="mt-0.5 block text-xs text-slate-500">{item.description}</span>
                  </span>
                </Link>
              );
            })}
          </div>
        </section>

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