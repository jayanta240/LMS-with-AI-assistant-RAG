"use client";

import { useEffect, useState } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { AlertCircle, CheckCircle2, ImagePlus, Loader2, RefreshCw, Upload, X } from "lucide-react";

type Department = { id: number; department_name: string };
type Issue = {
  id: number;
  image_url: string;
  problem: string;
  solution: string;
  created_at: string | null;
  visibility_scope?: "company" | "department";
  department_names?: string[];
};

const API = process.env.NEXT_PUBLIC_API_URL || (typeof window !== "undefined" ? window.location.origin : "");

export default function IssuesPage() {
  const [issues, setIssues] = useState<Issue[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [problem, setProblem] = useState("");
  const [solution, setSolution] = useState("");
  const [departments, setDepartments] = useState<Department[]>([]);
  const [visibilityScope, setVisibilityScope] = useState<"company" | "department">("company");
  const [selectedDepartmentIds, setSelectedDepartmentIds] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadIssues() {
    setLoading(true);
    setError("");
    try {
      const token = localStorage.getItem("token") || "";
      const response = await fetch(`${API}/api/issues`, { headers: { Authorization: `Bearer ${token}` } });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.detail || "Unable to load issue images.");
      setIssues(Array.isArray(data) ? data : []);
    } catch (err: any) {
      setError(err?.message || "Unable to load issue images.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if ((localStorage.getItem("role") || "") !== "company_admin") {
      window.location.replace("/dashboard");
      return;
    }
    loadIssues();
    loadDepartments();
  }, []);

  async function loadDepartments() {
    try {
      const token = localStorage.getItem("token") || "";
      const companyId = localStorage.getItem("company_id") || "";
      const response = await fetch(`${API}/api/companies/${companyId}/departments`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json().catch(() => []);
      if (response.ok) setDepartments(Array.isArray(data) ? data : []);
    } catch {
      setDepartments([]);
    }
  }

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  function chooseFile(next: File | null) {
    if (preview) URL.revokeObjectURL(preview);
    setFile(next);
    setPreview(next ? URL.createObjectURL(next) : "");
    setError("");
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file || !problem.trim() || !solution.trim()) {
      setError("Select an image and enter both the problem name and solution.");
      return;
    }
    if (visibilityScope === "department" && selectedDepartmentIds.length === 0) {
      setError("Select at least one department that can access this issue image.");
      return;
    }
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("problem", problem.trim());
      form.append("solution", solution.trim());
      form.append("visibility_scope", visibilityScope);
      form.append("department_ids", JSON.stringify(visibilityScope === "department" ? selectedDepartmentIds : []));
      const token = localStorage.getItem("token") || "";
      const response = await fetch(`${API}/api/upload-issue`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: form,
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.success) throw new Error(data?.detail || "Could not save this issue image.");
      setSuccess("Issue image saved to the AI Assistant knowledge base.");
      setProblem("");
      setSolution("");
      setVisibilityScope("company");
      setSelectedDepartmentIds([]);
      chooseFile(null);
      await loadIssues();
    } catch (err: any) {
      setError(err?.message || "Upload failed.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-amber-600">AI Assistant Knowledge</p>
            <h1 className="mt-1 text-3xl font-bold text-slate-900">Issue Images</h1>
            <p className="mt-1 text-sm text-slate-500">Teach the assistant to recognize a problem from an image and return its saved solution.</p>
          </div>
          <button type="button" onClick={loadIssues} disabled={loading} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-50">
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} /> Refresh
          </button>
        </div>

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
          <form onSubmit={handleSubmit} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600"><ImagePlus size={20} /></div>
              <div><h2 className="font-semibold text-slate-900">Add issue image</h2><p className="text-xs text-slate-500">Upload a reference image with its answer</p></div>
            </div>

            <label className="flex min-h-48 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 text-center hover:border-amber-400 hover:bg-amber-50/30">
              {preview ? <img src={preview} alt="Selected issue reference" className="max-h-64 w-full object-contain" /> : <><ImagePlus size={32} className="mb-3 text-slate-400" /><span className="text-sm font-semibold text-slate-700">Choose an image</span><span className="mt-1 text-xs text-slate-500">PNG, JPG or WEBP · up to 10 MB</span></>}
              <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="hidden" onChange={e => chooseFile(e.target.files?.[0] || null)} />
            </label>
            {file && <div className="mt-2 flex items-center justify-between text-xs text-slate-500"><span className="truncate">{file.name}</span><button type="button" onClick={() => chooseFile(null)} className="rounded p-1 hover:bg-slate-100" aria-label="Remove image"><X size={15}/></button></div>}

            <div className="mt-5 space-y-4">
              <div><label className="mb-1.5 block text-sm font-medium text-slate-700">Problem name</label><input value={problem} onChange={e => setProblem(e.target.value)} placeholder="e.g. Network cable disconnected" className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100" /></div>
              <div><label className="mb-1.5 block text-sm font-medium text-slate-700">Solution / Answer</label><textarea value={solution} onChange={e => setSolution(e.target.value)} rows={5} placeholder="Describe the steps to resolve this problem..." className="w-full resize-y rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100" /></div>
              <div className="rounded-xl border border-slate-200 p-4">
                <label className="mb-2 block text-sm font-medium text-slate-700">Who can see and use this issue image?</label>
                <div className="space-y-2">
                  <label className="flex cursor-pointer items-start gap-2 text-sm text-slate-700">
                    <input type="radio" name="issue-visibility" value="company" checked={visibilityScope === "company"} onChange={() => setVisibilityScope("company")} className="mt-0.5" />
                    <span><strong>Whole company</strong><span className="block text-xs text-slate-500">All employees in your company can use this reference.</span></span>
                  </label>
                  <label className="flex cursor-pointer items-start gap-2 text-sm text-slate-700">
                    <input type="radio" name="issue-visibility" value="department" checked={visibilityScope === "department"} onChange={() => setVisibilityScope("department")} className="mt-0.5" />
                    <span><strong>Selected departments</strong><span className="block text-xs text-slate-500">Only employees in the departments selected below can use it.</span></span>
                  </label>
                </div>
                {visibilityScope === "department" && (
                  <div className="mt-3 space-y-2 rounded-lg bg-slate-50 p-3">
                    {departments.length === 0 ? <p className="text-xs text-amber-700">No departments found. Create company departments before selecting this option.</p> : departments.map(department => (
                      <label key={department.id} className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
                        <input type="checkbox" checked={selectedDepartmentIds.includes(department.id)} onChange={event => setSelectedDepartmentIds(current => event.target.checked ? [...current, department.id] : current.filter(id => id !== department.id))} />
                        {department.department_name}
                      </label>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {error && <div className="mt-4 flex gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700"><AlertCircle size={17} className="mt-0.5 shrink-0"/>{error}</div>}
            {success && <div className="mt-4 flex gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700"><CheckCircle2 size={17} className="mt-0.5 shrink-0"/>{success}</div>}
            <button type="submit" disabled={saving || !file || !problem.trim() || !solution.trim()} className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold shadow-sm transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50" style={{ backgroundColor: "var(--brand-primary)", color: "var(--brand-primary-text)" }}>
              {saving ? <><Loader2 size={17} className="animate-spin"/> Saving image and training match...</> : <><Upload size={17}/> Save to AI knowledge base</>}
            </button>
          </form>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-5 flex items-center justify-between gap-3"><div><h2 className="font-semibold text-slate-900">Saved issue images</h2><p className="mt-1 text-xs text-slate-500">Reference images available for visual matching</p></div><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">{issues.length} saved</span></div>
            {loading ? <div className="flex items-center justify-center py-16 text-sm text-slate-500"><Loader2 size={18} className="mr-2 animate-spin"/> Loading issue images...</div> : issues.length === 0 ? <div className="rounded-xl border border-dashed border-slate-200 py-14 text-center"><ImagePlus size={30} className="mx-auto text-slate-300"/><p className="mt-3 text-sm font-semibold text-slate-700">No issue images yet</p><p className="mt-1 text-xs text-slate-500">Add your first reference image to train visual matching.</p></div> : <div className="grid gap-4 sm:grid-cols-2">
              {issues.map(issue => <article key={issue.id} className="overflow-hidden rounded-xl border border-slate-200">
                <div className="flex h-36 items-center justify-center bg-slate-50"><img src={issue.image_url} alt={issue.problem} className="h-full w-full object-contain"/></div>
                <div className="space-y-2 p-4"><h3 className="text-sm font-semibold text-slate-900">{issue.problem}</h3><p className="line-clamp-4 whitespace-pre-wrap text-xs leading-5 text-slate-600">{issue.solution}</p><p className="text-[11px] text-slate-400">{issue.visibility_scope === "department" ? `Departments: ${(issue.department_names || []).join(", ") || "Selected departments"}` : "Whole company"} · {issue.created_at ? new Date(issue.created_at).toLocaleDateString() : ""}</p></div>
              </article>)}
            </div>}
          </section>
        </div>
        <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-4 text-sm text-blue-900"><strong>How it works:</strong> When an employee attaches a similar image in the AI Assistant chat, the system searches these reference images and returns the matching problem name and saved solution.</div>
      </div>
    </DashboardLayout>
  );
}
