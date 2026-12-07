import { useTranslation } from "react-i18next";
import type { ScreenBlock } from "../core/ui/BlockScreen";
import BlockScreen from "../core/ui/BlockScreen";
import { hello } from "../modules/hello/manifest";

export default function Home() {
  const { t } = useTranslation();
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
    <BlockScreen screenId="home" title={t("home")} defaults={[]} blocks={blocks} />
  );
}
