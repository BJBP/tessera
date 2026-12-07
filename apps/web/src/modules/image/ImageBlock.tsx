/**
 * Image block. As a background (⚙ › Use as background) it fills the whole screen behind the blocks on top;
 * as an ordinary block it fills its card.
 */
import { useTranslation } from "react-i18next";
import type { BlockSettings } from "../../core/blockSettings";
import { safeImageUrl } from "./url";

export default function ImageBlock({ settings }: { settings?: BlockSettings }) {
  const { t } = useTranslation();
  const url = safeImageUrl(settings?.["url"]);
  const fit = settings?.["fit"] === "contain" ? "contain" : "cover";

  return (
    <div className="w-full h-full min-h-[120px]">
      <img
        src={url}
        alt={t("image.alt")}
        draggable={false}
        className="block w-full h-full"
        style={{ objectFit: fit }}
      />
    </div>
  );
}
