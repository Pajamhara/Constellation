// Rappels d'évènements : une notification 15 minutes avant le début, une autre au moment du début.
// Ce fichier ne dépend ni de React ni de Tauri : tout ce qui touche au système est injecté (donc testable).
import type { CalendarEvent } from "../types";
import { ymd } from "./format";
import { expand } from "./recurrence";

export const LEAD_MIN = 15;  // « bientôt » : minutes avant le début
export const GRACE_MIN = 10; // rappel « maintenant » encore envoyé jusqu'à 10 min après le début (application ouverte en retard)
const MIN = 60000;
const KEEP_DAYS = 3;
export const FIRED_KEY = "constellation.reminders.fired";

export type ReminderKind = "before" | "start";
export interface Reminder { key: string; kind: ReminderKind; eventId: string; title: string; time: string; endTime?: string; description?: string; startsAt: number; fireAt: number }

const TIME = /^([01]\d|2[0-3]):([0-5]\d)$/;

/** Instant (ms) d'une date AAAA-MM-JJ et d'une heure HH:MM, en heure locale ; null si l'heure est invalide. */
export function startsAtMs(date: string, time: string): number | null {
  const m = TIME.exec(time ?? "");
  if (!m) return null;
  const [y, mo, d] = date.split("-").map(Number);
  return new Date(y, mo - 1, d, Number(m[1]), Number(m[2])).getTime();
}

/** Tous les rappels (les deux types) des occurrences d'aujourd'hui et de demain, avec heure de début. */
export function remindersFor(events: CalendarEvent[], now: Date): Reminder[] {
  const from = ymd(now), to = ymd(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1));
  const out: Reminder[] = [];
  for (const occ of expand(events, from, to)) {
    const e = occ.event;
    if (!e.startTime) continue;                         // évènement sans heure (« toute la journée ») : pas de rappel
    if (!e.recurrence && occ.date !== e.date) continue; // évènement sur plusieurs jours : seulement le premier jour
    const startsAt = startsAtMs(occ.date, e.startTime);
    if (startsAt == null) continue;
    const common = { eventId: e.id, title: e.title, time: e.startTime, endTime: e.endTime, description: e.description, startsAt };
    const base = `${e.id}|${occ.date}|${e.startTime}`; // l'heure fait partie de la clé : changer l'heure d'un évènement relance ses rappels
    out.push({ ...common, key: `${base}|before`, kind: "before", fireAt: startsAt - LEAD_MIN * MIN });
    out.push({ ...common, key: `${base}|start`, kind: "start", fireAt: startsAt });
  }
  return out;
}

/** Rappels à envoyer maintenant et pas encore envoyés. */
export function dueReminders(events: CalendarEvent[], now: Date, fired: Record<string, number>): Reminder[] {
  const t = now.getTime();
  return remindersFor(events, now)
    .filter((r) => !(r.key in fired) && r.fireAt <= t && (r.kind === "before" ? t < r.startsAt : t - r.startsAt <= GRACE_MIN * MIN))
    .sort((a, b) => a.fireAt - b.fireAt);
}

export function reminderText(r: Reminder, now: Date): { title: string; body: string } {
  const hours = r.time + (r.endTime ? `–${r.endTime}` : "");
  const head = r.kind === "before"
    ? (() => { const min = Math.max(1, Math.ceil((r.startsAt - now.getTime()) / MIN)); return `Dans ${min} minute${min > 1 ? "s" : ""} · ${hours}`; })()
    : `Maintenant · ${hours}`;
  const note = (r.description ?? "").split("\n")[0].trim().slice(0, 90);
  return { title: r.title, body: note ? `${head}\n${note}` : head };
}

export interface EngineDeps {
  now: () => Date;
  listEvents: () => Promise<CalendarEvent[]>;
  notify: (n: { title: string; body: string }) => Promise<void>;
  setBadge: (count: number) => Promise<void>;
  isFocused: () => boolean; // fenêtre au premier plan : l'utilisateur regarde déjà l'application, pas de pastille
  storage: { getItem(k: string): string | null; setItem(k: string, v: string): void };
}

export function createEngine(d: EngineDeps) {
  let events: CalendarEvent[] = [];
  let unread = 0;
  let fired: Record<string, number> = {};
  try { fired = JSON.parse(d.storage.getItem(FIRED_KEY) || "{}") || {}; } catch { fired = {}; }

  return {
    async refresh() { events = await d.listEvents(); },
    /** À appeler régulièrement : envoie les rappels échus. Renvoie leur nombre. */
    async tick(): Promise<number> {
      const now = d.now(), t = now.getTime();
      let changed = false;
      for (const [k, at] of Object.entries(fired)) if (at < t - KEEP_DAYS * 864e5) { delete fired[k]; changed = true; } // ménage
      const due = dueReminders(events, now, fired);
      let badge = false;
      for (const r of due) {
        fired[r.key] = r.fireAt; changed = true; // marqué avant l'envoi : jamais deux fois, même si l'envoi échoue
        try { await d.notify(reminderText(r, now)); } catch { /* notifications refusées par le système */ }
        if (!d.isFocused()) { unread++; badge = true; }
      }
      if (changed) d.storage.setItem(FIRED_KEY, JSON.stringify(fired));
      if (badge) await d.setBadge(unread);
      return due.length;
    },
    /** L'utilisateur est revenu dans l'application : la pastille disparaît. */
    async seen() { if (unread) { unread = 0; await d.setBadge(0); } },
    get unread() { return unread; },
  };
}
