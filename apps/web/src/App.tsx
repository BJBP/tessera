import { useMemo, type ComponentType } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { SessionProvider, useSession } from "./session";
import Login from "./pages/Login";
import Shell from "./components/Shell";
import Home from "./pages/Home";
import ModulesSettings from "./pages/ModulesSettings";
import Creator from "./pages/Creator";
import { createUiStore } from "./core/ui/uiStore";
import { localUiStore } from "./core/storage/localUiStore";
import { UiContext } from "./core/ui/context";
import { useModuleStatuses } from "./core/ui/context";
import { modulePages } from "./core/modulePages";
import { MODULES, hasFeature } from "./modules";

/** The block UI store: every module in the catalog (modules/index.ts) and this browser's localStorage. */
const uiStore = createUiStore(MODULES, localUiStore);

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useSession();
  if (loading) {
    return null;
  }
  return user == null ? <Navigate to="/login" replace /> : <>{children}</>;
}

/** The routes: the fixed ones, then one per page of a usable module (e.g. /notes). */
function AppRoutes() {
  const statuses = useModuleStatuses(hasFeature);
  const pages = useMemo(() => modulePages(MODULES, statuses), [statuses]);
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/" element={<ProtectedRoute><Shell /></ProtectedRoute>}>
        <Route index element={<Home />} />
        <Route path="settings/modules" element={<ModulesSettings />} />
        {/* Administrators only: the page itself shows a message to everyone else. */}
        <Route path="creator" element={<Creator />} />
        {pages.map((page) => {
          const Page = page.Component as unknown as ComponentType;
          return <Route key={page.path} path={page.path.replace(/^\//, "")} element={<Page />} />;
        })}
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <SessionProvider uiStore={uiStore}>
      <UiContext.Provider value={uiStore}>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </UiContext.Provider>
    </SessionProvider>
  );
}
