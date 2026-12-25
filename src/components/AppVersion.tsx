import { useEffect, useState } from "react";
import { appVersion } from "../lib/desktop";
import { CHECK_UPDATE_EVENT } from "./UpdateChecker";

/** « Constellation v0.1.9 » : visible uniquement dans l'application de bureau. Un clic recherche les mises à jour. */
export function AppVersion({ className }: { className?: string }) {
  const [version, setVersion] = useState("");
  useEffect(() => { appVersion().then(setVersion).catch(() => { /* hors application de bureau */ }); }, []);
  return version ? (
    <button type="button" title="Rechercher les mises à jour" onClick={() => dispatchEvent(new Event(CHECK_UPDATE_EVENT))} className={`${className ?? ""} block w-full text-left hover:text-accent dark:hover:text-night-accent`}>
      Constellation v{version}
    </button>
  ) : null;
}
