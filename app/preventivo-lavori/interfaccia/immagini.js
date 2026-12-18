// Preparazione di foto e logo nel browser prima del caricamento (gruppo 9).
// Ridisegnare l'immagine su un canvas butta via EXIF e posizione GPS: il file caricato non ha mai metadati.
import { eImmagineVera } from './logica.js';

// Valori prudenti per il piano gratuito (vedi DECISIONI.md).
export const FOTO = { latoMax: 1200, maxByte: 300 * 1024, maxOriginale: 15 * 1024 * 1024, maxPerPreventivo: 6 };
export const LOGO = { latoMax: 600, maxByte: 150 * 1024, maxOriginale: 1024 * 1024 };

export const MSG_IMG = {
  tipo: 'Questo file non è un\'immagine. Scegli un file PNG, JPG o WebP.',
  grande: (mb) => `Il file è troppo grande: massimo ${mb} MB. Scegline uno più piccolo.`,
  illeggibile: 'Non riesco a leggere questa immagine. Provane un\'altra.',
  pesante: 'Non riesco a ridurre abbastanza questa immagine. Provane un\'altra.',
  troppe: (n) => `Puoi aggiungere al massimo ${n} foto. Togline una per metterne un'altra.`,
};

// Controllo prima di decodificare (puro): intestazione vera e peso del file originale.
export function controllaFile(size, intestazione, maxOriginale) {
  if (!eImmagineVera(intestazione)) return { ok: false, messaggio: MSG_IMG.tipo };
  if (!Number.isFinite(size) || size <= 0) return { ok: false, messaggio: MSG_IMG.illeggibile };
  if (size > maxOriginale) return { ok: false, messaggio: MSG_IMG.grande(Math.round(maxOriginale / 1048576)) };
  return { ok: true };
}

// Misure (pure): zona da prendere dall'originale e dimensione finale. Con ritaglio43 la zona e' 4:3 centrata (niente bande nel PDF).
export function misureUscita(w, h, lato, ritaglio43) {
  if (!(w > 0 && h > 0)) return null;
  let sx = 0, sy = 0, sw = w, sh = h;
  if (ritaglio43) {
    if (w * 3 > h * 4) { sw = Math.round(h * 4 / 3); sx = Math.floor((w - sw) / 2); } // troppo larga
    else { sh = Math.round(w * 3 / 4); sy = Math.floor((h - sh) / 2); } // troppo alta
  }
  const k = Math.min(1, lato / Math.max(sw, sh));
  return { sx, sy, sw, sh, w: Math.max(1, Math.round(sw * k)), h: Math.max(1, Math.round(sh * k)) };
}

const aBlob = (canvas, tipo, q) => new Promise((ok) => canvas.toBlob((b) => ok(b), tipo, q));

// file -> { ok, blob, nome } oppure { ok:false, messaggio }. tipo 'foto' = JPEG 4:3, 'logo' = PNG (JPEG su bianco se pesa troppo).
export async function preparaImmagine(file, tipo) {
  const o = tipo === 'logo' ? LOGO : FOTO;
  try {
    if (!file || typeof file.slice !== 'function') return { ok: false, messaggio: MSG_IMG.illeggibile };
    const c = controllaFile(file.size, new Uint8Array(await file.slice(0, 16).arrayBuffer()), o.maxOriginale);
    if (!c.ok) return c;
    let bmp;
    try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { return { ok: false, messaggio: MSG_IMG.illeggibile }; }
    let lato = o.latoMax;
    for (let giro = 0; giro < 4; giro++, lato = Math.round(lato * 0.8)) {
      const m = misureUscita(bmp.width, bmp.height, lato, tipo === 'foto');
      if (!m) break;
      const cv = document.createElement('canvas'); cv.width = m.w; cv.height = m.h;
      const x = cv.getContext('2d');
      x.drawImage(bmp, m.sx, m.sy, m.sw, m.sh, 0, 0, m.w, m.h);
      const prove = tipo === 'logo' ? [['image/png'], ['image/jpeg', 0.85]] : [0.85, 0.75, 0.65, 0.55].map((q) => ['image/jpeg', q]);
      for (const [t, q] of prove) {
        if (t === 'image/jpeg') { // JPEG non ha trasparenza: sfondo bianco dietro
          x.globalCompositeOperation = 'destination-over'; x.fillStyle = '#fff'; x.fillRect(0, 0, m.w, m.h); }
        const b = await aBlob(cv, t, q);
        if (b && b.size <= o.maxByte) { bmp.close?.(); return { ok: true, blob: b, nome: (tipo === 'logo' ? 'logo' : 'foto') + (t === 'image/png' ? '.png' : '.jpg') }; }
      }
    }
    bmp.close?.();
    return { ok: false, messaggio: MSG_IMG.pesante };
  } catch { return { ok: false, messaggio: MSG_IMG.illeggibile }; }
}
