"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CalendarClock, Save, FileImage, Check, Palette, UploadCloud, Trash2, FileText, RefreshCw } from "lucide-react";
import DashboardLayout from "@/components/layout/DashboardLayout";

const BASE = process.env.NEXT_PUBLIC_API_URL || (typeof window !== "undefined" ? window.location.origin : "http://localhost:8000");
const ACCEPTED = ".pdf,.png,.jpg,.jpeg,.webp,.svg,.doc,.docx,.odt,.rtf,.ppt,.pptx,.odp";
const FORMAT_HELP = "PDF, PNG, JPG, JPEG, WEBP, SVG, DOC, DOCX, ODT, RTF, PPT, PPTX and ODP · Max 20 MB";

type Tab = "template" | "expiry";
type Template = { original_url: string; pdf_url: string; original_filename: string; file_extension: string; file_size: number; updated_at: string | null; is_active?: boolean };

export default function CertificateManagementSettingsPage() {
  const [tab, setTab] = useState<Tab>("template");
  const [validity, setValidity] = useState("none");
  const [customDays, setCustomDays] = useState("365");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [template, setTemplate] = useState<Template | null>(null);
  const [templateMode, setTemplateMode] = useState<"default" | "uploaded">("default");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function apiHeaders() {
    const token = localStorage.getItem("token");
    return { Authorization: `Bearer ${token || ""}` };
  }

  async function loadSettings() {
    setLoading(true);
    setError("");
    try {
      const headers = await apiHeaders();
      const [expiryResponse, templateResponse] = await Promise.all([
        fetch(`${BASE}/api/company/certificate-expiry-settings`, { headers, cache: "no-store" }),
        fetch(`${BASE}/api/company/certificate-template`, { headers, cache: "no-store" }),
      ]);
      const expiryData = await expiryResponse.json();
      const templateData = await templateResponse.json();
      if (!expiryResponse.ok) throw new Error(expiryData?.detail || "Could not load certificate expiry settings.");
      if (!templateResponse.ok) throw new Error(templateData?.detail || "Could not load certificate template.");
      const days = expiryData?.settings?.validity_days;
      if (days == null) setValidity("none");
      else if ([180, 365, 730].includes(days)) setValidity(String(days));
      else { setValidity("custom"); setCustomDays(String(days)); }
      setTemplate(templateData?.template || null);
      setTemplateMode(templateData?.template?.is_active ? "uploaded" : "default");
    } catch (err: any) {
      setError(err?.message || "Could not load certificate settings.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadSettings(); }, []);

  async function uploadTemplate(file?: File) {
    if (!file) return;
    setMessage(""); setError("");
    if (file.size > 20 * 1024 * 1024) { setError("Choose a file smaller than 20 MB."); return; }
    setUploading(true);
    try {
      const headers = await apiHeaders();
      const body = new FormData();
      body.append("template_file", file);
      const response = await fetch(`${BASE}/api/company/certificate-template`, { method: "POST", headers, body });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.detail || "Template upload failed.");
      setTemplate(data.template);
      setTemplateMode("uploaded");
      setMessage("Certificate template uploaded and selected. Newly issued certificates will use this design.");
    } catch (err: any) {
      setError(err?.message || "Could not upload certificate template.");
    } finally {
      setUploading(false);
    }
  }

  async function saveTemplateMode(mode: "default" | "uploaded") {
    if (mode === "uploaded" && !template) {
      setError("Upload a company template before selecting this option.");
      return;
    }
    setSaving(true); setMessage(""); setError("");
    try {
      const headers = await apiHeaders();
      const response = await fetch(`${BASE}/api/company/certificate-template/selection`, {
        method: "PUT",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ mode }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.detail || "Could not update certificate generation option.");
      setTemplate(data.template || template);
      setTemplateMode(data.mode === "uploaded" ? "uploaded" : "default");
      setMessage(mode === "default"
        ? "The original automatic LMS certificate format is selected. Your uploaded template is kept for later."
        : "Your uploaded company certificate template is selected for newly generated certificates.");
    } catch (err: any) {
      setError(err?.message || "Could not update certificate generation option.");
    } finally {
      setSaving(false);
    }
  }

  async function removeTemplate() {
    if (!window.confirm("Remove the uploaded company certificate template? New certificates will use the LMS default design.")) return;
    setRemoving(true); setMessage(""); setError("");
    try {
      const headers = await apiHeaders();
      const response = await fetch(`${BASE}/api/company/certificate-template`, { method: "DELETE", headers });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.detail || "Could not remove template.");
      setTemplate(null);
      setTemplateMode("default");
      setMessage("Company template removed. The default LMS certificate design is active.");
    } catch (err: any) { setError(err?.message || "Could not remove template."); }
    finally { setRemoving(false); }
  }

  async function saveExpiry() {
    setSaving(true); setMessage(""); setError("");
    try {
      const days = validity === "none" ? null : validity === "custom" ? Number(customDays) : Number(validity);
      if (days !== null && (!Number.isInteger(days) || days <= 0)) throw new Error("Enter a valid number of days.");
      const headers = await apiHeaders();
      const response = await fetch(`${BASE}/api/company/certificate-expiry-settings`, {
        method: "PUT", headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ validity_days: days }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.detail || "Could not save settings.");
      setMessage("Certificate validity settings saved. They apply to newly issued certificates.");
    } catch (err: any) { setError(err?.message || "Could not save settings."); }
    finally { setSaving(false); }
  }

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-5xl space-y-6">
        <div>
          <Link href="/dashboard/settings" className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-800"><ArrowLeft size={16} /> Back to Settings</Link>
          <p className="mt-5 text-sm font-semibold" style={{ color: "var(--brand-accent)" }}>Configuration</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">Certificate Management</h1>
          <p className="mt-2 text-sm text-slate-500">Upload your company's certificate design and manage certificate validity.</p>
        </div>

        <div className="flex flex-wrap gap-2 border-b border-slate-200">
          <button type="button" onClick={() => { setTab("template"); setMessage(""); setError(""); }} className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition ${tab === "template" ? "border-[var(--brand-primary)] text-slate-900" : "border-transparent text-slate-500 hover:text-slate-800"}`}><FileImage size={17} /> Template</button>
          <button type="button" onClick={() => { setTab("expiry"); setMessage(""); setError(""); }} className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition ${tab === "expiry" ? "border-[var(--brand-primary)] text-slate-900" : "border-transparent text-slate-500 hover:text-slate-800"}`}><CalendarClock size={17} /> Expiry</button>
        </div>

        {tab === "template" ? (
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl" style={{ backgroundColor: "color-mix(in srgb, var(--brand-primary) 10%, white)", color: "var(--brand-primary)" }}><Palette size={21} /></div>
                <div><h2 className="font-semibold text-slate-900">Company certificate template</h2><p className="mt-1 max-w-2xl text-sm leading-6 text-slate-500">Choose the original automatic LMS certificate design or upload your company’s own template. The selected design is used for newly generated certificates.</p></div>
              </div>
              {template && <span className="inline-flex h-fit items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700"><Check size={13} /> Active company template</span>}
            </div>

            <div className="mt-6 grid gap-3 md:grid-cols-2">
              <button type="button" onClick={() => void saveTemplateMode("default")} disabled={saving} className={`rounded-xl border-2 p-4 text-left transition ${templateMode === "default" ? "border-[var(--brand-primary)] bg-[color-mix(in_srgb,var(--brand-primary)_7%,white)]" : "border-slate-200 bg-white hover:border-slate-300"}`}>
                <span className="flex items-center justify-between gap-2"><span className="text-sm font-semibold text-slate-900">Use previous LMS format</span>{templateMode === "default" && <Check size={17} style={{ color: "var(--brand-primary)" }} />}</span>
                <span className="mt-2 block text-xs leading-5 text-slate-500">Keep using the certificate design the LMS automatically generates. No upload required.</span>
              </button>
              <button type="button" onClick={() => void saveTemplateMode("uploaded")} disabled={saving || !template} className={`rounded-xl border-2 p-4 text-left transition ${templateMode === "uploaded" ? "border-[var(--brand-primary)] bg-[color-mix(in_srgb,var(--brand-primary)_7%,white)]" : "border-slate-200 bg-white hover:border-slate-300"} disabled:cursor-not-allowed disabled:opacity-60`}>
                <span className="flex items-center justify-between gap-2"><span className="text-sm font-semibold text-slate-900">Use uploaded company template</span>{templateMode === "uploaded" && <Check size={17} style={{ color: "var(--brand-primary)" }} />}</span>
                <span className="mt-2 block text-xs leading-5 text-slate-500">{template ? "Generate certificates using your uploaded design." : "Upload a template below to enable this option."}</span>
              </button>
            </div>

            <div className="mt-6 grid gap-5 lg:grid-cols-[1.35fr_1fr]">
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                {template ? (
                  <iframe title="Certificate template preview" src={template.pdf_url} className="h-[360px] w-full bg-white" />
                ) : (
                  <div className="flex min-h-[300px] flex-col items-center justify-center p-8 text-center">
                    <FileText size={42} className="text-slate-300" />
                    <p className="mt-3 text-sm font-semibold text-slate-700">No custom template uploaded</p>
                    <p className="mt-1 text-xs text-slate-500">The LMS default certificate design is currently being used.</p>
                  </div>
                )}
                <div className="border-t border-slate-200 px-4 py-2 text-center text-xs text-slate-500">{template ? "Converted certificate background preview" : "Template preview will appear here after upload"}</div>
              </div>

              <div className="space-y-4">
                <label className="flex cursor-pointer flex-col items-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-5 py-7 text-center transition hover:border-slate-400 hover:bg-slate-100">
                  <UploadCloud size={30} className="text-slate-500" />
                  <span className="mt-3 text-sm font-semibold text-slate-800">{uploading ? "Uploading and converting…" : template ? "Replace certificate template" : "Upload certificate template"}</span>
                  <span className="mt-1 text-xs text-slate-500">Select a file from your device</span>
                  <input type="file" accept={ACCEPTED} disabled={uploading} className="sr-only" onChange={event => { const file = event.target.files?.[0]; void uploadTemplate(file); event.currentTarget.value = ""; }} />
                </label>
                <p className="text-xs leading-5 text-slate-500">{FORMAT_HELP}</p>
                {template && <div className="rounded-xl border border-slate-200 p-4">
                  <p className="text-sm font-semibold text-slate-800">Current uploaded file</p>
                  <p className="mt-2 break-all text-sm text-slate-600">{template.original_filename}</p>
                  <p className="mt-1 text-xs text-slate-500">{template.file_extension.toUpperCase()} · {(template.file_size / (1024 * 1024)).toFixed(2)} MB</p>
                  <a href={template.original_url} target="_blank" rel="noreferrer" className="mt-3 inline-block text-xs font-semibold underline" style={{ color: "var(--brand-primary)" }}>Download original file</a>
                  <button type="button" disabled={removing || uploading} onClick={removeTemplate} className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-red-600 disabled:opacity-50"><Trash2 size={15} />{removing ? "Removing…" : "Remove template"}</button>
                </div>}
              </div>
            </div>

            <div className="mt-6 grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">Sample certificate format</p>
                    <p className="mt-1 text-xs leading-5 text-slate-500">Use this sample as a starting point for your company's design. It shows where the LMS places employee and course details.</p>
                  </div>
                  <a href="/templates/certificate-template-sample.svg" download="certificate-template-sample.svg" className="inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-white" style={{ backgroundColor: "var(--brand-primary)" }}>
                    <FileText size={14} /> Download sample
                  </a>
                </div>
                <div className="mt-4 overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                  <img src="/templates/certificate-template-sample.svg" alt="Sample landscape certificate layout showing company branding, employee name, course name, issue date and certificate ID placement" className="block h-auto w-full" />
                </div>
                <p className="mt-2 text-xs text-slate-500">The sample is an editable SVG and can also be uploaded as a starting template.</p>
              </div>
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                <p className="text-sm font-semibold text-amber-900">How to prepare your template</p>
                <ol className="mt-3 list-decimal space-y-2 pl-4 text-xs leading-5 text-amber-900">
                  <li>Download the sample and open it in a design tool or vector editor.</li>
                  <li>Replace the sample company name/logo and adjust colours, borders and decorative elements.</li>
                  <li>Keep the centre area clear for the employee name and course title.</li>
                  <li>Keep the bottom area clear for issue date, certificate ID and expiry date.</li>
                  <li>Export or save the finished design in any supported format and upload it above.</li>
                </ol>
                <div className="mt-4 rounded-lg bg-white/70 p-3 text-xs leading-5 text-amber-900">
                  <strong>Important:</strong> The LMS places the employee name around 56% of the page height from the bottom, the course name around 43%, and issue details near the bottom. Keep these positions free of logos or artwork. Only the first page is used.
                </div>
              </div>
            </div>
          </section>
        ) : (
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-3"><div className="flex h-11 w-11 items-center justify-center rounded-xl" style={{ backgroundColor: "color-mix(in srgb, var(--brand-primary) 10%, white)", color: "var(--brand-primary)" }}><CalendarClock size={21} /></div><div><h2 className="font-semibold text-slate-900">Default certificate validity</h2><p className="text-sm text-slate-500">Existing certificates remain unchanged.</p></div></div>
            {loading ? <p className="mt-6 text-sm text-slate-500">Loading settings…</p> : <div className="mt-6 space-y-4">
              <label className="flex items-center gap-3 rounded-xl border border-slate-200 p-4"><input type="radio" name="validity" checked={validity === "none"} onChange={() => setValidity("none")} /><span><span className="block text-sm font-semibold text-slate-800">No expiry</span><span className="text-xs text-slate-500">Certificates remain valid indefinitely.</span></span></label>
              {[{ value: "180", label: "6 months" }, { value: "365", label: "1 year" }, { value: "730", label: "2 years" }].map(option => <label key={option.value} className="flex items-center gap-3 rounded-xl border border-slate-200 p-4"><input type="radio" name="validity" checked={validity === option.value} onChange={() => setValidity(option.value)} /><span className="text-sm font-semibold text-slate-800">{option.label}</span></label>)}
              <label className="flex items-center gap-3 rounded-xl border border-slate-200 p-4"><input type="radio" name="validity" checked={validity === "custom"} onChange={() => setValidity("custom")} /><span className="text-sm font-semibold text-slate-800">Custom duration</span></label>
              {validity === "custom" && <div className="ml-7 max-w-xs"><label htmlFor="custom-days" className="mb-1 block text-xs font-medium text-slate-600">Validity in days</label><input id="custom-days" type="number" min="1" value={customDays} onChange={event => setCustomDays(event.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-500" /></div>}
            </div>}
            <div className="mt-6 flex justify-end"><button type="button" disabled={loading || saving} onClick={saveExpiry} className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50" style={{ backgroundColor: "var(--brand-primary)" }}><Save size={16} />{saving ? "Saving…" : "Save Settings"}</button></div>
          </section>
        )}
        {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        {message && <p className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">{message}</p>}
      </div>
    </DashboardLayout>
  );
}
