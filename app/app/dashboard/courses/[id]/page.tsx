"use client";

import {
  useEffect,
  useState,
} from "react";

import Link from "next/link";
import { useParams } from "next/navigation";

import DashboardLayout from "@/components/layout/DashboardLayout";
import ScormPackageManager from "@/components/scorm/ScormPackageManager";

import {
  getCourse,
  getCourseLessons,
  createLesson,
  getFiles,
} from "@/lib/course-api";

import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  FileText,
  Film,
  Hash,
  Link as LinkIcon,
  Plus,
  Save,
  Type,
  X,
} from "lucide-react";


type Lesson = {
  id: number;
  lesson_order: number;
  title: string;
  content_type: string;
  content_url: string;
  parent_lesson_id?: number | null;
};


type FileItem = {
  id: number;
  filename: string;
  filetype: string;
  cloudinary_url?: string;
};


type Course = {
  id: number;
  title: string;
  description?: string;
  thumbnail_url?: string;
  created_at?: string;
};


export default function CourseDetails() {

  const params = useParams();

  const courseId =
    Number(params.id);


  // ==========================================================
  // COURSE
  // ==========================================================

  const [course, setCourse] =
    useState<Course | null>(null);


  // ==========================================================
  // LESSONS
  // ==========================================================

  const [lessons, setLessons] =
    useState<Lesson[]>([]);


  // ==========================================================
  // FILES
  // ==========================================================

  const [files, setFiles] =
    useState<FileItem[]>([]);


  // ==========================================================
  // LESSON FORM
  // ==========================================================

  const [title, setTitle] =
    useState("");

  const [contentType, setContentType] =
    useState("video");

  const [selectedFile, setSelectedFile] =
    useState("");

  const [order, setOrder] =
    useState(1);

  const [parentLessonId, setParentLessonId] =
    useState<number | null>(null);

  const [moduleTitle, setModuleTitle] = useState("");
  const [showCreateModuleForm, setShowCreateModuleForm] = useState(false);
  const [expandedModules, setExpandedModules] = useState<number[]>([]);


  // ==========================================================
  // UI STATE
  // ==========================================================

  const [showCreateForm, setShowCreateForm] =
    useState(false);

  const [loading, setLoading] =
    useState(true);

  const [saving, setSaving] =
    useState(false);

  const [previewLesson, setPreviewLesson] =
    useState<Lesson | null>(null);

  const [role, setRole] = useState("");


  // ==========================================================
  // LOAD DATA
  // ==========================================================

  useEffect(() => {

    setRole(localStorage.getItem("role") || "");
    if (!courseId) {
      return;
    }

    loadCourse();
    loadLessons();
    loadFiles();

  }, [courseId]);


  async function loadCourse() {

    try {

      const data =
        await getCourse(courseId);

      if (
        data &&
        data.success === false
      ) {

        setCourse(null);

        return;
      }

      setCourse(data || null);

    } catch (error) {

      console.error(
        "Failed to load course:",
        error
      );

      setCourse(null);

    }

  }


  async function loadLessons() {

    try {

      setLoading(true);

      const data =
        await getCourseLessons(
          courseId
        );

      setLessons(
        Array.isArray(data)
          ? data
          : []
      );

    } catch (error) {

      console.error(
        "Failed to load lessons:",
        error
      );

      setLessons([]);

    } finally {

      setLoading(false);

    }

  }


  async function loadFiles() {

    try {

      const data =
        await getFiles();

      setFiles(
        Array.isArray(data)
          ? data
          : []
      );

    } catch (error) {

      console.error(
        "Failed to load files:",
        error
      );

      setFiles([]);

    }

  }


  // ==========================================================
  // ADD LESSON
  // ==========================================================

  async function addModule() {
    if (!moduleTitle.trim()) {
      alert("Module name is required.");
      return;
    }
    try {
      setSaving(true);
      const moduleOrder = lessons.filter((item) => !item.parent_lesson_id).length + 1;
      await createLesson({
        course_id: courseId,
        title: moduleTitle.trim(),
        content_type: "module",
        content_url: "",
        lesson_order: moduleOrder,
        parent_lesson_id: null,
      });
      setModuleTitle("");
      setShowCreateModuleForm(false);
      await loadLessons();
    } catch (error: any) {
      console.error("Failed to create module:", error);
      alert(error?.message || "Failed to create module.");
    } finally {
      setSaving(false);
    }
  }

  async function addLesson() {

    if (!title.trim()) {

      alert(
        "Sub module title is required."
      );

      return;

    }


    if (!parentLessonId) {
      alert("Please select a module for this sub module.");
      return;
    }

    if (!selectedFile) {
      alert("Please select an uploaded file.");
      return;
    }


    try {

      setSaving(true);

      await createLesson({

        course_id:
          courseId,

        title:
          title.trim(),

        content_type:
          contentType,

        content_url:
          selectedFile,

        lesson_order:
          order,

        parent_lesson_id: parentLessonId,

      });


      setTitle("");

      setSelectedFile("");
      setParentLessonId(null);

      setOrder(
        lessons.length + 2
      );

      setShowCreateForm(false);

      await loadLessons();

    } catch (error: any) {

      console.error(
        "Failed to create lesson:",
        error
      );

      alert(
        error?.message ||
        "Failed to create lesson."
      );

    } finally {

      setSaving(false);

    }

  }


  // ==========================================================
  // CONTENT ICON
  // ==========================================================

  function getContentIcon(
    contentType: string
  ) {

    switch (
      contentType.toLowerCase()
    ) {

      case "video":

        return (
          <Film size={19} />
        );

      case "pdf":

        return (
          <FileText size={19} />
        );

      case "text":

        return (
          <Type size={19} />
        );

      default:

        return (
          <BookOpen size={19} />
        );

    }

  }


  const rootLessons = lessons.filter((lesson) => !lesson.parent_lesson_id);
  const moduleItems = rootLessons.filter((module) =>
    module.content_type === "module" ||
    lessons.some((item) => Number(item.parent_lesson_id) === Number(module.id))
  );
  const toggleModule = (moduleId: number) => {
    setExpandedModules((current) => current.includes(moduleId) ? current.filter((id) => id !== moduleId) : [...current, moduleId]);
  };

  const playableLessonCount = lessons.filter((lesson) =>
    Boolean(lesson.parent_lesson_id) ||
    (!lesson.parent_lesson_id && lesson.content_type !== "module" &&
      !lessons.some((child) => Number(child.parent_lesson_id) === Number(lesson.id)))
  ).length;

  // ==========================================================
  // COURSE NOT FOUND
  // ==========================================================

  if (!loading && !course) {

    return (

      <DashboardLayout>

        <div className="flex min-h-[60vh] items-center justify-center">

          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">

            <BookOpen
              size={42}
              className="mx-auto text-slate-300"
            />

            <h2 className="mt-4 text-xl font-bold text-slate-900">
              Course not found
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              The requested course could not be loaded.
            </p>

            <Link
              href="/dashboard/courses"
              className="
                mt-6
                inline-flex
                items-center
                gap-2
                rounded-xl
                bg-slate-900
                px-5
                py-2.5
                text-sm
                font-semibold
                text-white
                hover:bg-slate-800
              "
            >

              <ArrowLeft size={16} />

              Back to Courses

            </Link>

          </div>

        </div>

      </DashboardLayout>

    );

  }


  return (

    <DashboardLayout>

      <div className="space-y-6">


        {/* ==================================================
            BACK BUTTON
           ================================================== */}

        <Link
          href="/dashboard/courses"
          className="
            inline-flex
            items-center
            gap-2
            text-sm
            font-medium
            text-slate-500
            transition
            hover:text-slate-900
          "
        >

          <ArrowLeft size={16} />

          Back to Course Library

        </Link>


        {/* ==================================================
            COURSE HEADER
           ================================================== */}

        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">

          <div className="grid lg:grid-cols-[260px_1fr]">


            {/* Thumbnail */}

            <div className="relative h-52 overflow-hidden rounded-t-2xl bg-gradient-to-br from-slate-800 via-slate-700 to-slate-900 lg:h-full lg:rounded-l-2xl lg:rounded-tr-none">

              {course?.thumbnail_url ? (

                <img
                  src={course.thumbnail_url}
                  alt={course.title}
                  className="h-full w-full object-cover"
                />

              ) : (

                <div className="flex h-full items-center justify-center">

                  <GraduationCapPlaceholder />

                </div>

              )}

            </div>


            {/* Details */}

            <div className="p-6">

              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">

                <div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-600">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                      Published
                    </span>
                  </div>

                  <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
                    {course?.title}
                  </h1>

                  <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-500">
                    {course?.description ||
                      "No course description available."}
                  </p>

                </div>


                <div className="flex items-center gap-2 rounded-xl bg-slate-50 px-4 py-3">

                  <BookOpen
                    size={18}
                    className="text-amber-500"
                  />

                  <div>

                    <p className="text-xs text-slate-400">
                      Modules
                    </p>

                    <p className="text-sm font-bold text-slate-900">
                      {moduleItems.length}
                    </p>

                  </div>

                </div>

              </div>


              <div className="mt-6 grid gap-3 sm:grid-cols-3">

                <div className="rounded-xl border border-slate-100 p-4">

                  <p className="text-xs text-slate-400">
                    Created
                  </p>

                  <p className="mt-1 text-sm font-semibold text-slate-800">

                    {course?.created_at
                      ? new Date(
                          course.created_at
                        ).toLocaleDateString()
                      : "—"}

                  </p>

                </div>


                <div className="rounded-xl border border-slate-100 p-4">

                  <p className="text-xs text-slate-400">
                    Sub Modules
                  </p>

                  <p className="mt-1 text-sm font-semibold text-slate-800">
                    {playableLessonCount} sub module
                    {playableLessonCount === 1 ? "" : "s"}
                  </p>

                </div>

              </div>

            </div>

          </div>

        </div>

        {role === "company_admin" && <ScormPackageManager courseId={courseId} />}

        {/* ==================================================
            LESSONS HEADER
           ================================================== */}

        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">

          <div>

            <p className="text-sm font-semibold text-amber-600">
              Course Content
            </p>

            <h2 className="mt-1 text-2xl font-bold text-slate-900">
              Modules & Sub Modules
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Create modules first, then add video, PDF or other learning content as sub modules inside each module.
            </p>

          </div>


          {role === "company_admin" && (
            <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setShowCreateModuleForm(true)}
              className="
                inline-flex
                items-center
                justify-center
                gap-2
                rounded-xl
                bg-slate-900
                px-5
                py-3
                text-sm
                font-semibold
                text-white
                shadow-sm
                transition
                hover:bg-slate-800
              "
            >
  
              <Plus size={18} />
  
              Add Module
  
            </button>
            <button
              type="button"
              onClick={() => {
                setParentLessonId(null);
                setShowCreateForm(true);
              }}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
            >
              <Plus size={18} />
              Add Sub Module
            </button>
            </div>
          )}

        </div>


        {/* ==================================================
            ADD LESSON FORM
           ================================================== */}

        {showCreateModuleForm && (
          <div className="rounded-2xl border border-violet-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="font-semibold text-slate-900">Create Module</h3>
                <p className="mt-1 text-xs text-slate-500">A module is a section that contains multiple sub modules.</p>
              </div>
              <button type="button" onClick={() => setShowCreateModuleForm(false)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100" aria-label="Close module form"><X size={18} /></button>
            </div>
            <div className="mt-4 flex flex-col gap-3 sm:flex-row">
              <input value={moduleTitle} onChange={(event) => setModuleTitle(event.target.value)} placeholder="e.g. Introduction" maxLength={150} className="h-11 min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm outline-none focus:border-violet-400 focus:bg-white focus:ring-2 focus:ring-violet-100" />
              <button type="button" disabled={saving || !moduleTitle.trim()} onClick={addModule} className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-800 disabled:opacity-50"><Plus size={16} /> {saving ? "Creating..." : "Create Module"}</button>
            </div>
          </div>
        )}

        {showCreateForm && (

          <div className="rounded-2xl border border-amber-200 bg-white shadow-sm">

            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">

              <div>

                <h3 className="text-base font-semibold text-slate-900">
                  Add Sub Module
                </h3>

                <p className="mt-1 text-xs text-slate-500">
                  Select existing uploaded content and add it to this course.
                </p>

              </div>


              <button
                type="button"
                onClick={() =>
                  setShowCreateForm(
                    false
                  )
                }
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >

                <X size={18} />

              </button>

            </div>


            <div className="p-6">

              <div className="grid gap-5 md:grid-cols-2">


                {/* Sub module title */}

                <div>

                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Sub Module Title
                  </label>

                  <div className="relative">

                    <BookOpen
                      size={17}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />

                    <input
                      value={title}
                      onChange={(e) =>
                        setTitle(
                          e.target.value
                        )
                      }
                      placeholder="e.g. Introduction to Workplace Safety"
                      className="
                        h-11
                        w-full
                        rounded-xl
                        border
                        border-slate-200
                        bg-slate-50
                        pl-10
                        pr-4
                        text-sm
                        outline-none
                        focus:border-amber-400
                        focus:bg-white
                        focus:ring-2
                        focus:ring-amber-100
                      "
                    />

                  </div>

                </div>


                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">Module</label>
                  <select value={parentLessonId ?? ""} onChange={(event) => {
                    const nextModuleId = event.target.value ? Number(event.target.value) : null;
                    setParentLessonId(nextModuleId);
                    setOrder(lessons.filter((item) => Number(item.parent_lesson_id) === Number(nextModuleId)).length + 1);
                  }} className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-700">
                    <option value="">Select a module</option>
                    {moduleItems.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
                  </select>
                  <p className="mt-1 text-xs text-slate-500">This sub module will appear inside the selected module.</p>
                </div>

                                {/* Content Type */}

                <div>

                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Content Type
                  </label>

                  <select
                    value={contentType}
                    onChange={(e) => {
                      setContentType(e.target.value);
                      setSelectedFile("");
                    }}
                    className="
                      h-11
                      w-full
                      rounded-xl
                      border
                      border-slate-200
                      bg-slate-50
                      px-4
                      text-sm
                      text-slate-700
                      outline-none
                      focus:border-amber-400
                      focus:bg-white
                      focus:ring-2
                      focus:ring-amber-100
                    "
                  >

                    <option value="video">
                      Video
                    </option>

                    <option value="pdf">
                      PDF
                    </option>

                    <option value="document">
                      Document
                    </option>

                    <option value="text">
                      Text
                    </option>

                  </select>

                </div>


                {/* Uploaded File */}

                <div className="md:col-span-2">

                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Uploaded File
                  </label>

                  <select
                    value={selectedFile}
                    onChange={(e) =>
                      setSelectedFile(
                        e.target.value
                      )
                    }
                    className="
                      h-11
                      w-full
                      rounded-xl
                      border
                      border-slate-200
                      bg-slate-50
                      px-4
                      text-sm
                      text-slate-700
                      outline-none
                      focus:border-amber-400
                      focus:bg-white
                      focus:ring-2
                      focus:ring-amber-100
                    "
                  >

                    <option value="">
                      Select uploaded file
                    </option>

                    {
                      files
                        .filter((file) => {

                          const name =
                            file.filename.toLowerCase();

                          if (
                            contentType === "video"
                          ) {
                            return (
                              file.filetype === "video"
                            );
                          }

                          if (
                            contentType === "pdf"
                          ) {
                            return (
                              name.endsWith(".pdf")
                            );
                          }

                          if (
                            contentType === "document"
                          ) {
                            return (
                              name.endsWith(".docx")
                            );
                          }

                          return false;

                        })
                        .map((file) => (

                          <option
                            key={file.id}
                            value={
                              file.cloudinary_url ||
                              ""
                            }
                          >
                            {file.filename}
                          </option>

                        ))
                    }

                  </select>

                </div>


                {/* Order */}

                <div>

                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Sub Module Order
                  </label>

                  <div className="relative">

                    <Hash
                      size={17}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />

                    <input
                      type="number"
                      min={1}
                      value={order}
                      onChange={(e) =>
                        setOrder(
                          Number(
                            e.target.value
                          )
                        )
                      }
                      className="
                        h-11
                        w-full
                        rounded-xl
                        border
                        border-slate-200
                        bg-slate-50
                        pl-10
                        pr-4
                        text-sm
                        outline-none
                        focus:border-amber-400
                        focus:bg-white
                        focus:ring-2
                        focus:ring-amber-100
                      "
                    />

                  </div>

                </div>


                {/* File count */}

                <div className="flex items-center rounded-xl border border-slate-100 bg-slate-50 px-4">

                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-slate-500">

                    <LinkIcon
                      size={17}
                    />

                  </div>

                  <div className="ml-3">

                    <p className="text-xs text-slate-400">
                      Uploaded Files
                    </p>

                    <p className="text-sm font-semibold text-slate-800">
                      {files.length}
                    </p>

                  </div>

                </div>

              </div>


              <div className="mt-6 flex justify-end gap-3">

                <button
                  type="button"
                  onClick={() =>
                    setShowCreateForm(
                      false
                    )
                  }
                  className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>


                <button
                  type="button"
                  disabled={saving}
                  onClick={addLesson}
                  className="
                    inline-flex
                    items-center
                    gap-2
                    rounded-xl
                    bg-slate-900
                    px-5
                    py-2.5
                    text-sm
                    font-semibold
                    text-white
                    hover:bg-slate-800
                    disabled:cursor-not-allowed
                    disabled:opacity-50
                  "
                >

                  <Save size={16} />

                  {saving
                    ? "Adding..."
                    : "Add Sub Module"}

                </button>

              </div>

            </div>

          </div>

        )}


        {/* ==================================================
            LESSON LIST
           ================================================== */}

        {loading ? (

          <div className="rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center shadow-sm">

            <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-t-amber-500" />

            <p className="mt-4 text-sm text-slate-500">
              Loading sub modules...
            </p>

          </div>

        ) : lessons.length === 0 ? (

          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">

            <BookOpen
              size={40}
              className="mx-auto text-slate-300"
            />

            <h3 className="mt-4 text-base font-semibold text-slate-800">
              No modules yet
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              Create your first module, then add sub modules inside it.
            </p>

            <button
              type="button"
              onClick={() => setShowCreateModuleForm(true)}
              className="
                mt-5
                inline-flex
                items-center
                gap-2
                rounded-xl
                bg-slate-900
                px-5
                py-2.5
                text-sm
                font-semibold
                text-white
                hover:bg-slate-800
              "
            >

              <Plus size={16} />

              Add First Module

            </button>

          </div>

        ) : (

          <div className="space-y-4">
            {moduleItems.map((module, moduleIndex) => {
              const childLessons = lessons
                .filter((item) => Number(item.parent_lesson_id) === Number(module.id))
                .sort((a, b) => Number(a.lesson_order) - Number(b.lesson_order));

              return (
                <section key={module.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <button type="button" onClick={() => toggleModule(module.id)} aria-expanded={expandedModules.includes(module.id)} className="flex w-full items-center gap-3 bg-slate-50/80 px-5 py-4 text-left transition hover:bg-violet-50/60">
                    <ChevronDown size={18} className={`shrink-0 text-slate-500 transition-transform ${expandedModules.includes(module.id) ? "" : "-rotate-90"}`} />
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-100 text-violet-700"><BookOpen size={19} /></div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-violet-600">Module {moduleIndex + 1}</p>
                      <h3 className="truncate font-semibold text-slate-900">{module.title}</h3>
                    </div>
                    <span className="text-xs font-medium text-slate-500">{childLessons.length} sub modules</span>
                  </button>

                  {expandedModules.includes(module.id) && <div className="divide-y divide-slate-100">
                    {childLessons.length ? childLessons.map((lesson, lessonIndex) => (
                      <div key={lesson.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-50 text-xs font-semibold text-slate-500">
                          {moduleIndex + 1}.{lessonIndex + 1}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-slate-900">{lesson.title}</p>
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                            <span className="inline-flex items-center gap-1.5 rounded-md bg-slate-50 px-2 py-1">
                              {getContentIcon(lesson.content_type)}
                              {lesson.content_type}
                            </span>
                            {lesson.content_url && (
                              <button type="button" onClick={() => setPreviewLesson(lesson)} className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 hover:border-violet-300 hover:text-violet-700">
                                <LinkIcon size={12} /> Preview content
                              </button>
                            )}
                          </div>
                        </div>
                        <span className="inline-flex items-center gap-1 self-start rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 sm:self-center">
                          <CheckCircle2 size={13} /> Ready
                        </span>
                      </div>
                    )) : (
                      <p className="px-5 py-5 text-sm text-slate-400">No sub modules in this module yet.</p>
                    )}
                  </div>}
                </section>
              );
            })}

            {rootLessons.filter((lesson) => !moduleItems.some((module) => module.id === lesson.id)).length > 0 && (
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="mb-3 text-sm font-semibold text-slate-800">Existing standalone sub modules</h3>
                <div className="space-y-2">
                  {rootLessons.filter((lesson) => !moduleItems.some((module) => module.id === lesson.id)).map((lesson, index) => (
                    <div key={lesson.id} className="flex items-center gap-3 rounded-xl border border-slate-100 p-3">
                      <span className="text-xs text-slate-400">Sub Module {index + 1}</span>
                      <span className="min-w-0 flex-1 truncate text-sm font-medium text-slate-800">{lesson.title}</span>
                      {lesson.content_url && <button type="button" onClick={() => setPreviewLesson(lesson)} className="text-xs font-semibold text-violet-700">Preview</button>}
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>

        )}

      </div>

      {previewLesson && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/70 p-4"
          onClick={() => setPreviewLesson(null)}
        >
          <div
            className="flex h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(event) =>
              event.stopPropagation()
            }
          >
            <div className="flex shrink-0 items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="min-w-0">
                <p className="truncate text-base font-semibold text-slate-900">
                  {previewLesson.title}
                </p>

                <p className="mt-0.5 text-xs text-slate-500">
                  {previewLesson.content_type}
                </p>
              </div>

              <button
                type="button"
                onClick={() =>
                  setPreviewLesson(null)
                }
                className="cursor-pointer rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close preview"
              >
                <X size={19} />
              </button>
            </div>

            <div className="min-h-0 flex-1 bg-slate-100">
              {previewLesson.content_type ===
                "video" ? (
                <video
                  src={previewLesson.content_url}
                  controls
                  autoPlay
                  preload="metadata"
                  className="h-full w-full bg-black object-contain"
                />
              ) : previewLesson.content_type ===
                "pdf" ? (
                <iframe
                  title={previewLesson.title}
                  src={previewLesson.content_url}
                  className="h-full w-full bg-white"
                />
              ) : previewLesson.content_type ===
                "document" ? (
                <div className="flex h-full items-center justify-center p-6 text-center">
                  <div>
                    <FileText
                      size={42}
                      className="mx-auto text-slate-400"
                    />

                    <h3 className="mt-4 text-lg font-semibold text-slate-900">
                      Document resource
                    </h3>

                    <p className="mt-2 text-sm text-slate-500">
                      This document cannot be previewed directly in the browser.
                    </p>

                    <a
                      href={previewLesson.content_url}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-5 inline-flex cursor-pointer items-center rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
                    >
                      Open Document
                    </a>
                  </div>
                </div>
              ) : (
                <div className="flex h-full items-center justify-center p-6 text-center text-sm text-slate-500">
                  No preview is available for this lesson type.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

    </DashboardLayout>

  );
}


/* ============================================================
   FALLBACK COURSE ICON
   ============================================================ */

function GraduationCapPlaceholder() {

  return (

    <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/10">

      <BookOpen
        size={34}
        className="text-white/60"
      />

    </div>

  );

}

