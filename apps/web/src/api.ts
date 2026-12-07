import { getToken } from "./auth";

/**
 * Llama al servidor con rutas relativas (`/api/...`).
 * En desarrollo el proxy de Vite las deriva al servidor y en Docker
 * el servidor web (nginx) las deriva al servicio `server`.
 * Añade el encabezado `Authorization: Bearer` cuando hay token guardado.
 */
export async function apiFetch<T = unknown>(
  path: string,
  init: RequestInit = {}
): Promise<T> {
  const token = getToken();
  const headers = new Headers(init.headers);
  headers.set("Content-Type", "application/json");
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(path, { ...init, headers });
  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(body || `API error ${response.status}`);
  }
  if (response.status === 204) {
    return undefined as T;
  }
  return response.json();
}
