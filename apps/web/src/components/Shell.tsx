import { Outlet, NavLink } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useSession } from "../session";

export default function Shell() {
  const { t } = useTranslation();
  const { user, signOut } = useSession();
  if (user == null) {
    return null;
  }
  return (
    <div className="flex flex-col h-screen">
      <header className="border-b border-border bg-surface sticky top-0 z-20">
        <div className="flex items-center justify-between px-6 py-3">
          <div className="font-bold text-primary">{t("appName")}</div>
          <div className="flex items-center gap-4">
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
        <aside className="border-r border-border bg-surface w-64 hidden md:flex flex-col">
          <nav className="p-4 space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground px-4 mb-2">
              {t("appName")}
            </div>
            <NavLink to="/" className={({ isActive }) => `block px-4 py-2 rounded-lg text-sm ${isActive ? 'bg-surface-2 text-primary' : 'text-slate-300 hover:bg-surface-3'}`}>
              {t("home")}
            </NavLink>
            <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground px-4 mb-2 mt-6">
              {t("settings")}
            </div>
            <NavLink to="/settings/modules" className={({ isActive }) => `block px-4 py-2 rounded-lg text-sm ${isActive ? 'bg-surface-2 text-primary' : 'text-slate-300 hover:bg-surface-3'}`}>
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
