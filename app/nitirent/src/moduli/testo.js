// UNICO posto per la pulizia dei testi (copiato da richiesta-ape). Mai eccezioni: null, undefined e tipi sbagliati danno "".
// Surrogati spaiati tolti qui: encodeURIComponent li rifiuta.
const SPAIATI = /[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/g;
const comeTesto = (s) => (typeof s === "string" || (typeof s === "number" && Number.isFinite(s)) ? String(s).replace(SPAIATI, "") : "");

const BORDI = /^[\s​-‍⁠﻿]+|[\s​-‍⁠﻿]+$/g;

// Toglie caratteri di controllo (a capo e tab diventano spazio), spazi doppi e ai bordi.
export function pulisci(s) {
  return comeTesto(s)
    .replace(/[\t\r\n]/g, " ")
    .replace(/[\u0000-\u001f\u007f-\u009f]/g, "")
    .replace(/ +/g, " ")
    .replace(BORDI, ""); // invisibili tolti solo ai bordi; in mezzo restano: U+200D tiene unite le emoji
}

export function soloCifre(s) {
  const t = comeTesto(s);
  return /[eE]|Infinity|NaN/.test(t) && typeof s === "number" ? "" : t.replace(/[^0-9]/g, ""); // numeri in notazione esponenziale o non finiti: niente cifre utili
}

// Taglia a n caratteri senza spezzare una coppia surrogata (emoji).
export function taglia(s, n) {
  const t = comeTesto(s);
  if (typeof n !== "number" || !(n >= 0)) return ""; // n negativo, NaN o non numero
  if (t.length <= n) return t;
  const r = t.slice(0, n);
  const c = r.charCodeAt(n - 1);
  return c >= 0xd800 && c <= 0xdbff ? r.slice(0, -1) : r;
}
