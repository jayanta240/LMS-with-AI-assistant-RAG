"use client";

import { useEffect, useState } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import {
  FileText,
  Film,
  Trash2,
  RefreshCw,
  ExternalLink,
} from "lucide-react";

import {
  getFiles,
  deleteFile,
} from "@/lib/course-api";
import PageLoadingSkeleton from "@/components/common/PageLoadingSkeleton";

type FileItem = {
  id: number;
  filename: string;
  filetype: string;
  cloudinary_url: string;
  size_mb: number;
  uploaded_at: string;
  company_id?: number;
};
type RejectedFile = {
  id: number;
  filename: string;
  size_mb: number;
  uploaded_at: string | null;
  department: string | null;
  uploaded_by: string;
  rejection_reason: string;
  rejected_by: string;
};

export default function FilesPage() {

  const [files, setFiles] = useState<FileItem[]>([]);
  const [rejectedFiles, setRejectedFiles] = useState<RejectedFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [role, setRole] = useState("");

  async function loadFiles() {

    try {

      setLoading(true);

      const data = await getFiles();

      setFiles(Array.isArray(data) ? data : []);

      if ((localStorage.getItem("role") || "") === "company_admin") {
        const token = localStorage.getItem("token") || "";
        const api = process.env.NEXT_PUBLIC_API_URL || window.location.origin;
        const rejectedResponse = await fetch(api + "/api/assistant-uploads/rejected", {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!rejectedResponse.ok) {
          const errorData = await rejectedResponse.json();
          throw new Error(errorData?.detail || "Unable to load rejected documents.");
        }
        const rejectedData = await rejectedResponse.json();
        setRejectedFiles(Array.isArray(rejectedData) ? rejectedData : []);
      } else {
        setRejectedFiles([]);
      }

    } catch (error) {

      console.error(
        "Failed to load files:",
        error
      );

      setFiles([]);
      setRejectedFiles([]);

    } finally {

      setLoading(false);

    }

  }

  useEffect(() => {

    setRole(localStorage.getItem("role") || "");
    loadFiles();

  }, []);

  async function handleDelete(file: FileItem) {

    const confirmed =
      window.confirm(
        `Delete "${file.filename}" permanently?

This removes the file record from the database and its associated stored knowledge where supported.`
      );

    if (!confirmed) {
      return;
    }

    try {

      setDeletingId(file.id);

      await deleteFile(file.id);

      await loadFiles();

    } catch (error: any) {

      alert(
        error?.message ||
        "Failed to delete file."
      );

    } finally {

      setDeletingId(null);

    }

  }

  return (

    <DashboardLayout>

      <div className="space-y-6">

        <div>

          <p className="text-sm font-semibold text-amber-600">
            Knowledge Management
          </p>

          <h1 className="mt-1 text-3xl font-bold text-slate-900">
            Files & Documents
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            View the knowledge files available to your organization.
          </p>

        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

          <div className="flex items-center justify-between">

            <p className="text-sm text-slate-600">
              Total files
              {" "}
              <span className="font-semibold text-slate-900">
                {files.length}
              </span>
            </p>

            <button
              type="button"
              onClick={loadFiles}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              <RefreshCw size={15} />
              Refresh
            </button>

          </div>

        </div>

        {loading ? (

<PageLoadingSkeleton title="Loading knowledge files" variant="cards" rows={6} />

        ) : files.length === 0 ? (

          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
            <FileText
              size={36}
              className="mx-auto text-slate-300"
            />

            <h2 className="mt-4 text-base font-semibold text-slate-800">
              No uploaded files found
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Upload a PDF, DOCX, or supported video from AI Assistant.
            </p>
          </div>

        ) : (

          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">

            {files.map((file) => {

              const isVideo =
                file.filetype === "video";

              const isPdf =
                file.filename?.toLowerCase().endsWith(".pdf");

              return (

                <div
                  key={file.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >

                  <div className="flex items-start justify-between gap-3">

                    <div className="flex min-w-0 items-center gap-3">

                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">

                        {isVideo
                          ? <Film size={20} />
                          : <FileText size={20} />
                        }

                      </div>

                      <div className="min-w-0">

                        <p className="truncate font-semibold text-slate-900">
                          {file.filename}
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          {file.filetype}
                          {" • "}
                          {file.size_mb ?? 0} MB
                        </p>

                      </div>

                    </div>

                    {(role === "super_admin" || role === "company_admin") && (
                      <button
                        type="button"
                        disabled={deletingId === file.id}
                        onClick={() => handleDelete(file)}
                        className="rounded-lg p-2 text-red-500 hover:bg-red-50 disabled:opacity-50"
                        title="Delete file"
                      >
                        <Trash2 size={16} />
                      </button>
                    )}

                  </div>

                  <p className="mt-4 text-xs text-slate-400">
                    Uploaded{" "}
                    {file.uploaded_at
                      ? new Date(file.uploaded_at).toLocaleString()
                      : "-"}
                  </p>

                  {isPdf && file.cloudinary_url ? (

                    <a
                      href={file.cloudinary_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:border-amber-300 hover:bg-amber-50 hover:text-amber-700"
                    >
                      <ExternalLink size={16} />
                      Open PDF
                    </a>

                  ) : null}

                  {isVideo && file.cloudinary_url ? (

                    <video
                      controls
                      className="mt-4 w-full rounded-xl"
                    >
                      <source
                        src={file.cloudinary_url}
                        type="video/mp4"
                      />
                    </video>

                  ) : null}

                </div>

              );

            })}

          </div>

        )}


        {role === "company_admin" && rejectedFiles.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Rejected documents</h2>
                <p className="mt-1 text-sm text-slate-500">Materials rejected during the approval process, with the approver's reason.</p>
              </div>
              <span className="rounded-full bg-rose-100 px-3 py-1 text-xs font-semibold text-rose-700">{rejectedFiles.length} rejected</span>
            </div>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {rejectedFiles.map((file) => (
                <div key={file.id} className="rounded-2xl border border-rose-200 bg-white p-5 shadow-sm">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-slate-900">{file.filename}</p>
                      <p className="mt-1 text-xs text-slate-500">{file.department || "Company-wide"} · Uploaded by {file.uploaded_by}</p>
                    </div>
                    <span className="shrink-0 rounded-full bg-rose-100 px-2.5 py-1 text-[11px] font-semibold text-rose-700">Rejected</span>
                  </div>
                  <div className="mt-4 rounded-xl bg-rose-50 p-3">
                    <p className="text-xs font-semibold text-rose-800">Rejected by {file.rejected_by}</p>
                    <p className="mt-1 whitespace-pre-wrap text-sm text-rose-900">{file.rejection_reason || "No reason was recorded."}</p>
                  </div>
                  <p className="mt-3 text-xs text-slate-400">Submitted {file.uploaded_at ? new Date(file.uploaded_at).toLocaleString() : "-"}</p>
                  <button type="button" onClick={async () => {
                    const previewWindow = window.open("about:blank", "_blank");
                    if (!previewWindow) {
                      alert("Please allow pop-ups to view rejected material.");
                      return;
                    }
                    try {
                      const token = localStorage.getItem("token") || "";
                      const api = process.env.NEXT_PUBLIC_API_URL || window.location.origin;
                      const response = await fetch(api + `/api/assistant-uploads/${file.id}/file`, { headers: { Authorization: `Bearer ${token}` } });
                      if (!response.ok) { const data = await response.json(); throw new Error(data?.detail || "Unable to open rejected material."); }
                      const url = URL.createObjectURL(await response.blob());
                      previewWindow.location.href = url;
                      window.setTimeout(() => URL.revokeObjectURL(url), 60000);
                    } catch (error: any) {
                      previewWindow.close();
                      alert(error?.message || "Unable to open rejected material.");
                    }
                  }} className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-rose-200 px-4 py-2.5 text-sm font-medium text-rose-700 hover:bg-rose-50">
                    <ExternalLink size={16} /> View rejected material
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

    </DashboardLayout>

  );

}
