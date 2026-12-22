// UNICO posto per telefono e numeri. Mai eccezioni: ingressi sbagliati danno {ok:false}.
import { pulisci, soloCifre } from "./testo.js";

// Almeno 6 cifre; accetta spazi, trattini, punti, parentesi e + iniziale.
export function telefonoValido(t) {
  const errore = { ok: false, errore: "Telefono non valido" };
  if (typeof t !== "string") return errore;
  const grezzo = pulisci(t);
  // "+" ammesso solo all'inizio, anche tra parentesi: "(+39) ..."
  if (/[^0-9 +().\-]/.test(grezzo) || grezzo.replace(/^\(?\+/, "").includes("+")) return errore;
  const cifre = soloCifre(grezzo);
  if (cifre.length < 6 || cifre.length > 15) return errore;
  return { ok: true, cifre };
}

// "700" -> 70000, "700,50" -> 70050. Solo positivi, max 2 decimali, virgola o punto.
// Con ammettiZero=true accetta anche 0 (es. utenze); di base lo zero e rifiutato.
export function importoInCent(valore, ammettiZero = false) {
  const errore = { ok: false, errore: "Importo non valido" };
  let t = typeof valore === "number" ? String(valore) : pulisci(valore);
  // Punto delle migliaia: gruppi da esattamente 3 cifre; solo nei testi (un numero JS usa il punto decimale).
  if (typeof valore !== "number" && /^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(t)) t = t.replace(/\./g, "");
  const m = /^(\d{1,9})(?:[.,](\d{1,2}))?$/.exec(t);
  if (!m) return errore;
  const cent = Number(m[1]) * 100 + Number((m[2] || "").padEnd(2, "0"));
  if (!(cent > 0 || (ammettiZero && cent === 0)) || !Number.isSafeInteger(cent)) return errore;
  return { ok: true, valore: cent };
}

// Intero tra min e max (estremi inclusi, minimo 1). Accetta numero o testo di sole cifre.
export function numeroPlausibile(valore, min, max) {
  const errore = { ok: false, errore: "Numero non valido" };
  const t = typeof valore === "number" ? String(valore) : pulisci(valore);
  if (!/^[0-9]+$/.test(t)) return errore;
  const n = Number(t);
  if (!Number.isSafeInteger(n) || n < 1 || !(n >= min) || !(n <= max)) return errore;
  return { ok: true, valore: n };
}
