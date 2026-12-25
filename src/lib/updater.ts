// Mise à jour automatique : calculs d'affichage (progression, textes) séparés de l'interface pour pouvoir les tester.

export type DownloadEvent =
  | { event: "Started"; data: { contentLength?: number } }
  | { event: "Progress"; data: { chunkLength: number } }
  | { event: "Finished" };

export type Progress = { downloaded: number; total: number; percent: number; speed: number; startedAt: number };

export const startProgress = (now: number): Progress => ({ downloaded: 0, total: 0, percent: 0, speed: 0, startedAt: now });

/** Fait avancer la progression à chaque événement du téléchargement. */
export function advance(p: Progress, e: DownloadEvent, now: number): Progress {
  switch (e.event) {
    case "Started":
      return { ...p, total: e.data.contentLength ?? 0, startedAt: now };
    case "Progress": {
      const downloaded = p.downloaded + e.data.chunkLength;
      const secs = Math.max(0.25, (now - p.startedAt) / 1000);
      return { ...p, downloaded, percent: p.total ? Math.min(100, Math.round((downloaded / p.total) * 100)) : 0, speed: downloaded / secs };
    }
    case "Finished":
      return { ...p, percent: 100, downloaded: p.total || p.downloaded };
  }
}

const MB = 1048576;
export function formatSize(n: number): string {
  return n >= MB ? `${(n / MB).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} Mo` : `${Math.round(n / 1024)} Ko`;
}

/** « 35 / 87 Mo · 3,2 Mo/s » : l'unité n'est écrite qu'une fois. */
export function amountText(p: Progress): string {
  const big = p.total >= MB, f = (n: number) => (big ? n / MB : n / 1024).toLocaleString("fr-FR", { maximumFractionDigits: 0 });
  const amount = p.total ? `${f(p.downloaded)} / ${f(p.total)} ${big ? "Mo" : "Ko"}` : "";
  return amount + (p.speed ? `${amount ? " · " : ""}${formatSize(p.speed)}/s` : "");
}

/** Notes de version : texte brut lisible. Le texte générique d'une release vide n'est pas affiché. */
export function notesText(body?: string | null): string {
  const t = (body ?? "")
    .replace(/<[^>]+>/g, "").replace(/^#{1,6}\s*/gm, "").replace(/\*\*|__|`/g, "").replace(/^\s*[-*]\s+/gm, "• ")
    .replace(/\n{3,}/g, "\n\n").trim();
  if (!t || /^installateurs? windows/i.test(t)) return "";
  return t.slice(0, 1500);
}

/** Message d'erreur lisible (les erreurs du plugin sont en anglais et techniques). */
export function friendlyError(e: unknown): string {
  const m = String((e as { message?: string })?.message ?? e ?? "");
  if (/signature/i.test(m)) return "La signature de la mise à jour est invalide : elle n'a pas été installée.";
  if (/error sending request|network|failed to fetch|dns|connect|timed? ?out|offline/i.test(m)) return "Impossible de joindre GitHub : vérifie ta connexion Internet puis réessaie.";
  if (/valid release json|404|not found/i.test(m)) return "Aucune mise à jour n'est publiée pour le moment.";
  return `Une erreur est survenue : ${m || "cause inconnue"}.`;
}
