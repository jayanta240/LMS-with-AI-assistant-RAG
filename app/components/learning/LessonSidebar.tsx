"use client";

import { useEffect, useState } from "react";
import { BookOpen, CheckCircle2, ChevronDown, Circle, PlayCircle } from "lucide-react";

interface Props {
  lessons: any[];
  selectedLesson: any;
  completedLessons: number[];
  courseId: number;
  onSelect: (lesson: any) => void;
}

export default function LessonSidebar({
  lessons,
  selectedLesson,
  completedLessons,
  onSelect,
}: Props) {
  const roots = lessons
    .filter((lesson) => !lesson.parent_lesson_id)
    .sort((a, b) => Number(a.lesson_order) - Number(b.lesson_order));

  const modules = roots
    .filter((module) =>
      module.content_type === "module" ||
      lessons.some((item) => Number(item.parent_lesson_id) === Number(module.id))
    );

  const legacyLessons = roots.filter((lesson) => !modules.some((module) => module.id === lesson.id));

  const [expandedModules, setExpandedModules] = useState<number[]>([]);

  useEffect(() => {
    const selectedParentId = Number(selectedLesson?.parent_lesson_id || 0);
    setExpandedModules(selectedParentId ? [selectedParentId] : []);
  }, [lessons, selectedLesson?.parent_lesson_id]);

  const toggleModule = (id: number) => {
    setExpandedModules((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id]
    );
  };

  const renderLesson = (lesson: any, number: string) => {
    const completed = completedLessons.includes(Number(lesson.id));
    const active = selectedLesson?.id === lesson.id;

    return (
      <button
        key={lesson.id}
        type="button"
        onClick={() => onSelect(lesson)}
        aria-current={active ? "page" : undefined}
        className={`flex w-full items-center gap-3 rounded-xl border px-3 py-3 text-left text-sm transition ${active
          ? "border-violet-200 bg-violet-50 text-violet-800"
          : completed
            ? "border-emerald-100 bg-emerald-50/70 text-slate-700 hover:bg-emerald-50"
            : "border-transparent text-slate-700 hover:border-slate-200 hover:bg-slate-50"}`}
      >
        <span className="shrink-0 text-xs font-semibold text-slate-400">{number}</span>
        <span className="min-w-0 flex-1 truncate font-medium">{lesson.title}</span>
        {completed ? (
          <CheckCircle2 size={17} className="shrink-0 text-emerald-600" />
        ) : active ? (
          <PlayCircle size={17} className="shrink-0 text-violet-600" />
        ) : (
          <Circle size={16} className="shrink-0 text-slate-300" />
        )}
      </button>
    );
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-4 flex items-center gap-2">
        <BookOpen size={18} className="text-violet-600" />
        <h2 className="text-base font-bold text-slate-900">Course Content</h2>
      </div>

      <div className="space-y-3">
        {modules.map((module, moduleIndex) => {
          const children = lessons
            .filter((item) => Number(item.parent_lesson_id) === Number(module.id))
            .sort((a, b) => Number(a.lesson_order) - Number(b.lesson_order));
          const expanded = expandedModules.includes(module.id);
          const completedCount = children.filter((item) =>
            completedLessons.includes(Number(item.id))
          ).length;

          return (
            <section key={module.id} className="overflow-hidden rounded-xl border border-slate-200">
              <button
                type="button"
                onClick={() => toggleModule(module.id)}
                aria-expanded={expanded}
                className="flex w-full items-center gap-3 bg-slate-50 px-3 py-3 text-left transition hover:bg-violet-50/70"
              >
                <ChevronDown
                  size={17}
                  className={`shrink-0 text-slate-500 transition-transform ${expanded ? "" : "-rotate-90"}`}
                />
                <span className="min-w-0 flex-1">
                  <span className="block text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                    Module {moduleIndex + 1}
                  </span>
                  <span className="mt-0.5 block truncate text-sm font-semibold text-slate-900">
                    {module.title}
                  </span>
                </span>
                <span className="text-xs font-semibold tabular-nums text-slate-500">
                  {completedCount}/{children.length}
                </span>
              </button>

              {expanded && (
                <div className="space-y-1 p-2">
                  {children.length ? (
                    children.map((lesson, index) =>
                      renderLesson(lesson, `${moduleIndex + 1}.${index + 1}`)
                    )
                  ) : (
                    <p className="px-3 py-3 text-xs text-slate-400">
                      No sub modules have been added to this module yet.
                    </p>
                  )}
                </div>
              )}
            </section>
          );
        })}

        {legacyLessons.length > 0 && (
          <section className="rounded-xl border border-slate-200 p-3">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
              Other sub modules
            </p>
            <div className="space-y-1">
              {legacyLessons.map((lesson, index) => renderLesson(lesson, `L${index + 1}`))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
