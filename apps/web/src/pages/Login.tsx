import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { apiFetch, ApiError } from "../api";
import { useSession } from "../session";
import type { TokenResponse } from "../types";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { t } = useTranslation();
  const { signIn } = useSession();
  const navigate = useNavigate();

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const data = await apiFetch<TokenResponse>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      signIn(data.access_token, { email: data.email, role: data.role });
      navigate("/", { replace: true });
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setError(t("wrongCredentials"));
      } else {
        // fetch itself failed: the server cannot be reached (no response).
        setError(t("networkError"));
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm space-y-4 bg-surface-2 border border-border p-6 rounded-xl"
      >
        <h1 className="text-2xl font-bold">{t("appName")}</h1>
        <p className="text-sm text-slate-400">{t("login")}</p>

        <div className="space-y-2">
          <label className="block text-xs font-medium text-slate-300">
            {t("email")}
          </label>
          <input
            type="email"
            required
            className="w-full rounded border border-border bg-surface p-2 text-slate-100 focus:border-primary focus:outline-none"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <label className="block text-xs font-medium text-slate-300">
            {t("password")}
          </label>
          <input
            type="password"
            required
            className="w-full rounded border border-border bg-surface p-2 text-slate-100 focus:border-primary focus:outline-none"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded bg-primary text-surface font-medium py-2 disabled:opacity-50"
        >
          {t("signIn")}
        </button>

        {error && (
          <p className="text-sm text-red-400">{error}</p>
        )}

        <p className="text-xs text-slate-500">{t("demoAdmin")}</p>
        <p className="text-xs text-slate-500">{t("demoUser")}</p>
      </form>
    </div>
  );
}
