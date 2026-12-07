import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { SessionProvider, useSession } from "./session";
import Login from "./pages/Login";
import Shell from "./components/Shell";

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useSession();
  if (loading) {
    return null;
  }
  return user == null ? <Navigate to="/login" replace /> : <>{children}</>;
}

export default function App() {
  return (
    <SessionProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<ProtectedRoute><Shell /></ProtectedRoute>} />
        </Routes>
      </BrowserRouter>
    </SessionProvider>
  );
}
