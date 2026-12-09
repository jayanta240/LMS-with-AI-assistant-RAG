"use client";

import { useEffect, useMemo, useState } from "react";
import { CalendarClock, Search, RefreshCw, Award, AlertTriangle, CheckCircle2, Clock3, ExternalLink } from "lucide-react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import PageHeader from "@/components/common/PageHeader";
import PageLoadingSkeleton from "@/components/common/PageLoadingSkeleton";

type Certificate = {
  id: number;
  certificate_number: string;
  user_id: number;
  employee_id?: string | null;
  user_name: string;
  course_title: string;
  issued_at: string;
  expires_at?: string | null;
  expiry_status: "no_expiry" | "expired" | "expiring_soon" | "active";
  pdf_url?: string | null;
  status?: string;
};

function formatDate(value?: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function daysUntil(value?: string | null) {
  if (!value) return null;
  const expiry = new Date(value);
  if (Number.isNaN(expiry.getTime())) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  expiry.setHours(0, 0, 0, 0);
  return Math.ceil((expiry.getTime() - today.getTime()) / 86400000);
}

function StatusPill({ certificate }: { certificate: Certificate }) {
  const status = certificate.expiry_status;
  const styles = status === "expired" ? "bg-red-50 text-red-700" : status === "expiring_soon" ? "bg-amber-50 text-amber-800" : status === "no_expiry" ? "bg-slate-100 text-slate-700" : "bg-emerald-50 text-emerald-700";
  const label = status === "expired" ? "Expired" : status === "expiring_soon" ? "Expiring soon" : status === "no_expiry" ? "No expiry" : "Valid";
  return <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${styles}`}>{label}</span>;
}

export default function CertificateManagementPage() {
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");

  async function load(isRefresh = false) {
    if (isRefresh) setRefreshing(true); else setLoading(true);
    setError("");
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || window.location.origin}/api/company-certificates`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.detail || "Could not load company certificates.");
      setCertificates(Array.isArray(data?.certificates) ? data.certificates : []);
    } catch (e: any) {
      setError(e?.message || "Could not load company certificates.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => { load(); }, []);

  const counts = useMemo(() => ({
    total: certificates.length,
    valid: certificates.filter(c => c.expiry_status === "active" || c.expiry_status === "no_expiry").length,
    soon: certificates.filter(c => c.expiry_status === "expiring_soon").length,
    expired: certificates.filter(c => c.expiry_status === "expired").length,
  }), [certificates]);

  const visible = useMemo(() => certificates.filter(c => {
    const matchesFilter = filter === "all" || c.expiry_status === filter || (filter === "active" && c.expiry_status === "no_expiry");
    const needle = query.trim().toLowerCase();
    const matchesQuery = !needle || [c.user_name, c.employee_id, c.course_title, c.certificate_number].some(v => String(v || "").toLowerCase().includes(needle));
    return matchesFilter && matchesQuery;
  }), [certificates, filter, query]);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <PageHeader title="Certificate Management" description="Monitor employee certificates, validity, expiry dates, and upcoming renewals across your company." />
          <button type="button" onClick={() => load(true)} disabled={loading || refreshing} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-50">
            <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} /> Refresh
          </button>
        </div>

        {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

        {loading ? <PageLoadingSkeleton title="Loading company certificates" variant="cards" rows={3} /> : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><p className="text-sm text-slate-500">Total certificates</p><Award className="text-slate-400" size={20} /></div><p className="mt-3 text-3xl font-bold text-slate-900">{counts.total}</p></div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><p className="text-sm text-slate-500">Valid</p><CheckCircle2 className="text-emerald-600" size={20} /></div><p className="mt-3 text-3xl font-bold text-emerald-700">{counts.valid}</p></div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><p className="text-sm text-slate-500">Expiring soon (30 days)</p><Clock3 className="text-amber-600" size={20} /></div><p className="mt-3 text-3xl font-bold text-amber-700">{counts.soon}</p></div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><p className="text-sm text-slate-500">Expired</p><AlertTriangle className="text-red-600" size={20} /></div><p className="mt-3 text-3xl font-bold text-red-700">{counts.expired}</p></div>
            </div>

            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4">
                <div><h2 className="font-semibold text-slate-900">Employee certificates</h2><p className="mt-1 text-xs text-slate-500">Renewal due date is the certificate expiry date.</p></div>
                <div className="flex flex-wrap gap-2">
                  <div className="relative"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search employee or course" className="w-64 max-w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-slate-400" /></div>
                  <select value={filter} onChange={e => setFilter(e.target.value)} className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 outline-none"><option value="all">All statuses</option><option value="active">Valid</option><option value="expiring_soon">Expiring soon</option><option value="expired">Expired</option><option value="no_expiry">No expiry</option></select>
                </div>
              </div>

              {visible.length === 0 ? <div className="p-10 text-center"><CalendarClock size={28} className="mx-auto text-slate-300" /><p className="mt-3 font-semibold text-slate-700">{certificates.length === 0 ? "No certificates issued yet" : "No matching certificates"}</p><p className="mt-1 text-sm text-slate-500">{certificates.length === 0 ? "Certificates issued to your company employees will appear here." : "Try changing your search or status filter."}</p></div> : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[900px] text-left text-sm">
                    <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-5 py-3 font-semibold">Employee</th><th className="px-5 py-3 font-semibold">Certificate / Course</th><th className="px-5 py-3 font-semibold">Issue date</th><th className="px-5 py-3 font-semibold">Validity / Renewal due</th><th className="px-5 py-3 font-semibold">Status</th><th className="px-5 py-3 font-semibold">Certificate</th></tr></thead>
                    <tbody className="divide-y divide-slate-100">
                      {visible.map(c => {
                        const remaining = daysUntil(c.expires_at);
                        return <tr key={c.id} className="hover:bg-slate-50/70">
                          <td className="px-5 py-4"><p className="font-semibold text-slate-900">{c.user_name}</p><p className="mt-0.5 text-xs text-slate-500">Employee ID: {c.employee_id || "—"}</p></td>
                          <td className="px-5 py-4"><p className="font-medium text-slate-800">{c.course_title}</p><p className="mt-0.5 text-xs text-slate-500">{c.certificate_number}</p></td>
                          <td className="px-5 py-4 whitespace-nowrap text-slate-600">{formatDate(c.issued_at)}</td>
                          <td className="px-5 py-4 whitespace-nowrap"><p className="font-medium text-slate-800">{c.expires_at ? formatDate(c.expires_at) : "No expiry configured"}</p>{remaining !== null && <p className={`mt-0.5 text-xs ${remaining < 0 ? "text-red-600" : remaining <= 30 ? "text-amber-700" : "text-slate-500"}`}>{remaining < 0 ? `Expired ${Math.abs(remaining)} days ago` : remaining === 0 ? "Expires today" : `Renew in ${remaining} days`}</p>}</td>
                          <td className="px-5 py-4"><StatusPill certificate={c} /></td>
                          <td className="px-5 py-4">{c.pdf_url ? <a href={c.pdf_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 font-semibold text-blue-700 hover:underline">View PDF <ExternalLink size={13} /></a> : <span className="text-xs text-slate-400">Unavailable</span>}</td>
                        </tr>;
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
