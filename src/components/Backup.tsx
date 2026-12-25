import { useRef, useState } from "react";
import { exportBackup, importBackup } from "../data/backup";
import { sideLinkPlain } from "./ui";

/** Boutons « Sauvegarder » et « Restaurer » (rendus à la suite du bouton de thème dans le menu). */
export default function Backup() {
  const file = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState("");

  const onFile = async (f?: File) => {
    if (!f) return;
    try { setMsg(`${await importBackup(f)} élément(s) restauré(s). Rechargez la page.`); }
    catch { setMsg("Fichier de sauvegarde invalide."); }
  };

  return (
    <>
      <button className={sideLinkPlain} onClick={() => exportBackup().catch(() => setMsg("Export impossible."))}>⬇️ Sauvegarder</button>
      <button className={sideLinkPlain} onClick={() => file.current?.click()}>⬆️ Restaurer</button>
      <input ref={file} type="file" accept="application/json" hidden onChange={(e) => onFile(e.target.files?.[0])} />
      {msg && <p role="status" className="px-3 pt-1 text-xs text-muted dark:text-night-muted">{msg}</p>}
    </>
  );
}
