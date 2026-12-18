// Tabella prezzi (ARCHITETTURA 2.2). Importi in centesimi interi. Funzioni pure.
import { UNITA, LAVORI } from './catalogo.js';

// Tetto per importo unitario: 1.000.000 euro in centesimi (scelta registrata in DECISIONI.md).
export const MAX_CENTESIMI = 100000000;

export const FONTE_CONSULENTE = 'prezzario consulente';

const intero = (n) => Number.isInteger(n) && n >= 0 && n <= MAX_CENTESIMI;

function dataValida(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s + 'T00:00:00Z');
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

// R17: fonte e data obbligatorie; min <= med <= max, interi >= 0.
export function validaPrezzo(p) {
  const errori = [];
  if (!p || typeof p !== 'object') return { ok: false, errori: ['Prezzo mancante.'] };
  if (!intero(p.min) || !intero(p.med) || !intero(p.max)) {
    errori.push('Scrivi i tre importi in euro, ad esempio 12,50. Non possono superare 1.000.000 euro.');
  } else if (!(p.min <= p.med && p.med <= p.max)) {
    errori.push('Il minimo deve essere più basso o uguale al medio. Il medio deve essere più basso o uguale al massimo.');
  } else if (p.max === 0) {
    errori.push('Il prezzo massimo deve essere più di zero.');
  }
  if (typeof p.fonte !== 'string' || p.fonte.trim() === '') errori.push('Indica la fonte del prezzo.');
  if (!dataValida(p.data)) errori.push('La data di rilevazione deve essere nel formato AAAA-MM-GG.');
  return { ok: errori.length === 0, errori };
}

// Il prezzario del consulente prevale sul base. Unità diversa da quella del lavoro -> null (nessuna conversione).
// unitaLavoro è facoltativa: se manca non si controlla l'unità.
export function risolviPrezzo(lavoroId, prezziConsulente, prezziBase, unitaLavoro) {
  for (const [lista, origine] of [[prezziConsulente, 'consulente'], [prezziBase, 'base']]) {
    if (!Array.isArray(lista)) continue;
    const p = lista.find((x) => x && x.lavoroId === lavoroId && validaPrezzo(x).ok);
    if (!p) continue;
    if (unitaLavoro && p.unita !== unitaLavoro) return null;
    return { min: p.min, med: p.med, max: p.max, unita: p.unita, fonte: p.fonte, data: p.data, origine };
  }
  return null;
}

// Vero se la data del prezzo è più vecchia di `mesi` mesi rispetto a `oggi` (AAAA-MM-GG). Dato illeggibile = vecchio.
export function eFuoriData(prezzo, oggi, mesi = 6) {
  if (!prezzo || !dataValida(prezzo.data) || !dataValida(oggi)) return true;
  let anno = Number(oggi.slice(0, 4));
  let mese = Number(oggi.slice(5, 7)) - 1 - mesi;
  anno += Math.floor(mese / 12);
  mese = ((mese % 12) + 12) % 12;
  const giorni = new Date(Date.UTC(anno, mese + 1, 0)).getUTCDate(); // il giorno non deborda nel mese dopo
  const giorno = Math.min(Number(oggi.slice(8, 10)), giorni);
  const limite = `${String(anno).padStart(4, '0')}-${String(mese + 1).padStart(2, '0')}-${String(giorno).padStart(2, '0')}`;
  return prezzo.data < limite;
}

export const MSG_VIRGOLA = 'Usa la virgola per i decimali, ad esempio 12,50.';
// Numero all'italiana: "1.000" = mille (punto + gruppi di 3 cifre), la virgola e' il decimale. "12.5" non si indovina: null.
export function cifreItaliane(s) {
  const m = /^(?:([1-9]\d{0,2}(?:\.\d{3})+)|(\d+))(?:,(\d+))?$/.exec(typeof s === 'string' ? s : '');
  return m ? { intero: (m[1] ?? m[2]).replace(/\./g, ''), decimali: m[3] ?? '' } : null;
}
// Vero se c'e' un punto tra cifre: per un testo gia' rifiutato vuol dire "12.5", e serve a dare il messaggio giusto.
export const haPuntoDecimale = (s) => typeof s === 'string' && /\d\.\d/.test(s);

// "1.234,50", "12,50 €", "€ 12", "12 euro" -> centesimi interi, senza virgola mobile. Non valido -> null (anche "12.5", "12€€").
export function euroInCentesimi(testo) {
  let t = String(testo).trim();
  const davanti = /^€\s*/.test(t), dietro = /\s*(€|euro|eur)\.?$/i.test(t);
  if (davanti && dietro) return null;
  t = t.replace(/^€\s*/, '').replace(/\s*(€|euro|eur)\.?$/i, '');
  const c = cifreItaliane(t);
  if (!c || c.decimali.length > 2) return null;
  return Number(c.intero) * 100 + Number(c.decimali.padEnd(2, '0') || 0);
}

const norma = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[_\s]+/g, ' ').trim();

// CSV con colonne lavoro;unita;min;med;max;fonte. Importi in EURO. Ogni riga o è valida o è scartata e riportata.
// `oggi` (AAAA-MM-GG) è la data di inserimento; di base è oggi.
export function importaCsv(testo, oggi = new Date().toISOString().slice(0, 10)) {
  const esito = { righe: [], errori: [] };
  if (typeof testo !== 'string') return esito;
  testo.replace(/^﻿/, '').split(/\r?\n/).forEach((linea, i) => {
    if (linea.trim() === '') return;
    const c = linea.split(';').map((x) => x.trim());
    if (i === 0 && c[0].toLowerCase() === 'lavoro') return; // riga di intestazione
    const riga = i + 1;
    const scarta = (motivo) => esito.errori.push({ riga, motivo });
    if (c.length < 5) return scarta('Servono le colonne lavoro;unita;min;med;max;fonte separate da punto e virgola.');
    if (!c[0]) return scarta('Manca il nome del lavoro.');
    if (!UNITA.includes(c[1])) return scarta('Unità non valida: usa ' + UNITA.join(', ') + '.');
    const lavoro = LAVORI.find((x) => norma(x.id) === norma(c[0]) || norma(x.nome) === norma(c[0]));
    if (!lavoro) return scarta('Lavoro non riconosciuto: "' + c[0] + '". Usa il nome di un lavoro del catalogo.');
    if (c[1] !== lavoro.unita) return scarta('Unità sbagliata per "' + lavoro.nome + '": questo lavoro si calcola con "' + lavoro.unita + '", non con "' + c[1] + '".');
    const [min, med, max] = [c[2], c[3], c[4]].map(euroInCentesimi);
    if (min === null || med === null || max === null) return scarta('Importi non validi: scrivi euro con la virgola per i decimali, ad esempio 12,50 (1.000 = mille).');
    const prezzo = { lavoroId: lavoro.id, unita: c[1], min, med, max, fonte: c[5] || FONTE_CONSULENTE, data: oggi, note: '' };
    const v = validaPrezzo(prezzo);
    if (!v.ok) return scarta(v.errori.join(' '));
    esito.righe.push(prezzo);
  });
  return esito;
}
