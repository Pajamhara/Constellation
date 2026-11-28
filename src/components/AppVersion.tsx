import { useEffect, useState } from "react";
import { appVersion } from "../lib/desktop";

/** « Constellation v0.1.9 » : visible uniquement dans l'application de bureau. */
export function AppVersion({ className }: { className?: string }) {
  const [version, setVersion] = useState("");
  useEffect(() => { appVersion().then(setVersion).catch(() => { /* hors application de bureau */ }); }, []);
  return version ? <p className={className}>Constellation v{version}</p> : null;
}
