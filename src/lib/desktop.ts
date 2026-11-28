// Pont vers la partie native de l'application de bureau (Tauri). Sans effet dans un navigateur.
type TauriGlobal = { core: { invoke: <T>(cmd: string, args?: Record<string, unknown>) => Promise<T> } };

export function invoke<T>(cmd: string, args?: Record<string, unknown>): Promise<T> {
  const tauri = (window as unknown as { __TAURI__?: TauriGlobal }).__TAURI__;
  if (!tauri) return Promise.reject(new Error("Disponible uniquement dans l'application de bureau."));
  return tauri.core.invoke<T>(cmd, args);
}

let cached: Promise<string> | null = null;
/** Version de l'application installée (celle du numéro de la release). */
export function appVersion(): Promise<string> {
  if (!cached) cached = invoke<string>("app_version");
  return cached;
}
