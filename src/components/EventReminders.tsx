import { useEffect, useState } from "react";
import { isDesktop } from "../config";
import { store } from "../data";
import { setBadge } from "../lib/badge";
import { createEngine } from "../lib/reminders";
import type { CalendarEvent } from "../types";

const ENABLED_KEY = "constellation.reminders.enabled";
const SETTING_EVENT = "constellation:reminders-setting";
/** Envoyé par la liste des évènements quand ils changent, pour que les rappels en tiennent compte tout de suite. */
export const DATA_CHANGED_EVENT = "constellation:data-changed";

const enabled = () => localStorage.getItem(ENABLED_KEY) !== "off";

async function notify(n: { title: string; body: string }) {
  const { isPermissionGranted, requestPermission, sendNotification } = await import("@tauri-apps/plugin-notification");
  let ok = await isPermissionGranted();
  if (!ok) ok = (await requestPermission()) === "granted";
  if (ok) sendNotification(n);
}

/** Rappels d'évènements (application de bureau) : notification 15 minutes avant et au début, pastille sur l'icône. */
export default function EventReminders({ tickMs = 15000, refreshMs = 60000 }: { tickMs?: number; refreshMs?: number }) {
  useEffect(() => {
    if (!isDesktop) return;
    const engine = createEngine({
      now: () => new Date(),
      listEvents: () => store.list<CalendarEvent>("events"),
      notify, setBadge, storage: localStorage,
      isFocused: () => document.hasFocus() && document.visibilityState === "visible",
    });
    const safe = (fn: () => Promise<unknown>) => () => { fn().catch(() => { /* hors ligne ou pas encore connecté : on réessaiera */ }); };
    const tick = safe(async () => { if (enabled()) await engine.tick(); });
    const refresh = safe(async () => { if (enabled()) { await engine.refresh(); await engine.tick(); } });
    const seen = safe(() => engine.seen());
    const onSetting = safe(async () => { if (enabled()) { await engine.refresh(); await engine.tick(); } else await setBadge(0); });

    refresh();
    const t1 = setInterval(tick, tickMs), t2 = setInterval(refresh, refreshMs);
    addEventListener("focus", seen); addEventListener(DATA_CHANGED_EVENT, refresh); addEventListener(SETTING_EVENT, onSetting);
    const onVisible = () => { if (document.visibilityState === "visible") seen(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(t1); clearInterval(t2);
      removeEventListener("focus", seen); removeEventListener(DATA_CHANGED_EVENT, refresh); removeEventListener(SETTING_EVENT, onSetting);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [tickMs, refreshMs]);
  return null;
}

/** Interrupteur « Rappels » (page Calendrier, application de bureau uniquement). */
export function RemindersToggle() {
  const [on, setOn] = useState(enabled);
  if (!isDesktop) return null;
  const toggle = () => {
    localStorage.setItem(ENABLED_KEY, on ? "off" : "on");
    setOn(!on);
    dispatchEvent(new Event(SETTING_EVENT));
  };
  return (
    <button type="button" onClick={toggle} aria-pressed={on} title="Notification 15 minutes avant un évènement et à son début, avec une pastille sur l'icône de la barre des tâches"
      className="rounded-md border border-line px-3 py-1.5 text-sm text-muted dark:border-night-line dark:text-night-muted">
      {on ? "🔔 Rappels activés" : "🔕 Rappels désactivés"}
    </button>
  );
}
