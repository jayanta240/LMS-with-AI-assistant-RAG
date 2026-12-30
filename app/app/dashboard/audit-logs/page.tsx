"use client";

import { useEffect, useState } from "react";
import {
  ClipboardList,
  Search,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  ShieldCheck,
  Building2,
  Users,
  Clock3,
  Download,
} from "lucide-react";

import DashboardLayout from "@/components/layout/DashboardLayout";


type AuditEvent = {
  id: number;
  actor_name: string;
  actor_email: string;
  actor_role: string;
  company_name: string;
  department_name: string;
  activity: string;
  created_at: string;
  resource: string;
  resource_id: string;
  method: string;
  endpoint: string;
  status_code: number;
};

type AuditResponse = {
  items: AuditEvent[];
  total: number;
  limit: number;
  offset: number;
};

const PAGE_SIZE = 50;

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL ||
  (typeof window !== "undefined" ? window.location.origin : "");


function humanize(value: string) {
  return value
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}


function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString([], {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
}


export default function AuditLogsPage() {
  const [items, setItems] = useState<AuditEvent[]>([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadAuditLogs() {
      setLoading(true);
      setError("");

      try {
        const token = localStorage.getItem("token");
        const params = new URLSearchParams({
          limit: String(PAGE_SIZE),
          offset: String(offset),
          search,
        });

        const response = await fetch(
          `${API_BASE}/api/audit-logs?${params.toString()}`,
          {
            headers: {
              Authorization: `Bearer ${token || ""}`,
            },
            cache: "no-store",
          }
        );

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(data?.detail || "Unable to load activity history.");
        }

        if (!cancelled) {
          const result = data as AuditResponse;
          setItems(result.items || []);
          setTotal(result.total || 0);
        }
      } catch (err) {
        if (!cancelled) {
          setItems([]);
          setTotal(0);
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load activity history."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadAuditLogs();

    return () => {
      cancelled = true;
    };
  }, [offset, search, refreshKey]);

  async function downloadCsv() {
    setExporting(true);
    setError("");
    try {
      const token = localStorage.getItem("token");
      const params = new URLSearchParams({ search });
      const response = await fetch(
        `${API_BASE}/api/audit-logs/export?${params.toString()}`,
        {
          headers: { Authorization: `Bearer ${token || ""}` },
          cache: "no-store",
        }
      );
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data?.detail || "Unable to download audit logs.");
      }
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "lms-audit-logs.csv";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to download audit logs.");
    } finally {
      setExporting(false);
    }
  }

  const pageNumber = Math.floor(offset / PAGE_SIZE) + 1;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white px-6 py-6 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-amber-600">
              <ShieldCheck size={17} />
              Account activity
            </div>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">
              Audit Logs
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Company-wide record of changes made by employees, Department Heads, Company Admins and Learning & Delivery teams.
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
            <ClipboardList size={18} className="text-slate-500" />
            <div>
              <p className="text-xs text-slate-500">Recorded activities</p>
              <p className="text-lg font-semibold text-slate-900">
                {total.toLocaleString()}
              </p>
            </div>
          </div>
        </div>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-semibold text-slate-900">Activity history</h2>
              <p className="mt-1 text-xs text-slate-500">
                Successful changes across users, departments, courses, assignments, learning delivery and other LMS modules.
              </p>
            </div>

            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={downloadCsv}
                disabled={exporting}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:cursor-wait disabled:opacity-60"
              >
                <Download size={16} />
                {exporting ? "Preparing CSV..." : "Download CSV"}
              </button>
              <div className="relative w-full sm:max-w-sm">
              <Search
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setOffset(0);
                }}
                placeholder="Search people, actions, modules, IDs or endpoints..."
                className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm outline-none transition focus:border-amber-400 focus:ring-2 focus:ring-amber-100"
              />
              </div>
            </div>
          </div>

          {error && (
            <div className="m-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="min-w-[1250px] w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">Activity</th>
                  <th className="px-5 py-3 font-semibold">User</th>
                  <th className="px-5 py-3 font-semibold">Role</th>
                  <th className="px-5 py-3 font-semibold">Company</th>
                  <th className="px-5 py-3 font-semibold">Department</th>
                  <th className="px-5 py-3 font-semibold">Change details</th>
                  <th className="px-5 py-3 font-semibold">Result</th>
                  <th className="px-5 py-3 font-semibold">Date &amp; Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={8} className="px-5 py-12 text-center text-slate-500">
                      Loading activity history...
                    </td>
                  </tr>
                ) : items.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-5 py-12 text-center text-slate-500">
                      {error ? "Activity history could not be loaded." : "No activities found."}
                    </td>
                  </tr>
                ) : (
                  items.map((item) => (
                    <tr key={item.id} className="transition hover:bg-slate-50/70">
                      <td className="px-5 py-4">
                        <span className="inline-flex rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">
                          {item.activity}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-medium text-slate-800">
                          {item.actor_name || "Unknown user"}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {item.actor_email || "Email unavailable"}
                        </p>
                      </td>
                      <td className="px-5 py-4 text-slate-600">
                        {humanize(item.actor_role)}
                      </td>
                      <td className="px-5 py-4 text-slate-600">
                        <span className="inline-flex items-center gap-1.5">
                          <Building2 size={14} className="text-slate-400" />
                          {item.company_name || "Not assigned"}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-slate-600">
                        <span className="inline-flex items-center gap-1.5">
                          <Users size={14} className="text-slate-400" />
                          {item.department_name || "Not assigned"}
                        </span>
                      </td>
                      <td className="max-w-[300px] px-5 py-4 text-xs text-slate-600">
                        <p className="font-medium text-slate-700">
                          {humanize(item.resource || "platform")}{item.resource_id ? ` #${item.resource_id}` : ""}
                          {item.method ? ` · ${item.method}` : ""}
                        </p>
                        <p className="mt-1 truncate text-slate-400" title={item.endpoint}>{item.endpoint || "Endpoint unavailable"}</p>
                      </td>
                      <td className="px-5 py-4">
                        <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${item.status_code >= 200 && item.status_code < 300 ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>
                          {item.status_code || "—"}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-xs text-slate-600">
                        <span className="inline-flex items-center gap-1.5">
                          <Clock3 size={14} className="text-slate-400" />
                          {formatDate(item.created_at)}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-slate-500">
              {total === 0
                ? "No activities"
                : `Showing ${offset + 1}–${Math.min(offset + items.length, total)} of ${total.toLocaleString()} activities`}
            </p>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}
                disabled={offset === 0 || loading}
                className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 px-3 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft size={15} />
                Previous
              </button>
              <span className="px-2 text-xs text-slate-500">
                Page {pageNumber} of {totalPages}
              </span>
              <button
                type="button"
                onClick={() => setOffset(offset + PAGE_SIZE)}
                disabled={offset + PAGE_SIZE >= total || loading}
                className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 px-3 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
                <ChevronRight size={15} />
              </button>
              <button
                type="button"
                onClick={() => {
                  setOffset(0);
                  setRefreshKey((value) => value + 1);
                }}
                disabled={loading}
                aria-label="Refresh activity history"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-50 disabled:opacity-40"
              >
                <RefreshCw size={15} />
              </button>
            </div>
          </div>
        </section>
      </div>
    </DashboardLayout>
  );
}
