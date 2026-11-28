// Pont vers la partie native de l'application de bureau (Tauri). Sans effet dans un navigateur.
type Invoke = <T>(cmd: string, args?: Record<string, unknown>) => Promise<T>;
type TauriWindow = { __TAURI__?: { core?: { invoke: Invoke } }; __TAURI_INTERNALS__?: { invoke: Invoke } };

export function invoke<T>(cmd: string, args?: Record<string, unknown>): Promise<T> {
  const w = window as unknown as TauriWindow;
  // window.__TAURI__ n'existe que si « withGlobalTauri » est activé : on utilise donc aussi
  // __TAURI_INTERNALS__, toujours présent dans l'application de bureau (c'est ce que teste isDesktop).
  if (w.__TAURI__?.core) return w.__TAURI__.core.invoke<T>(cmd, args);
  if (w.__TAURI_INTERNALS__) return w.__TAURI_INTERNALS__.invoke<T>(cmd, args);
  return Promise.reject(new Error("Disponible uniquement dans l'application de bureau."));
}

let cached: Promise<string> | null = null;
/** Version de l'application installée (celle du numéro de la release). */
export function appVersion(): Promise<string> {
  if (!cached) cached = invoke<string>("app_version");
  return cached;
}
