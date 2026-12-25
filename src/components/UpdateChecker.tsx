import { useCallback, useEffect, useRef, useState } from "react";
import { isDesktop } from "../config";
import { appVersion } from "../lib/desktop";
import { advance, amountText, friendlyError, notesText, startProgress, type DownloadEvent, type Progress } from "../lib/updater";
import { Logo } from "./Logo";
import { btn, card } from "./ui";

/** Événement envoyé par la version affichée dans la barre latérale pour lancer une recherche manuelle. */
export const CHECK_UPDATE_EVENT = "constellation:check-update";

type State =
  | { kind: "idle" }
  | { kind: "available"; current: string; version: string; notes: string }
  | { kind: "downloading"; version: string; progress: Progress }
  | { kind: "installing"; version: string }
  | { kind: "ready"; version: string }
  | { kind: "uptodate"; current: string }
  | { kind: "error"; message: string };

type Handle = { version: string; body?: string; downloadAndInstall: (cb: (e: DownloadEvent) => void) => Promise<void> };

/** Mise à jour automatique (signée) depuis les releases GitHub : fenêtre aux couleurs de l'application. */
export default function UpdateChecker() {
  const [state, setState] = useState<State>({ kind: "idle" });
  const [background, setBackground] = useState(false); // téléchargement poursuivi sans fenêtre
  const handle = useRef<Handle | null>(null);
  const current = useRef("");

  const check = useCallback(async (manual: boolean) => {
    try {
      current.current = await appVersion();
      const { check: checkPlugin } = await import("@tauri-apps/plugin-updater");
      const update = (await checkPlugin()) as Handle | null;
      if (!update) { if (manual) setState({ kind: "uptodate", current: current.current }); return; }
      handle.current = update;
      setBackground(false);
      setState({ kind: "available", current: current.current, version: update.version, notes: notesText(update.body) });
    } catch (e) {
      if (manual) setState({ kind: "error", message: friendlyError(e) }); // au démarrage, hors ligne : on reste silencieux
    }
  }, []);

  useEffect(() => {
    if (!isDesktop) return;
    const t = setTimeout(() => check(false), 3000);
    const onManual = () => check(true);
    addEventListener(CHECK_UPDATE_EVENT, onManual);
    return () => { clearTimeout(t); removeEventListener(CHECK_UPDATE_EVENT, onManual); };
  }, [check]);

  const download = async () => {
    const h = handle.current;
    if (!h) return;
    let p = startProgress(Date.now());
    setState({ kind: "downloading", version: h.version, progress: p });
    try {
      await h.downloadAndInstall((e) => {
        p = advance(p, e, Date.now());
        if (e.event === "Finished") setState({ kind: "installing", version: h.version });
        else setState({ kind: "downloading", version: h.version, progress: p });
      });
      // Windows quitte l'application pendant l'installation : on n'arrive ici que sur macOS et Linux.
      setBackground(false);
      setState({ kind: "ready", version: h.version });
    } catch (e) {
      setBackground(false);
      setState({ kind: "error", message: friendlyError(e) });
    }
  };

  const restart = async () => {
    try { const { relaunch } = await import("@tauri-apps/plugin-process"); await relaunch(); }
    catch (e) { setState({ kind: "error", message: friendlyError(e) }); }
  };

  const close = () => setState({ kind: "idle" });
  const busy = state.kind === "downloading" || state.kind === "installing";

  useEffect(() => {
    if (state.kind === "idle" || busy) return;
    const h = (e: KeyboardEvent) => e.key === "Escape" && close();
    addEventListener("keydown", h);
    return () => removeEventListener("keydown", h);
  }, [state.kind, busy]);

  if (state.kind === "idle") return null;

  // Téléchargement poursuivi en arrière-plan : petit témoin en bas à droite
  if (state.kind === "downloading" && background) {
    return (
      <button onClick={() => setBackground(false)} className={`${card} fixed bottom-4 right-4 z-30 w-64 p-3 text-left text-xs shadow-lg`}>
        <span className="font-semibold">Téléchargement de la mise à jour… {state.progress.percent} %</span>
        <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-line dark:bg-night-line"><span className="block h-full rounded-full bg-accent dark:bg-night-accent" style={{ width: `${state.progress.percent}%` }} /></span>
      </button>
    );
  }

  let title = "", sub = "", body: React.ReactNode = null, foot: React.ReactNode = null;
  const later = (label = "Plus tard") => <button onClick={close} className="rounded-md px-3 py-2 text-sm text-muted dark:text-night-muted">{label}</button>;

  if (state.kind === "available") {
    title = "Mise à jour disponible"; sub = `Constellation ${state.version} est disponible`;
    body = (<>
      <div className="mt-5 flex items-center gap-2 text-sm">
        <span className="rounded-full bg-paper px-3 py-1 tabular-nums dark:bg-night">v{state.current}</span>
        <span className="text-muted dark:text-night-muted">→</span>
        <span className="rounded-full bg-accent/10 px-3 py-1 font-semibold tabular-nums text-accent dark:bg-night-accent/15 dark:text-night-accent">v{state.version}</span>
      </div>
      {state.notes && (
        <div className="mt-4 max-h-40 overflow-auto rounded-lg bg-paper p-3 text-[13px] dark:bg-night">
          <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-muted dark:text-night-muted">Nouveautés</div>
          <div className="whitespace-pre-wrap">{state.notes}</div>
        </div>
      )}
    </>);
    foot = <>{later()}<button onClick={download} autoFocus className={btn}>Télécharger</button></>;
  } else if (state.kind === "downloading") {
    title = "Téléchargement en cours…"; sub = "Constellation se met à jour";
    body = (<>
      <div role="progressbar" aria-valuenow={state.progress.percent} aria-valuemin={0} aria-valuemax={100} className="mt-6 h-2.5 overflow-hidden rounded-full bg-paper dark:bg-night">
        <div className="h-full rounded-full bg-accent transition-[width] duration-200 dark:bg-night-accent" style={{ width: `${state.progress.percent}%` }} />
      </div>
      <div className="mt-2 flex justify-between text-xs tabular-nums text-muted dark:text-night-muted"><span>{state.progress.percent} %</span><span>{amountText(state.progress)}</span></div>
    </>);
    foot = <button onClick={() => setBackground(true)} className="rounded-md px-3 py-2 text-sm text-muted dark:text-night-muted">Continuer en arrière-plan</button>;
  } else if (state.kind === "installing") {
    title = "Installation en cours…"; sub = "Constellation va redémarrer tout seul";
    body = <div className="mt-6 h-2.5 animate-pulse overflow-hidden rounded-full bg-accent/30 dark:bg-night-accent/30" />;
  } else if (state.kind === "ready") {
    title = "Mise à jour prête"; sub = `Constellation ${state.version} est installée`;
    body = <p className="mt-5 text-sm text-muted dark:text-night-muted">Constellation doit redémarrer pour terminer. Tes données sont conservées.</p>;
    foot = <>{later()}<button onClick={restart} autoFocus className={btn}>Redémarrer maintenant</button></>;
  } else if (state.kind === "uptodate") {
    title = "Constellation est à jour"; sub = `Tu utilises la dernière version (v${state.current})`;
    foot = <button onClick={close} autoFocus className={btn}>OK</button>;
  } else {
    title = "Mise à jour impossible"; sub = state.message;
    foot = <button onClick={close} autoFocus className={btn}>OK</button>;
  }

  return (
    <div className="fixed inset-0 z-30 grid place-items-center bg-black/50 p-4" onMouseDown={() => !busy && close()}>
      <div role="dialog" aria-modal="true" aria-label={title} className={`${card} w-full max-w-md p-6 shadow-2xl`} onMouseDown={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-4">
          <Logo size={56} />
          <div className="min-w-0">
            <h2 className="text-lg font-semibold leading-tight">{title}</h2>
            <p className="mt-0.5 text-sm text-muted dark:text-night-muted">{sub}</p>
          </div>
        </div>
        {body}
        {foot && <div className="mt-6 flex justify-end gap-2">{foot}</div>}
      </div>
    </div>
  );
}
