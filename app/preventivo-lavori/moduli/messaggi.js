// Testi email e WhatsApp per l'impresa (ARCHITETTURA 2.6). Funzioni pure, mai eccezioni.
import { AVVERTENZA_BREVE, NOTA_IVA } from '../testi/avvertenza.js';
import { euroDecine, formattaEuro, classificaVoci } from './modelloPdf.js';

const obj = (v) => (v && typeof v === 'object' ? v : {});
const pieno = (v) => typeof v === 'string' && v.trim() !== '';
const MAX_URL = 1800; // limite pratico dei link
const RIMANDO = '\n[...] Dettagli nel PDF allegato.';

// Numero internazionale con +39 se manca; non valido -> null.
export function normalizzaNumero(n) {
  if (typeof n !== 'string' && typeof n !== 'number') return null;
  let t = String(n).trim();
  if (!/^\+?[\d\s.\-()]+$/.test(t)) return null;
  const cifre = t.replace(/\D/g, '');
  let res;
  if (t.startsWith('+')) res = cifre;
  else if (cifre.startsWith('00')) res = cifre.slice(2);
  else res = '39' + cifre;
  return res.length >= 8 && res.length <= 15 ? '+' + res : null;
}

// Coda sempre conservata nel taglio: avvertenza breve con IVA (R8, docs/legale/AVVERTENZE.md).
export const CODA = AVVERTENZA_BREVE;
const eur = (c) => { const e = euroDecine(c); return e === null ? '' : formattaEuro(e) + ' euro'; };

function righe(a) {
  const { preventivo, consulente, casa } = { preventivo: obj(a.preventivo), consulente: obj(a.consulente), casa: obj(a.casa) };
  // Stesse voci e stesso totale del PDF (classificaVoci).
  const { ok: voci, daRichiedere: rich, totale } = classificaVoci(preventivo.voci);
  const L = [];
  if (pieno(preventivo.numero)) L.push('STIMA N. ' + preventivo.numero.trim(), '');
  if (voci.length) {
    L.push('PREVENTIVO LAVORI (' + NOTA_IVA.replace(/\.$/, '') + ')');
    voci.forEach((v) => L.push(`- ${v.nome}: ${eur(v.min * 100)} / ${eur(v.med * 100)} / ${eur(v.max * 100)} (min / medio / max)`));
    L.push(`TOTALE: ${eur(totale.min * 100)} / ${eur(totale.med * 100)} / ${eur(totale.max * 100)} (min / medio / max)`);
  }
  if (rich.length) L.push('Prezzo da richiedere: ' + rich.join(', '));
  const cc = [['Indirizzo', casa.indirizzo], ['Città', casa.citta], ['Superficie', casa.mq > 0 ? casa.mq + ' mq' : ''], ['Piano', casa.piano],
    ['Bagni', Number.isFinite(casa.bagni) ? casa.bagni : ''], ['Locali', Number.isFinite(casa.locali) ? casa.locali : ''], ['Anno', Number.isFinite(casa.anno) ? casa.anno : '']]
    .filter(([, v]) => v !== '' && v !== null && v !== undefined && String(v).trim() !== '');
  if (cc.length) { L.push('', 'CASA'); cc.forEach(([k, v]) => L.push(`${k}: ${String(v).trim()}`)); }
  const mm = [consulente.nome, consulente.agenzia].filter(pieno).map((s) => s.trim());
  const cont = [consulente.telefono, consulente.email].filter(pieno).map((s) => s.trim());
  if (mm.length || cont.length) { L.push('', 'MITTENTE'); if (mm.length) L.push(mm.join(' - ')); if (cont.length) L.push(cont.join(' - ')); }
  return L;
}

const NOME_MAX = 60; // un nome lunghissimo non deve spingere via numero di stima, totale e avvertenza
const corto = (t) => (t.length > NOME_MAX ? sicuro(t.slice(0, NOME_MAX - 1)).trimEnd() + '…' : t);

// Dati storti (getter che lancia ecc.): esito con errore:true, mai eccezione.
export function componiEmail(dati) {
  try { return componiEmailDentro(dati); } catch { return { oggetto: '', corpo: '', a: null, errore: true }; }
}
function componiEmailDentro(dati) {
  const a = obj(dati);
  const via = obj(a.casa).indirizzo;
  const imp = obj(a.impresa);
  const oggetto = 'Richiesta di preventivo lavori' + (pieno(via) ? ' - ' + via.trim() : '');
  const nome = pieno(imp.nome) ? ` ${corto(imp.nome.trim())}` : '';
  const corpo = `Buongiorno${nome},\nvi giro una richiesta di lavori su un immobile.\n\n` + righe(a).join('\n') + '\n\n' + CODA;
  return { oggetto, corpo, a: pieno(imp.email) ? imp.email.trim() : null };
}

export function componiWhatsApp(dati) {
  try { return componiWhatsAppDentro(dati); } catch { return { numero: null, testo: '', errore: true }; }
}
function componiWhatsAppDentro(dati) {
  const a = obj(dati);
  const imp = obj(a.impresa);
  return { numero: normalizzaNumero(imp.whatsapp ?? imp.telefono), testo: 'Buongiorno, vi giro una richiesta di preventivo lavori.\n\n' + righe(a).join('\n') + '\n\n' + CODA };
}

// Evita di tagliare una coppia surrogata a metà (encodeURIComponent lancerebbe un errore).
const sicuro = (t) => (/[\uD800-\uDBFF]$/.test(t) ? t.slice(0, -1) : t);
const enc = (t) => encodeURIComponent(t).length;

// Taglia il testo perché il link intero resti sotto MAX_URL; la CODA (IVA + avvertenza) resta sempre.
function tagliaPerUrl(testo, prefissoLen) {
  const t = typeof testo === 'string' ? testo : '';
  if (prefissoLen + enc(t) <= MAX_URL) return t;
  const coda = t.endsWith(CODA) ? CODA : '';
  const testa = coda ? t.slice(0, t.length - coda.length).trimEnd() : t;
  const sep = coda ? '\n\n' : '';
  let fine = testa.length;
  const prova = (n) => sicuro(testa.slice(0, n)).trimEnd() + RIMANDO + sep + coda;
  while (fine > 0 && prefissoLen + enc(prova(fine)) > MAX_URL) fine = Math.floor(fine * 0.9);
  return prova(fine);
}

// Oggetto: al massimo 300 caratteri codificati.
function tagliaOggetto(o) {
  let t = typeof o === 'string' ? o : '';
  while (t && enc(t) > 300) t = sicuro(t.slice(0, Math.floor(t.length * 0.9)));
  return t;
}

export function urlMailto(msg) {
  try { return urlMailtoDentro(msg); } catch { return null; }
}
function urlMailtoDentro(msg) {
  const m = obj(msg);
  const pre = `mailto:${m.a ? encodeURIComponent(m.a).replace('%40', '@') : ''}?subject=${encodeURIComponent(tagliaOggetto(m.oggetto))}&body=`;
  return pre + encodeURIComponent(tagliaPerUrl(m.corpo, pre.length));
}

export function urlWhatsApp(msg) {
  try { return urlWhatsAppDentro(msg); } catch { return null; }
}
function urlWhatsAppDentro(msg) {
  const m = obj(msg);
  if (!m.numero) return null; // numero non valido: WhatsApp non disponibile
  const pre = `https://wa.me/${String(m.numero).replace(/\D/g, '')}?text=`;
  return pre + encodeURIComponent(tagliaPerUrl(m.testo, pre.length));
}
