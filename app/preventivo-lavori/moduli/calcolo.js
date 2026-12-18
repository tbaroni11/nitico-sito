// Calcolo costi (ARCHITETTURA 2.3). Importi in centesimi interi. Funzioni pure.
import { quantita } from './catalogo.js';
import { validaPrezzo } from './prezzi.js';

const COLONNE = ['min', 'med', 'max'];

export function calcolaVoce(lavoro, parametri, casa, prezzo) {
  const l = lavoro && typeof lavoro === 'object' ? lavoro : {};
  const q = quantita(l, parametri, casa);
  const voce = {
    lavoroId: l.id ?? null, nome: l.nome ?? null, unita: l.unita ?? null, quantita: q,
    min: null, med: null, max: null,
    origine: prezzo ? prezzo.origine ?? null : null, fonte: prezzo ? prezzo.fonte ?? null : null, data: prezzo ? prezzo.data ?? null : null,
    stato: 'da_richiedere',
  };
  const prezzoOk = prezzo && prezzo.unita === l.unita && validaPrezzo(prezzo).ok // R17;
  if (q === null || !prezzoOk) return voce;
  // Quantità scalata a millesimi interi: niente errori della virgola mobile (1,005 x 100 = 101).
  const mill = Math.round(q * 1000);
  const costi = COLONNE.map((k) => Math.floor((mill * prezzo[k] + 500) / 1000));
  if (!Number.isSafeInteger(mill) || !Number.isSafeInteger(mill * prezzo.max + 500)) return voce; // numero troppo grande
  COLONNE.forEach((k, i) => { voce[k] = costi[i]; });
  voce.stato = 'ok';
  return voce;
}

// R10: il totale è la somma di ciascuna colonna, solo sulle voci ok.
export function calcolaPreventivo(voci) {
  const lista = Array.isArray(voci) ? voci.filter((v) => v && typeof v === 'object') : [];
  const ok = lista.filter((v) => v.stato === 'ok');
  const somme = ok.length ? Object.fromEntries(COLONNE.map((k) => [k, ok.reduce((s, v) => s + v[k], 0)])) : null;
  const totale = somme && COLONNE.every((k) => Number.isSafeInteger(somme[k])) ? somme : null;
  return { voci: lista, totale, daRichiedere: lista.filter((v) => v.stato !== 'ok').map((v) => v.nome) };
}
