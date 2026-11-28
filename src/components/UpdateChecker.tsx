import { useEffect, useState } from "react";
import { GITHUB_REPO, isDesktop } from "../config";
import { appVersion, invoke } from "../lib/desktop";
import { isNewer } from "../lib/version";
import { Modal, btn } from "./ui";

type Found = { current: string; version: string; url: string };
type Release = { tag_name?: string; html_url: string; assets?: { name: string; browser_download_url: string }[] };

/** Au démarrage de l'application de bureau : compare sa version à la dernière release GitHub publiée. */
export default function UpdateChecker() {
  const [found, setFound] = useState<Found | null>(null);
  const [opened, setOpened] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isDesktop) return;
    (async () => {
      try {
        const current = await appVersion();
        const res = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/releases/latest`, { headers: { Accept: "application/vnd.github+json" } });
        if (!res.ok) return; // aucune release publiée, limite atteinte… on ignore en silence
        const rel = (await res.json()) as Release;
        const version = (rel.tag_name ?? "").replace(/^v/, "");
        if (!isNewer(version, current)) return;
        const setup = rel.assets?.find((a) => /setup\.exe$/i.test(a.name));
        setFound({ current, version, url: setup?.browser_download_url ?? rel.html_url });
      } catch { /* hors ligne : rien à signaler */ }
    })();
  }, []);

  if (!found) return null;

  const download = async () => {
    try { await invoke("open_url", { url: found.url }); setOpened(true); }
    catch { setError(`Impossible d'ouvrir le lien. Rendez-vous sur https://github.com/${GITHUB_REPO}/releases`); }
  };

  return (
    <Modal title="Nouvelle version disponible" onClose={() => setFound(null)}>
      {opened ? (
        <p className="text-sm">Le téléchargement démarre dans votre navigateur. Une fois terminé, quittez Constellation (icône de la zone de notification, puis « Quitter ») et lancez l'installateur.</p>
      ) : (
        <p className="text-sm">Constellation <strong>v{found.version}</strong> est disponible (vous avez la v{found.current}). Télécharger l'installateur maintenant ?</p>
      )}
      {error && <p role="alert" className="mt-3 text-sm text-red-600 dark:text-red-400">{error}</p>}
      <div className="mt-5 flex justify-end gap-2">
        <button onClick={() => setFound(null)} className="rounded-md px-3 py-2 text-sm text-muted dark:text-night-muted">{opened ? "Fermer" : "Plus tard"}</button>
        {!opened && <button onClick={download} autoFocus className={btn}>Télécharger</button>}
      </div>
    </Modal>
  );
}
