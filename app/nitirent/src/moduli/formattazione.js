// Solo visualizzazione. Dato non valido = testo vuoto (la sezione sparisce).
import { pulisci } from "./testo.js";

// R12: centesimi interi -> "3.374,80 €".
export function euro(cent) {
  if (typeof cent !== "number" || !Number.isSafeInteger(cent) || cent < 0) return "";
  const intero = String(Math.floor(cent / 100)).replace(/\B(?=(\d{3})+$)/g, ".");
  return `${intero},${String(cent % 100).padStart(2, "0")} €`;
}

// Solo date complete con fuso (Z o +hh:mm); mostrata a ora italiana.
export function dataBreve(iso) {
  const s = pulisci(iso);
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d+)?(Z|[+-]\d{2}:\d{2})$/.exec(s);
  if (!m) return "";
  const [a, me, g, o, mi, se] = m.slice(1, 7).map(Number);
  if (a < 1000 || o > 23 || mi > 59 || se > 59) return "";
  const c = new Date(Date.UTC(a, me - 1, g)); // niente 30 febbraio
  if (c.getUTCFullYear() !== a || c.getUTCMonth() !== me - 1 || c.getUTCDate() !== g) return "";
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return "";
  const t = new Intl.DateTimeFormat("it-IT", { timeZone: "Europe/Rome", day: "2-digit", month: "2-digit", year: "numeric" }).format(d);
  return /^\d{2}\/\d{2}\/\d{4}$/.test(t) ? t : "";
}
