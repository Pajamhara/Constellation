import { useEffect, useState } from "react";
import { importLocalToRemote, localItemCount } from "../data/migrate";
import { supabase } from "../data/supabaseClient";
import { btn } from "./ui";

/** Propose d'importer les données de l'ancienne version locale vers le compte (affiché seulement si nécessaire). */
export default function ImportBanner() {
  const [pending, setPending] = useState(0);
  const [msg, setMsg] = useState("");

  useEffect(() => { localItemCount().then(setPending); }, []);

  if (!supabase || (pending === 0 && !msg)) return null;

  const run = async () => {
    setMsg("Import en cours…");
    try {
      const n = await importLocalToRemote();
      setMsg(`${n} élément(s) importé(s). Rechargez la page pour les voir.`);
      setPending(0);
    } catch (e) { setMsg(`Import interrompu : ${(e as Error).message}`); }
  };

  return (
    <div className="mb-6 space-y-2 text-sm">
      {pending > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-line p-3 dark:border-night-line">
          <span>{pending} élément(s) de l'ancienne version locale trouvé(s) dans ce navigateur. Les copier vers votre compte ?</span>
          <button className={btn} onClick={run}>Importer</button>
        </div>
      )}
      {msg && <p role="status">{msg}</p>}
    </div>
  );
}
