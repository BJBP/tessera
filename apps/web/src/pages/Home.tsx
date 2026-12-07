import { useTranslation } from "react-i18next";

export default function Home() {
  const { t } = useTranslation();
  return (
    <div className="p-6">
      <h2 className="text-xl font-bold">{t("home")}</h2>
      <p className="mt-2 text-slate-400">{t("blocks")}</p>
    </div>
  );
}
