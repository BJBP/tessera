/**
 * Clock block: the time, updated every second, in 24 h or 12 h for the chosen time zone.
 */
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import type { BlockSettings } from "../../core/blockSettings";
import { formatTime, type ClockFormat } from "./format";

export default function ClockBlock({ settings }: { settings?: BlockSettings }) {
  const { t, i18n } = useTranslation();
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const format: ClockFormat = settings?.["format"] === "12h" ? "12h" : "24h";
  const zone = typeof settings?.["timezone"] === "string" ? settings["timezone"] : "";

  return (
    <div className="p-4 flex flex-col gap-1">
      <time dateTime={now.toISOString()} className="text-3xl font-semibold tabular-nums">
        {formatTime(now, format, zone, i18n.language)}
      </time>
      <span className="text-xs text-muted-foreground">{zone || t("clock.zones.browser")}</span>
    </div>
  );
}
