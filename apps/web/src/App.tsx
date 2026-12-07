import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { SessionProvider, useSession } from "./session";
import Login from "./pages/Login";
import Shell from "./components/Shell";
import Home from "./pages/Home";
import ModulesSettings from "./pages/ModulesSettings";
import { createUiStore } from "./core/ui/uiStore";
import { localUiStore } from "./core/storage/localUiStore";
import { UiContext } from "./core/ui/context";
import { hello } from "./modules/hello/manifest";

/** The block UI store: the catalog (here: the `hello` example module) and this browser's localStorage. */
const uiStore = createUiStore([hello], localUiStore);

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useSession();
  if (loading) {
    return null;
  }
  return user == null ? <Navigate to="/login" replace /> : <>{children}</>;
}

export default function App() {
  return (
    <SessionProvider uiStore={uiStore}>
      <UiContext.Provider value={uiStore}>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/" element={<ProtectedRoute><Shell /></ProtectedRoute>}>
              <Route index element={<Home />} />
              <Route path="settings/modules" element={<ModulesSettings />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </UiContext.Provider>
    </SessionProvider>
  );
}
