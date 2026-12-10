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
  courseId,
  onSelect,
}: Props) {

  return (

    <div className="rounded-2xl bg-white p-6 shadow">

      <h2 className="mb-6 text-2xl font-bold">
        Course Lessons
      </h2>

      <div className="space-y-3">

        {lessons.filter((lesson) => !lesson.parent_lesson_id).map((lesson) => {
          const children = lessons
            .filter((item) => Number(item.parent_lesson_id) === Number(lesson.id))
            .sort((a, b) => Number(a.lesson_order) - Number(b.lesson_order));
          const completed = completedLessons.includes(lesson.id);
          const active = selectedLesson?.id === lesson.id;
          return (
            <div key={lesson.id} className="space-y-2">
              <button
                onClick={() => onSelect(lesson)}
                className={`w-full rounded-xl border p-4 text-left transition ${active ? "border-blue-600 bg-blue-50" : completed ? "border-green-500 bg-green-50" : "hover:bg-gray-50"}`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs text-gray-400">Lesson {lesson.lesson_order}</p>
                    <h3 className="mt-1 font-semibold">{lesson.title}</h3>
                    {children.length > 0 && <p className="mt-1 text-xs text-slate-500">{children.length} sub-lessons</p>}
                  </div>
                  <span className="text-xl">{completed ? "✅" : active ? "▶️" : "⭕"}</span>
                </div>
              </button>
              {children.length > 0 && (
                <div className="ml-4 space-y-2 border-l-2 border-slate-100 pl-3">
                  {children.map((child, index) => {
                    const childDone = completedLessons.includes(child.id);
                    const childActive = selectedLesson?.id === child.id;
                    return (
                      <button
                        key={child.id}
                        onClick={() => onSelect(child)}
                        className={`w-full rounded-lg border px-3 py-3 text-left text-sm transition ${childActive ? "border-blue-500 bg-blue-50 text-blue-800" : childDone ? "border-green-200 bg-green-50 text-green-700" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"}`}
                      >
                        <span className="flex items-center justify-between gap-2">
                          <span><span className="mr-2 text-xs text-slate-400">{lesson.lesson_order}.{index + 1}</span>{child.title}</span>
                          <span>{childDone ? "✓" : childActive ? "▶" : "○"}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}

      </div>

    </div>

  );

}