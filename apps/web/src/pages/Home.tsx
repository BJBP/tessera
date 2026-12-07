import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import type { ScreenBlock } from "../core/ui/BlockScreen";
import BlockScreen from "../core/ui/BlockScreen";
import { useUi } from "../core/ui/context";
import { parseScreen } from "../core/screenLayout";
import { hello } from "../modules/hello/manifest";

export default function Home() {
  const { t } = useTranslation();
  /** The organization's arrangement of this screen (administrators only). */
  const saveOrgScreen = useUi((s) => s.saveOrgScreen);
  /** The organization's arrangement as loaded from the server (null until there is one). */
  const orgRaw = useUi((s) => s.screens['home'] ?? null);
  const org = useMemo(() => parseScreen(orgRaw), [orgRaw]);
  // The blocks the `hello` module offers to block screens (Home, …), translated for the picker.
  const blocks: ScreenBlock[] = (hello.screenBlocks ?? []).map((b) => ({
    id: b.id,
    label: t(b.title),
    description: b.description ? t(b.description) : undefined,
    minHeight: b.minHeight,
    multiple: b.multiple,
    group: b.group ? t(b.group) : t("hello.name"),
    keywords: b.keywords ?? "",
    options: b.options,
    Component: b.Component,
    Settings: b.Settings,
  }));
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
