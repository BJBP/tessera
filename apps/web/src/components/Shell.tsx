import { Outlet, NavLink } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useSession } from "../session";
import { useDevice, useModuleStatuses } from "../core/ui/context";
import { modulePages } from "../core/modulePages";
import { MODULES, hasFeature } from "../modules";
import ThemeToggle from "./ThemeToggle";

const LINK = (isActive: boolean) =>
  `block px-4 py-2 rounded-lg text-sm ${isActive ? 'bg-surface-2 text-primary' : 'text-slate-300 hover:bg-surface-3'}`;

export default function Shell() {
  const { t } = useTranslation();
  const { user, signOut } = useSession();
  const device = useDevice();
  const [menuOpen, setMenuOpen] = useState(false);
  const statuses = useModuleStatuses(hasFeature);
  // Pages of the usable modules that show in the menu (e.g. Notes).
  const pages = useMemo(() => modulePages(MODULES, statuses).filter((p) => !p.hiddenInMenu), [statuses]);

  // On a phone the side bar hides behind a panel opened from the top bar:
  // close it with Escape, with ✕, or when the user chooses an item.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && menuOpen) setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  // The side bar is always visible on wide screens; on a phone it is a panel
  // opened from the top bar, so forget it is open when the screen gets wide.
  useEffect(() => {
    if (device === "desktop") setMenuOpen(false);
  }, [device]);

  if (user == null) {
    return null;
  }

  const closeMenu = () => setMenuOpen(false);

  const asideClasses =
    device === "mobile"
      ? menuOpen ? "fixed inset-y-0 left-0 z-50 flex" : "hidden"
      : "hidden md:flex";

  return (
    <div className="flex flex-col h-screen">
      <header className="border-b border-border bg-surface sticky top-0 z-20">
        <div className="flex items-center justify-between px-6 py-3">
          {device === "mobile" && (
            <button
              type="button"
              aria-label={t("menu")}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((open) => !open)}
              className="rounded border border-border bg-surface-2 px-3 py-1.5 text-xs text-slate-300 hover:bg-surface-3"
            >
              {menuOpen ? "✕" : "☰"}
            </button>
          )}
          <div className="font-bold text-primary">{t("appName")}</div>
          <div className="flex items-center gap-4">
            <ThemeToggle />
            <span className="text-sm text-slate-300">
              {t("user")}: {user.email}
            </span>
            <button
              onClick={signOut}
              className="rounded border border-border bg-surface-2 px-3 py-1.5 text-xs text-slate-300 hover:bg-surface-3"
            >
              {t("signOut")}
            </button>
          </div>
        </div>
      </header>
      <div className="flex flex-1 overflow-hidden">
        {device === "mobile" && menuOpen && (
          <div className="fixed inset-0 z-40 bg-slate-900/30 backdrop-blur-sm" onClick={closeMenu} />
        )}
        <aside className={`border-r border-border bg-surface w-64 flex-col ${asideClasses}`}>
          {device === "mobile" && (
            // The header's ☰/✕ sits under this panel, so the panel carries its own close button.
            <div className="flex justify-end px-4 pt-3">
              <button
                type="button"
                aria-label={t("common.close")}
                onClick={closeMenu}
                className="rounded border border-border bg-surface-2 px-3 py-1.5 text-xs text-slate-300 hover:bg-surface-3"
              >
                ✕
              </button>
            </div>
          )}
          <nav className="p-4 space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground px-4 mb-2">
              {t("appName")}
            </div>
            <NavLink to="/" onClick={closeMenu} className={({ isActive }) => LINK(isActive)}>
              {t("home")}
            </NavLink>
            {pages.map((page) => (
              <NavLink key={page.path} to={page.path} onClick={closeMenu} className={({ isActive }) => LINK(isActive)}>
                {t(page.title)}
              </NavLink>
            ))}
            {user.role === "admin" && (
              <NavLink to="/creator" onClick={closeMenu} className={({ isActive }) => LINK(isActive)}>
                {t("creator.menu")}
              </NavLink>
            )}
            <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground px-4 mb-2 mt-6">
              {t("settings")}
            </div>
            <NavLink to="/settings/modules" onClick={closeMenu} className={({ isActive }) => LINK(isActive)}>
              {t("block_ui.modules.tab")}
            </NavLink>
          </nav>
        </aside>
        <main className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
