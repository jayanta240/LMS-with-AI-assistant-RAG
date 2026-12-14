"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock3,
  GraduationCap,
  Sparkles,
  Bookmark,
  BookmarkCheck,
} from "lucide-react";

import EmployeeLayout from "@/components/layout/EmployeeLayout";
import {
  getUserCourses,
  getBookmarkedCourseIds,
  addCourseBookmark,
  removeCourseBookmark,
} from "@/lib/course-api";

export default function LearningPage() {
  const [courses, setCourses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [userName, setUserName] = useState("Learner");
  const [bookmarkedIds, setBookmarkedIds] = useState<number[]>([]);
  const [bookmarkBusyId, setBookmarkBusyId] = useState<number | null>(null);
  const [showBookmarksOnly, setShowBookmarksOnly] = useState(false);

  const inProgressCourses = courses.filter(
    (c) => c.progress > 0 && c.progress < 100
  );

  const completedCourses = courses.filter(
    (c) => c.progress === 100
  );

  const notStartedCourses = courses.filter(
    (c) => !c.progress || c.progress === 0
  );

  useEffect(() => {
    setUserName(
      localStorage.getItem("user_name") || "Learner"
    );

    loadCourses();
    loadBookmarks();
  }, []);

  const loadCourses = async () => {
    try {
      const userId = localStorage.getItem("user_id");

      if (!userId) return;

      const data = await getUserCourses(Number(userId));

      setCourses(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };


  const loadBookmarks = async () => {
    try {
      const ids = await getBookmarkedCourseIds();
      setBookmarkedIds(ids);
    } catch (err) {
      console.error("Failed to load course bookmarks:", err);
    }
  };

  const toggleBookmark = async (courseId: number) => {
    if (bookmarkBusyId === courseId) return;
    setBookmarkBusyId(courseId);
    try {
      if (bookmarkedIds.includes(courseId)) {
        await removeCourseBookmark(courseId);
        setBookmarkedIds((current) => current.filter((id) => id !== courseId));
      } else {
        await addCourseBookmark(courseId);
        setBookmarkedIds((current) =>
          current.includes(courseId) ? current : [...current, courseId]
        );
      }
    } catch (err) {
      console.error("Failed to update course bookmark:", err);
      window.alert(err instanceof Error ? err.message : "Could not update bookmark.");
    } finally {
      setBookmarkBusyId(null);
    }
  };

  return (
    <EmployeeLayout>
      

        {/* =====================================================
            HERO
           ===================================================== */}

        <div className="min-h-full space-y-5 bg-transparent">
          <section className="relative overflow-hidden rounded-3xl border border-slate-200/80 bg-gradient-to-br from-white via-white to-emerald-50/80 shadow-[0_12px_35px_rgba(15,23,42,0.055)]">
            <div className="pointer-events-none absolute -right-20 -top-28 h-72 w-72 rounded-full bg-emerald-200/25 blur-3xl" />
            <div className="relative flex flex-col gap-5 px-5 py-6 sm:px-7 lg:flex-row lg:items-center lg:justify-between lg:px-9 lg:py-7">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white/85 px-3 py-1.5 text-[11px] font-semibold tracking-wide text-emerald-800 shadow-sm">
                  <Sparkles size={13} className="text-emerald-600" />
                  YOUR LEARNING LIBRARY
                </div>
                <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                  My Courses
                </h1>
                <p className="mt-1.5 max-w-2xl text-sm leading-6 text-slate-600">
                  Welcome back, {userName}. Find your assigned courses, continue learning, and track every achievement.
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-3 rounded-2xl border border-white/90 bg-white/85 px-4 py-3 shadow-sm backdrop-blur-sm">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                  <GraduationCap size={21} />
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Assigned to you</p>
                  <p className="text-xl font-bold leading-tight text-slate-950">{courses.length} <span className="text-xs font-medium text-slate-500">courses</span></p>
                </div>
              </div>
            </div>
          </section>

        {/* =====================================================
            STATS
           ===================================================== */}

        <main className="mx-auto max-w-7xl px-0 py-0">

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">

            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_4px_18px_rgba(15,23,42,0.035)] transition hover:-translate-y-0.5 hover:shadow-md">
              <div className="flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                  <GraduationCap size={21} />
                </div>

                <span className="text-xs font-medium text-slate-400">
                  Assigned
                </span>
              </div>

              <p className="mt-3 text-sm text-slate-500">
                Total Courses
              </p>

              <p className="mt-1 text-2xl font-bold tracking-tight text-slate-950">
                {courses.length}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_4px_18px_rgba(15,23,42,0.035)] transition hover:-translate-y-0.5 hover:shadow-md">
              <div className="flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                  <Clock3 size={21} />
                </div>

                <span className="text-xs font-medium text-slate-400">
                  Active
                </span>
              </div>

              <p className="mt-3 text-sm text-slate-500">
                In Progress
              </p>

              <p className="mt-1 text-2xl font-bold tracking-tight text-slate-950">
                {inProgressCourses.length}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_4px_18px_rgba(15,23,42,0.035)] transition hover:-translate-y-0.5 hover:shadow-md">
              <div className="flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-green-50 text-green-700">
                  <CheckCircle2 size={21} />
                </div>

                <span className="text-xs font-medium text-slate-400">
                  Completed
                </span>
              </div>

              <p className="mt-3 text-sm text-slate-500">
                Completed Courses
              </p>

              <p className="mt-1 text-2xl font-bold tracking-tight text-slate-950">
                {completedCourses.length}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_4px_18px_rgba(15,23,42,0.035)] transition hover:-translate-y-0.5 hover:shadow-md">
              <div className="flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                  <BookOpen size={21} />
                </div>

                <span className="text-xs font-medium text-slate-400">
                  Not Started
                </span>
              </div>

              <p className="mt-3 text-sm text-slate-500">
                Awaiting Start
              </p>

              <p className="mt-1 text-2xl font-bold tracking-tight text-slate-950">
                {notStartedCourses.length}
              </p>
            </div>

          </div>

          {/* ===================================================
              COURSES
             =================================================== */}

          <section className="mt-7">

            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">

              <div>
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-700">
                  Learning Programs
                </p>

                <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">
                  My Courses
                </h2>

                <p className="mt-1 text-slate-500">
                  Continue where you left off or start your next program.
                </p>
                <button
                  type="button"
                  onClick={() => setShowBookmarksOnly((value) => !value)}
                  className={`mt-4 inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold transition ${
                    showBookmarksOnly
                      ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                  aria-pressed={showBookmarksOnly}
                >
                  <Bookmark size={16} />
                  {showBookmarksOnly ? "Show all courses" : "My Bookmarks"}
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs">
                    {bookmarkedIds.length}
                  </span>
                </button>
              </div>

              <span className="text-sm text-slate-400">
                {courses.length} assigned
              </span>

            </div>

            {loading ? (

              <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-sm">
                <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-yellow-500" />
                <p className="mt-4 text-sm text-slate-500">
                  Loading your courses...
                </p>
              </div>

            ) : courses.length === 0 ? (

              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100">
                  <GraduationCap size={26} className="text-slate-500" />
                </div>

                <h2 className="mt-5 text-xl font-bold text-slate-800">
                  No Assigned Courses
                </h2>

                <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                  Your administrator has not assigned any courses yet.
                  Your learning programs will appear here once assigned.
                </p>
              </div>

            ) : showBookmarksOnly &&
              courses.filter((course) => bookmarkedIds.includes(Number(course.id))).length === 0 ? (
                <div className="col-span-full rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
                  <Bookmark size={26} className="mx-auto text-slate-400" />
                  <h3 className="mt-3 text-lg font-bold text-slate-800">No Bookmarked Courses</h3>
                  <p className="mt-1 text-sm text-slate-500">Bookmark a course to find it here quickly.</p>
                </div>
              ) : (
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">

                {(showBookmarksOnly
                  ? courses.filter((course) => bookmarkedIds.includes(Number(course.id)))
                  : courses
                ).map((course) => (

                  <article
                    key={course.id}
                    className="group relative h-full overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_4px_18px_rgba(15,23,42,0.035)] transition duration-200 hover:-translate-y-1 hover:border-emerald-200 hover:shadow-lg"
                  >
                    <button
                      type="button"
                      onClick={() => toggleBookmark(Number(course.id))}
                      disabled={bookmarkBusyId === Number(course.id)}
                      aria-label={bookmarkedIds.includes(Number(course.id)) ? "Remove bookmark" : "Bookmark course"}
                      aria-pressed={bookmarkedIds.includes(Number(course.id))}
                      className="absolute right-4 top-5 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-sm transition hover:border-emerald-300 hover:text-emerald-700 disabled:cursor-wait disabled:opacity-60"
                    >
                      {bookmarkedIds.includes(Number(course.id))
                        ? <BookmarkCheck size={19} className="text-emerald-700" />
                        : <Bookmark size={19} />}
                    </button>
                    <Link href={`/learning/${course.id}`} className="block h-full">

                      <div className="relative h-2 bg-slate-100">
                        <div
                          className="h-full bg-emerald-600"
                          style={{
                            width: `${Math.min(
                              100,
                              Math.max(0, course.progress || 0)
                            )}%`,
                          }}
                        />
                      </div>

                      <div className="p-5">

                        <div className="flex items-start justify-between gap-4">

                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                            <BookOpen size={22} />
                          </div>

                          <span className="mr-12 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-500">
                            {course.progress === 100
                              ? "Completed"
                              : course.progress > 0
                              ? "In Progress"
                              : "Not Started"}
                          </span>

                        </div>

                        <h3 className="mt-4 line-clamp-2 text-lg font-bold text-slate-950">
                          {course.title}
                        </h3>

                        <p className="mt-2 line-clamp-3 text-sm leading-6 text-slate-500">
                          {course.description}
                        </p>

                        <div className="mt-5">

                          <div className="flex items-center justify-between text-sm">
                            <span className="font-medium text-slate-500">
                              Progress
                            </span>

                            <span className="font-bold text-slate-900">
                              {course.progress || 0}%
                            </span>
                          </div>

                          <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="h-full rounded-full bg-emerald-600 transition-all"
                              style={{
                                width: `${Math.min(
                                  100,
                                  Math.max(0, course.progress || 0)
                                )}%`,
                              }}
                            />
                          </div>

                          <p className="mt-2 text-xs text-slate-400">
                            {course.completed_lessons || 0} of{" "}
                            {course.total_lessons || 0} lessons completed
                          </p>

                        </div>

                        <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-5">

                          <span className="text-sm font-semibold text-slate-700">
                            {course.progress === 100
                              ? "Review Course"
                              : "Continue Learning"}
                          </span>

                          <ArrowRight
                            size={18}
                            className="text-slate-400 transition group-hover:translate-x-1 group-hover:text-slate-900"
                          />

                        </div>

                      </div>

                    </Link>
                  </article>

                ))}

              </div>

            )}

          </section>

          {/* ===================================================
              AI ASSISTANT
             =================================================== */}

          <section
            className="mt-8 overflow-hidden rounded-3xl border p-8 text-white"
            style={{
              borderColor:
                "color-mix(in srgb, var(--brand-secondary) 28%, #e2e8f0)",
              background:
                "linear-gradient(135deg, var(--brand-secondary), var(--brand-primary))",
            }}
          >

            <div className="grid gap-8 px-7 py-8 lg:grid-cols-[1fr_auto] lg:items-center lg:px-10 lg:py-10">

              <div>

                <h2 className="mt-4 text-3xl font-bold tracking-tight text-white">
                  Learn beyond the lesson.
                </h2>

                <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-300">
                  Ask questions about your course material, lectures,
                  videos, and learning resources whenever you need help.
                </p>

              </div>

              <Link
                href="/assistant"
                className="inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3.5 font-bold transition hover:opacity-90"
                style={{
                  backgroundColor: "var(--brand-primary)",
                  color: "var(--brand-primary-text)",
                }}
              >
                Open AI Assistant
                <ArrowRight size={18} />
              </Link>

            </div>

          </section>

        </main>

      </div>
    </EmployeeLayout>
  );
}