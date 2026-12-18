// Preventivo salvato e ricalcolo (ARCHITETTURA 2.8). Funzioni pure, mai eccezioni.
// I prezzi restano congelati dentro le voci salvate: si ricalcola SOLO su richiesta (ricalcolaDaBozza).
import { LAVORI, trovaLavoro } from './catalogo.js';
import { calcolaVoce, calcolaPreventivo } from './calcolo.js';
import { risolviPrezzo } from './prezzi.js';

const obj = (v) => (v && typeof v === 'object' ? v : {});
const lista = (v) => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object') : []);

// prezzi = { lavori, consulente, base } (prezzi in forma dei moduli: centesimi, lavoroId).
function voceDa(scelta, casa, prezzi) {
  const lavoro = trovaLavoro(scelta.lavoroId, Array.isArray(prezzi.lavori) ? prezzi.lavori : LAVORI);
  if (!lavoro) return null;
  const parametri = obj(scelta.parametri);
  const prezzo = risolviPrezzo(lavoro.id, prezzi.consulente, prezzi.base, lavoro.unita);
  return { ...calcolaVoce(lavoro, parametri, casa, prezzo), parametri };
}

// scelte: [{lavoroId, parametri}]. Lavoro sconosciuto = saltato.
export function calcolaDaScelte(scelte, casa, prezzi) {
  const p = obj(prezzi);
  const voci = lista(scelte).map((s) => voceDa(s, obj(casa), p)).filter(Boolean);
  const { totale, daRichiedere } = calcolaPreventivo(voci);
  return { voci, totale, daRichiedere };
}

// Le scelte (lavoro + parametri) che stanno dentro le voci salvate.
export const scelteDaVoci = (voci) => lista(voci).map((v) => ({ lavoroId: v.lavoroId, parametri: obj(v.parametri) }));

// Ricalcola con i prezzi attuali. Un lavoro che non esiste più resta com'era (voce congelata).
export function ricalcolaDaBozza(preventivoSalvato, prezzi) {
  const salvato = obj(preventivoSalvato);
  const p = obj(prezzi);
  const voci = lista(salvato.voci).map((v) => voceDa({ lavoroId: v.lavoroId, parametri: v.parametri }, obj(salvato.casa), p) || v);
  const { totale } = calcolaPreventivo(voci);
  return { ...salvato, voci, totale };
}
