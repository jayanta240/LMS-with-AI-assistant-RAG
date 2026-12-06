import { ReactNode } from "react";
import { useLanguage } from "@/components/providers/LanguageProvider";

type PageHeaderProps = {
  title: string;
  description: string;
  action?: ReactNode;
};

export default function PageHeader({
  title,
  description,
  action,
}: PageHeaderProps) {
  const { t } = useLanguage();
  return (
    <div className="mb-8 flex items-center justify-between">

      <div>
        <h1 className="text-3xl font-bold text-gray-900">
          {t(title)}
        </h1>

        <p className="mt-2 text-gray-500">
          {t(description)}
        </p>
      </div>

      {action}
    </div>
  );
}