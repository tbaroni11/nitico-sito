// MODULO CRITICO (R19-R21, R50). Date = "AAAA-MM-GG" (giorno di calendario, Europe/Rome). Nessun orario.
// I numeri (90 giorni, 7, 12 mesi) vengono solo da config.js.
import { LIMITI } from "./config.js";
import { pulisci } from "./testo.js";

const MOTIVO_MIN = 5; // P
const MOTIVO_MAX = 200; // P

function parti(d) {
  if (typeof d !== "string") return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d);
  if (!m) return null;
  const [a, me, g] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const c = new Date(Date.UTC(a, me - 1, g));
  if (a < 1000 || c.getUTCFullYear() !== a || c.getUTCMonth() !== me - 1 || c.getUTCDate() !== g) return null;
  return { a, me, g };
}
const testoData = (ms) => new Date(ms).toISOString().slice(0, 10);

export const dataValida = (d) => parti(d) !== null;

export function aggiungiGiorni(d, n) {
  const p = parti(d);
  return p ? testoData(Date.UTC(p.a, p.me - 1, p.g) + n * 86400000) : null;
}

// Stesso giorno del mese dopo n mesi; se non esiste (29 febbraio) = ultimo giorno del mese.
export function aggiungiMesi(d, n) {
  const p = parti(d);
  if (!p) return null;
  const ultimo = new Date(Date.UTC(p.a, p.me - 1 + n + 1, 0)).getUTCDate();
  return testoData(Date.UTC(p.a, p.me - 1 + n, Math.min(p.g, ultimo)));
}

export function giorniTra(da, a) {
  const x = parti(da);
  const y = parti(a);
  return x && y ? Math.round((Date.UTC(y.a, y.me - 1, y.g) - Date.UTC(x.a, x.me - 1, x.g)) / 86400000) : null;
}

export function dataIt(d) {
  const p = parti(d);
  return p ? `${String(p.g).padStart(2, "0")}/${String(p.me).padStart(2, "0")}/${p.a}` : "";
}

export function scadenzaScelto(sceltoIl) {
  const s = aggiungiGiorni(sceltoIl, LIMITI.giorniScelto);
  if (!s) throw new Error("Data della scelta non valida");
  return s;
}

// Senza candidati = nessuna scadenza. Il tetto vale anche contro una proroga troppo lunga (difesa).
// R19c: il tetto di 12 mesi e contato dalla candidatura di ciascun candidato. Con primaCandidatura (il candidato piu vecchio)
// si ottiene la prima data in cui qualcuno viene cancellato; senza, la data dell'ultimo candidato.
export function scadenzaCasa(dati) {
  let ultima, proroga, prima;
  try { ultima = dati?.ultimaCandidatura; proroga = dati?.prorogaFino; prima = dati?.primaCandidatura; } catch { return null; }
  if (!dataValida(ultima)) return null;
  const base = aggiungiGiorni(ultima, LIMITI.giorniCasa);
  const tetto = aggiungiMesi(dataValida(prima) && prima < ultima ? prima : ultima, LIMITI.maxMesiProroga);
  const voluta = dataValida(proroga) && proroga > base ? proroga : base;
  return voluta < tetto ? voluta : tetto;
}

export function prorogaValida(dati) {
  const no = (errore, extra) => ({ ok: false, errore, ...extra });
  let ultima, prima, attuale, nuova, motivo, scelto;
  try { ({ ultimaCandidatura: ultima, primaCandidatura: prima, scadenzaAttuale: attuale, nuovaData: nuova, motivo, sceltoIl: scelto } = dati); } catch { return no("Dati non validi"); }
  if (scelto) return no(`La casa ha gia un inquilino scelto: i suoi dati si cancellano dopo ${LIMITI.giorniScelto} giorni`); // R19
  if (!dataValida(ultima)) return no("Non ci sono candidati da conservare");
  if (!dataValida(nuova)) return no("Data non valida");
  const m = pulisci(motivo);
  if (m.length < MOTIVO_MIN) return no("Serve un motivo scritto");
  if (m.length > MOTIVO_MAX) return no(`Motivo troppo lungo (massimo ${MOTIVO_MAX} caratteri)`);
  const corrente = dataValida(attuale) ? attuale : scadenzaCasa({ ultimaCandidatura: ultima });
  if (nuova <= corrente) return no(`La nuova data deve essere dopo la scadenza attuale (${dataIt(corrente)})`);
  // R19c: la proroga della casa arriva a 12 mesi dalla candidatura piu vecchia ancora presente; ogni candidato esce comunque ai 12 mesi dalla sua
  const massimo = aggiungiMesi(dataValida(prima) && prima < ultima ? prima : ultima, LIMITI.maxMesiProroga);
  if (nuova > massimo) return no(`La proroga arriva al massimo al ${dataIt(massimo)}, ${LIMITI.maxMesiProroga} mesi dopo la prima candidatura ricevuta.`, { massimo });
  return { ok: true, scadenza: nuova, motivo: m };
}

// R21: case che scadono entro giorniAvviso giorni, in ordine di data.
export function inScadenza(case_, oggi) {
  if (!Array.isArray(case_) || !dataValida(oggi)) return [];
  const voci = [];
  for (const c of case_) {
    try {
      let tipo, scadeIl;
      if (c.sceltoIl) { tipo = "scelto"; scadeIl = scadenzaScelto(c.sceltoIl); } // la proroga non conta
      else { tipo = "casa"; scadeIl = scadenzaCasa(c); }
      if (!scadeIl) continue;
      const giorniRimasti = Math.max(0, giorniTra(oggi, scadeIl)); // in ritardo = 0
      if (giorniRimasti <= LIMITI.giorniAvviso) voci.push({ casaId: c.id, nome: pulisci(c.nome), tipo, scadeIl, giorniRimasti });
    } catch { /* casa illeggibile o data sbagliata: nessuna voce */ }
  }
  return voci.sort((x, y) => (x.scadeIl < y.scadeIl ? -1 : x.scadeIl > y.scadeIl ? 1 : 0));
}

// P: testo del banner (R21).
export function testoAvvisoScadenza(voce) {
  let tipo, n, data, nome;
  try { ({ tipo, giorniRimasti: n, scadeIl: data, nome } = voce); } catch { return ""; }
  if (!Number.isInteger(n) || n < 0 || !dataValida(data) || (tipo !== "casa" && tipo !== "scelto")) return "";
  const chi = tipo === "scelto" ? "dell'inquilino scelto per" : "dei candidati di";
  const casa = `«${pulisci(nome)}»`;
  const resto = `verranno cancellati automaticamente i dati ${chi} ${casa}. Non devi fare nulla, se va bene così.`;
  if (n === 0) return `Oggi ${resto}`;
  return `${n === 1 ? "Domani" : `Tra ${n} giorni`} (il ${dataIt(data)}) ${resto}`;
}
