import { useTranslation } from "react-i18next";
import ModulesPanel from "../core/ui/ModulesPanel";
import type { SettingsViewer } from "../core/types";

/** Settings › Modules: which modules are on and their options, for the whole organization. */
export default function ModulesSettings() {
  const { t } = useTranslation();
  // No license system yet: every feature counts as available.
  const hasFeature = () => true;
  const viewer: SettingsViewer = { isSuperuser: true, isReseller: false, role: "admin" };
  return (
    <div className="p-6 max-w-4xl">
      <h2 className="text-xl font-bold mb-4">{t("block_ui.modules.tab")}</h2>
      <ModulesPanel hasFeature={hasFeature} viewer={viewer} />
    </div>
  );
}
