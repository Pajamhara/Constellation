// Pastille de notification sur l'icône de la barre des tâches (comme Discord ou WhatsApp).
// Windows : icône de superposition dessinée ici pixel par pixel ; macOS / Linux : compteur natif.
import { isDesktop } from "../config";

const SIZE = 32;
const RED: [number, number, number] = [242, 63, 66];

// Chiffres en police 5×7 (« 1 » = point allumé)
const GLYPHS: Record<string, string[]> = {
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00010", "00100", "01000", "11111"],
  "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  "+": ["00000", "00100", "00100", "11111", "00100", "00100", "00000"],
};

/** Pastille rouge ronde avec le nombre en blanc (« 9+ » au-delà de 9), en RGBA 32×32. */
export function drawBadge(count: number): Uint8Array {
  const px = new Uint8Array(SIZE * SIZE * 4);
  const c = (SIZE - 1) / 2, radius = SIZE / 2 - 0.5;
  for (let y = 0; y < SIZE; y++)
    for (let x = 0; x < SIZE; x++) {
      const a = Math.max(0, Math.min(1, radius + 0.5 - Math.hypot(x - c, y - c))); // bord adouci
      const i = (y * SIZE + x) * 4;
      px[i] = RED[0]; px[i + 1] = RED[1]; px[i + 2] = RED[2]; px[i + 3] = Math.round(a * 255);
    }
  const text = count > 9 ? "9+" : String(Math.max(0, Math.floor(count)));
  const scale = text.length === 1 ? 3 : 2, gap = scale;
  const w = text.length * 5 * scale + (text.length - 1) * gap, h = 7 * scale;
  const x0 = Math.round((SIZE - w) / 2), y0 = Math.round((SIZE - h) / 2);
  [...text].forEach((ch, n) => {
    const g = GLYPHS[ch];
    for (let gy = 0; gy < 7; gy++)
      for (let gx = 0; gx < 5; gx++) {
        if (g[gy][gx] !== "1") continue;
        for (let sy = 0; sy < scale; sy++)
          for (let sx = 0; sx < scale; sx++) {
            const x = x0 + n * (5 * scale + gap) + gx * scale + sx, y = y0 + gy * scale + sy;
            const i = (y * SIZE + x) * 4;
            px[i] = px[i + 1] = px[i + 2] = 255; px[i + 3] = 255;
          }
      }
  });
  return px;
}

let last = -1;
/** Affiche (ou retire, si 0) la pastille sur l'icône de l'application dans la barre des tâches. */
export async function setBadge(count: number): Promise<void> {
  if (!isDesktop || count === last) return;
  last = count;
  const { getCurrentWindow } = await import("@tauri-apps/api/window");
  const win = getCurrentWindow();
  if (/windows/i.test(navigator.userAgent)) {
    if (count <= 0) await win.setOverlayIcon(undefined);
    else { const { Image } = await import("@tauri-apps/api/image"); await win.setOverlayIcon(await Image.new(drawBadge(count), SIZE, SIZE)); }
  } else {
    await win.setBadgeCount(count > 0 ? count : undefined);
  }
}
