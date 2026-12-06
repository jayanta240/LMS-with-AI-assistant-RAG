import { useLanguage } from "@/components/providers/LanguageProvider";

interface CourseHeaderProps {
  title: string;
  description: string;
}

export default function CourseHeader({
  title,
  description,
}: CourseHeaderProps) {
  const { t } = useLanguage();
  return (
    <div className="rounded-2xl bg-white p-8 shadow">

      <h1 className="text-4xl font-bold text-gray-900">
        📘 {t(title)}
      </h1>

      <p className="mt-3 text-gray-500">
        {t(description)}
      </p>

    </div>
  );
}