/**
 * Top bar button that switches between the light and the dark theme. The label names the theme
 * the click switches to.
 */
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { otherTheme, type Theme } from "../core/theme.ts";
import { loadTheme, saveTheme } from "../theme";

export default function ThemeToggle() {
  const { t } = useTranslation();
  const [theme, setTheme] = useState<Theme>(loadTheme);
  const next = otherTheme(theme);
  const nextName = t(`theme.${next}`);

  const switchTheme = () => {
    saveTheme(next);
    setTheme(next);
  };

  return (
    <button
      type="button"
      onClick={switchTheme}
      title={t("theme.switch", { theme: nextName })}
      aria-label={t("theme.switch", { theme: nextName })}
      className="rounded border border-border bg-surface-2 px-3 py-1.5 text-xs text-slate-300 hover:bg-surface-3"
    >
      {next === "light" ? "☀" : "☾"} {nextName}
    </button>
  );
}
