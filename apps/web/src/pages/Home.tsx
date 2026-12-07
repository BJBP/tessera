import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import type { ScreenBlock } from "../core/ui/BlockScreen";
import BlockScreen from "../core/ui/BlockScreen";
import { useModuleStatuses, useUi } from "../core/ui/context";
import { isUsable } from "../core/moduleRegistry";
import { parseScreen } from "../core/screenLayout";
import { MODULES, hasFeature } from "../modules";

export default function Home() {
  const { t } = useTranslation();
  /** The organization's arrangement of this screen (administrators only). */
  const saveOrgScreen = useUi((s) => s.saveOrgScreen);
  /** The organization's arrangement as loaded from the server (null until there is one). */
  const orgRaw = useUi((s) => s.screens['home'] ?? null);
  const org = useMemo(() => parseScreen(orgRaw), [orgRaw]);
  const statuses = useModuleStatuses(hasFeature);
  // The block-screen blocks of every usable module, translated for the picker.
  const blocks = useMemo<ScreenBlock[]>(() => MODULES
    .filter((m) => isUsable(statuses[m.id]))
    .flatMap((m) => (m.screenBlocks ?? []).map((b) => ({
      id: b.id,
      label: t(b.title),
      description: b.description ? t(b.description) : undefined,
      minHeight: b.minHeight,
      multiple: b.multiple,
      group: b.group ? t(b.group) : t(m.name),
      keywords: b.keywords ? t(b.keywords) : "",
      options: b.options,
      reads: b.reads,
      Component: b.Component,
      Settings: b.Settings,
    }))), [statuses, t]);
  return (
    <BlockScreen
      screenId="home"
      title={t("home")}
      defaults={[]}
      org={org}
      blocks={blocks}
      onSaveOrg={(entries) => saveOrgScreen("home", JSON.stringify(entries))}
    />
  );
}
