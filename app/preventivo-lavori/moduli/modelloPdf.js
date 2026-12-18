// Modello del PDF (ARCHITETTURA 2.7, TEMPLATE.md). Funzione pura: R8 avvertenza sempre, R9 niente NiTico, R15 sezione senza dati = non inclusa, R4 solo data di creazione.
import { AVVERTENZA_TITOLO, AVVERTENZA_TESTO, NOTA_IVA } from '../testi/avvertenza.js';

const obj = (v) => (v && typeof v === 'object' ? v : {});
const pieno = (v) => typeof v === 'string' && v.trim() !== '';
const num = (v) => typeof v === 'number' && Number.isFinite(v);
const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];

// Centesimi -> euro arrotondati alle decine (TEMPLATE "Importi").
export const euroDecine = (cent) => (num(cent) ? Math.round(cent / 1000) * 10 || 0 : null); // || 0: mai -0
export const formattaEuro = (e) => (num(e) ? String(Math.round(e)).replace(/\B(?=(\d{3})+(?!\d))/g, '.') : '');

// Accetta 'AAAA-MM-GG' o Date; altro -> null (sezione data non inclusa).
export function formattaData(d) {
  const x = d instanceof Date ? d : typeof d === 'string' && /^\d{4}-\d{2}-\d{2}/.test(d) ? new Date(d.slice(0, 10) + 'T12:00:00') : null;
  if (!x || Number.isNaN(x.getTime())) return null;
  return `${x.getDate()} ${MESI[x.getMonth()]} ${x.getFullYear()}`;
}

// Unica fonte per PDF e messaggi: voci con tutti e 3 gli importi = ok; le altre (anche con un solo importo mancante) = da richiedere.
// Totale = somma dei valori già arrotondati alle decine (decisione di Tiziano).
export function classificaVoci(voci) {
  const lista = (Array.isArray(voci) ? voci : []).filter((v) => v && typeof v === 'object');
  const ok = [], daRichiedere = [], dettaglio = [];
  for (const v of lista) {
    const nome = pieno(v.nome) ? v.nome.trim() : 'Lavoro senza nome';
    const r = { nome, quantita: v.quantita, unita: v.unita, min: euroDecine(v.min), med: euroDecine(v.med), max: euroDecine(v.max) };
    if (v.stato === 'ok' && r.min !== null && r.med !== null && r.max !== null) ok.push(r);
    else { daRichiedere.push(nome); dettaglio.push({ nome, quantita: v.quantita, unita: v.unita }); }
  }
  const somma = (k) => ok.reduce((s, v) => s + v[k], 0);
  return { ok, daRichiedere, dettaglio, totale: ok.length ? { min: somma('min'), med: somma('med'), max: somma('max') } : null };
}

// gg.mm.aaaa per il piede del PDF (data gia' validata da formattaData).
const dataBreve = (d) => { const x = d instanceof Date ? d : new Date(String(d).slice(0, 10) + 'T12:00:00'); const z = (n) => String(n).padStart(2, '0'); return `${z(x.getDate())}.${z(x.getMonth() + 1)}.${x.getFullYear()}`; };

export function costruisciModelloPdf(dati) {
  const d = obj(dati);
  const p = obj(d.preventivo), cons = obj(d.consulente), casa = obj(d.casa);
  const lista = (Array.isArray(d.voci) ? d.voci : Array.isArray(p.voci) ? p.voci : []).filter((v) => v && typeof v === 'object');
  const sezioni = [];

  // Intestazione: consulente + agenzia, logo se c'è (R9: solo dati del consulente).
  const intest = { tipo: 'intestazione' };
  if (pieno(cons.nome)) intest.consulente = cons.nome.trim();
  if (pieno(cons.agenzia)) intest.agenzia = cons.agenzia.trim();
  if (pieno(cons.indirizzo)) intest.indirizzoAgenzia = cons.indirizzo.trim();
  if (pieno(cons.telefono)) intest.telefono = cons.telefono.trim(); // per il piede del PDF
  if (pieno(cons.email)) intest.email = cons.email.trim();
  const numero = pieno(d.numero) ? d.numero : pieno(p.numero) ? p.numero : null; // PL-AAAA-NNNN, assegnato al primo salvataggio
  if (numero) intest.numero = numero.trim();
  if (cons.logo) intest.logo = cons.logo;
  if (intest.consulente || intest.agenzia) sezioni.push(intest);

  const { ok, daRichiedere, dettaglio, totale } = classificaVoci(lista);

  // Ordine come TEMPLATE.md (pagina 1: cifra e avvertenza in alto); la data resta ultima.
  if (totale) sezioni.push({ tipo: 'totali', ...totale, nVoci: ok.length, iva: NOTA_IVA }); // R10, IVA esclusa
  // R8: sempre presente, anche senza altri dati.
  sezioni.push({ tipo: 'avvertenza', titolo: AVVERTENZA_TITOLO, testo: AVVERTENZA_TESTO });
  if (ok.length) sezioni.push({ tipo: 'tabellaVoci', voci: ok, totale, iva: NOTA_IVA });
  if (daRichiedere.length) sezioni.push({ tipo: 'daRichiedere', voci: daRichiedere, dettaglio });

  // Scheda casa (R18: nessun dato del cliente).
  const campi = [
    ['Indirizzo', casa.indirizzo], ['Città', casa.citta],
    ['Superficie', num(casa.mq) && casa.mq > 0 ? `${casa.mq} mq` : null],
    ['Piano', casa.piano], ['Locali', num(casa.locali) ? casa.locali : null], ['Bagni', num(casa.bagni) ? casa.bagni : null],
    ['Anno', num(casa.anno) ? casa.anno : null],
  ].filter(([, v]) => (typeof v === 'string' ? v.trim() !== '' : v !== null && v !== undefined && v !== ''))
    .map(([etichetta, v]) => ({ etichetta, valore: String(v).trim() }));
  if (campi.length) sezioni.push({ tipo: 'casa', campi });

  const foto = Array.isArray(casa.foto) ? casa.foto.filter(Boolean) : [];
  if (foto.length) sezioni.push({ tipo: 'foto', foto });

  // R4: solo la data di creazione, mai scadenza.
  const data = formattaData(d.creatoIl);
  if (data) sezioni.push({ tipo: 'dataCreazione', testo: `Creata il ${data}`, breve: dataBreve(d.creatoIl) });

  return { sezioni };
}
