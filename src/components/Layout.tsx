import { useEffect, useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import Backup from "./Backup";
import ImportBanner from "./ImportBanner";
import Welcome from "./Welcome";
import { AppVersion } from "./AppVersion";
import { sideLink, sideLinkActive, sideLinkIdle, sideLinkPlain } from "./ui";
import { isDesktop } from "../config";

const NAV = [
  { to: "/", label: "Accueil", icon: "🏠", end: true },
  { to: "/calendrier", label: "Calendrier", icon: "📅" },
  { to: "/projets", label: "Projets", icon: "🚀" },
  { to: "/idees", label: "Idées", icon: "💡" },
];

export default function Layout() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains("dark"));
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    try { localStorage.setItem("theme", dark ? "dark" : "light"); } catch { /* préférence non critique */ }
  }, [dark]);

  const link = ({ isActive }: { isActive: boolean }) => `${sideLink} ${isActive ? sideLinkActive : sideLinkIdle}`;

  const toggle = (
    <button onClick={() => setDark((d) => !d)} className={sideLinkPlain}>
      {dark ? "☀️ Mode clair" : "🌙 Mode sombre"}
    </button>
  );

  return (
    <div className="min-h-screen md:grid md:grid-cols-[220px_1fr]">
      <aside className="border-b border-line bg-surface px-3 py-3 md:sticky md:top-0 md:flex md:h-screen md:flex-col md:border-b-0 md:border-r md:px-2.5 md:py-3.5 dark:border-night-line dark:bg-night-surface">
        {/* Logo : même espace en haut et même taille que dans Astra */}
        <div className="hidden items-center gap-2.5 px-2.5 pb-4 pt-1 text-[15px] font-semibold md:flex">
          <svg width="24" height="24" viewBox="0 0 100 100" aria-hidden="true">
            <rect x=".75" y=".75" width="98.5" height="98.5" rx="22" fill="#14202e" stroke="#7fb0e0" strokeOpacity=".3" strokeWidth="1.5" />
            <path d="M24 68 40 40 58 56 76 28M58 56 72 76" fill="none" stroke="#7fb0e0" strokeOpacity=".7" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            <g fill="#7fb0e0"><circle cx="24" cy="68" r="5" /><circle cx="40" cy="40" r="5" /><circle cx="58" cy="56" r="5" /><circle cx="72" cy="76" r="5" /><circle cx="76" cy="28" r="7" /></g>
          </svg>
          Constellation
        </div>
        <nav className="flex gap-0.5 overflow-x-auto md:flex-col md:overflow-visible" aria-label="Navigation principale">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} className={link}>
              {n.icon} {n.label}
            </NavLink>
          ))}
        </nav>
        {/* Bas du menu : Mode clair, Sauvegarder, Restaurer, puis la version */}
        <div className="mt-auto hidden flex-col gap-0.5 pt-3 md:flex">
          {toggle}
          <Backup />
          {isDesktop && <AppVersion className="mt-2.5 px-3 py-1.5 text-xs text-muted dark:text-night-muted" />}
        </div>
      </aside>
      <main className="mx-auto w-full max-w-4xl px-4 py-6 md:px-8 md:pb-10 md:pt-16">
        <ImportBanner />
        <Welcome />
        <Outlet />
        <div className="mt-10 flex flex-col gap-0.5 md:hidden">{toggle}<Backup /></div>
      </main>
    </div>
  );
}
