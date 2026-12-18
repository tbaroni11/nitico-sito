// Logica di schermata senza HTML (si prova in node). Nessun calcolo di costi: solo forma dei dati e controlli dei moduli.
import { eEmail, eTelefono } from '../moduli/validazione.js';
import { validaPrezzo, risolviPrezzo, euroInCentesimi, cifreItaliane, haPuntoDecimale, MSG_VIRGOLA, FONTE_CONSULENTE } from '../moduli/prezzi.js';
import { LAVORI, UNITA } from '../moduli/catalogo.js';

// SOGLIE: tutte qui, confermate da Tiziano (R19-R23). Cambiarle qui basta.
export const SOGLIE = {
  tettiQuantita: { mq: 1000, pezzi: 100, punti: 200, ml: 1000, bagni: 20 }, // lavori propri: tetto alla quantità
  lunghezzaTesto: 200, // nomi, agenzia, email, telefoni, fonte
  tettiCasa: { mq: 10000, bagni: 20, locali: 50 },
  lunghezzaNota: 500, // note e zona
};
const pieno = (v) => typeof v === 'string' && v.trim() !== '';
const testo = (v) => (typeof v === 'string' ? v.trim() : '');

export const ETICHETTA_UNITA = {
  mq_casa: 'a mq della casa', mq: 'a mq', pezzo: 'a pezzo', punto: 'a punto', ml: 'a metro lineare', bagno: 'a bagno', a_corpo: 'a corpo',
};

// Ogni errore dice il campo da correggere: { campo, messaggio }.
function lunghi(x, campi, errori) {
  for (const c of campi) if (testo(x[c]).length > SOGLIE.lunghezzaTesto) errori.push({ campo: c, messaggio: `Il testo è troppo lungo: massimo ${SOGLIE.lunghezzaTesto} caratteri.` });
}

export function validaProfilo(p) {
  const x = p && typeof p === 'object' ? p : {};
  const errori = [];
  if (!pieno(x.nome)) errori.push({ campo: 'nome', messaggio: 'Scrivi il tuo nome e cognome.' });
  if (!pieno(x.agenzia)) errori.push({ campo: 'agenzia', messaggio: 'Scrivi il nome della tua agenzia.' });
  if (pieno(x.telefono) && !eTelefono(x.telefono)) errori.push({ campo: 'telefono', messaggio: 'Il telefono non sembra corretto: usa solo numeri, ad esempio 333 1234567.' });
  if (!pieno(x.email)) errori.push({ campo: 'email', messaggio: 'Scrivi la tua email.' });
  else if (!eEmail(x.email)) errori.push({ campo: 'email', messaggio: 'L\'email non sembra corretta: controlla la chiocciola (@) e il punto.' });
  lunghi(x, ['nome', 'agenzia', 'telefono', 'email'], errori);
  return { ok: errori.length === 0, errori };
}

export function validaImpresa(i) {
  const x = i && typeof i === 'object' ? i : {};
  const errori = [];
  if (!pieno(x.nome)) errori.push({ campo: 'nome', messaggio: 'Scrivi il nome dell\'impresa.' });
  if (pieno(x.email) && !eEmail(x.email)) errori.push({ campo: 'email', messaggio: 'L\'email non sembra corretta: controlla la chiocciola e il punto.' });
  if (pieno(x.whatsapp) && !eTelefono(x.whatsapp)) errori.push({ campo: 'whatsapp', messaggio: 'Il numero WhatsApp non sembra corretto: usa solo numeri.' });
  if (pieno(x.telefono) && !eTelefono(x.telefono)) errori.push({ campo: 'telefono', messaggio: 'Il telefono non sembra corretto: usa solo numeri.' });
  if (!pieno(x.email) && !pieno(x.whatsapp) && !pieno(x.telefono)) errori.push({ campo: 'email', messaggio: 'Scrivi almeno un modo per contattarla: email, WhatsApp o telefono.' });
  lunghi(x, ['nome', 'email', 'whatsapp', 'telefono'], errori);
  if (testo(x.note).length > SOGLIE.lunghezzaNota) errori.push({ campo: 'note', messaggio: `Il testo è troppo lungo: massimo ${SOGLIE.lunghezzaNota} caratteri.` });
  return { ok: errori.length === 0, errori };
}

// Impresa già in elenco: stesso nome e almeno un contatto uguale. Restituisce quella trovata o null.
export function impresaDoppia(lista, nuova, idEscluso = null) {
  const n = (v) => testo(v).toLowerCase().replace(/\s+/g, ' ');
  const cifre = (v) => testo(v).replace(/\D/g, '');
  const x = nuova && typeof nuova === 'object' ? nuova : {};
  return (Array.isArray(lista) ? lista : []).find((i) => i && i.id !== idEscluso && n(i.nome) === n(x.nome) && n(x.nome) !== ''
    && ((n(i.email) && n(i.email) === n(x.email)) || (cifre(i.whatsapp) && cifre(i.whatsapp) === cifre(x.whatsapp)) || (cifre(i.telefono) && cifre(i.telefono) === cifre(x.telefono)))) || null;
}

// Riga del database -> forma dei moduli (centesimi, lavoroId).
export const prezzoDaRiga = (r) => (r && typeof r === 'object'
  ? { lavoroId: r.lavoro_id ?? r.lavoroId, unita: r.unita, min: r.min, med: r.med, max: r.max, fonte: r.fonte, data: String(r.data ?? '').slice(0, 10), note: r.note || '', id: r.id }
  : null);

export const rigaDaPrezzo = (p) => ({ lavoro_id: p.lavoroId, unita: p.unita, min: p.min, med: p.med, max: p.max, fonte: p.fonte, data: p.data, note: p.note || '' });

// Lavori da mostrare: catalogo + lavori propri (id con prefisso "mio_"). Un lavoro proprio con id uguale a uno del catalogo non lo sostituisce.
export function elencoLavori(lavoriConsulente) {
  const propri = (Array.isArray(lavoriConsulente) ? lavoriConsulente : [])
    .map((r) => (r && r.lavoro && typeof r.lavoro === 'object' ? { ...r.lavoro, rigaId: r.id, proprio: true } : null))
    .filter((l) => l && pieno(l.id) && pieno(l.nome) && UNITA.includes(l.unita) && !LAVORI.some((b) => b.id === l.id));
  return [...LAVORI.map((l) => ({ ...l, proprio: false })), ...propri];
}

// Parametro che serve a ciascuna unita (stesse chiavi di catalogo.js).
const T = SOGLIE.tettiQuantita;
const PARAMETRO_UNITA = { mq: ['mq', 'Metri quadri', T.mq], pezzo: ['pezzi', 'Numero di pezzi', T.pezzi], punto: ['punti', 'Numero di punti', T.punti], ml: ['ml', 'Metri lineari', T.ml], bagno: ['bagni', 'Numero di bagni', T.bagni] };

export function nuovoLavoroProprio({ nome, unita, gruppo }, adesso = Date.now()) {
  const n = testo(nome);
  if (!n) return { ok: false, errore: { campo: 'nome', messaggio: 'Scrivi il nome del lavoro.' } };
  if (!UNITA.includes(unita)) return { ok: false, errore: { campo: 'unita', messaggio: 'Scegli come si calcola il lavoro.' } };
  const p = PARAMETRO_UNITA[unita];
  const lavoro = { id: 'mio_' + adesso.toString(36), nome: n, unita, gruppo: testo(gruppo) || 'I miei lavori', parametri: p ? [{ chiave: p[0], etichetta: p[1], tipo: 'numero', min: 1, max: p[2] }] : [] };
  return { ok: true, lavoro };
}

// Righe della tabella del prezzario: per ogni lavoro il prezzo che vale (proprio prevale) e se c'e un prezzo proprio da togliere.
export function righePrezzario(lavori, righeProprie, righeBase) {
  const propri = (Array.isArray(righeProprie) ? righeProprie : []).map(prezzoDaRiga).filter(Boolean);
  const base = (Array.isArray(righeBase) ? righeBase : []).map(prezzoDaRiga).filter(Boolean);
  return (Array.isArray(lavori) ? lavori : []).map((lavoro) => {
    const prezzo = risolviPrezzo(lavoro.id, propri, base, lavoro.unita);
    const proprio = propri.find((p) => p.lavoroId === lavoro.id) || null;
    const daBase = base.find((p) => p.lavoroId === lavoro.id) || null;
    // Prezzo presente ma con unita diversa: lo si dice, mai conversioni (ARCH 2.2).
    const unitaDiversa = !prezzo && [proprio, daBase].some((p) => p && p.unita !== lavoro.unita);
    return { lavoro, prezzo, proprio, base: daBase, unitaDiversa };
  });
}

// Modulo prezzo (importi in euro scritti dal consulente) -> prezzo in centesimi, validato dal modulo prezzi.
export function prezzoDaModulo({ lavoro, min, med, max, fonte, note }, oggi) {
  const [a, b, c] = [min, med, max].map((v) => euroInCentesimi(v ?? ''));
  const nomi = ['minimo', 'medio', 'massimo'];
  const storto = [a, b, c].findIndex((v) => v === null);
  if (storto >= 0) return { ok: false, errori: [haPuntoDecimale(String([min, med, max][storto])) ? `Importo ${nomi[storto]}: ${MSG_VIRGOLA}` : `Scrivi l'importo ${nomi[storto]} in euro, ad esempio 12,50.`] };
  const prezzo = { lavoroId: lavoro?.id, unita: lavoro?.unita, min: a, med: b, max: c, fonte: testo(fonte) || FONTE_CONSULENTE, data: oggi, note: testo(note) };
  const v = validaPrezzo(prezzo);
  if (prezzo.fonte.length > SOGLIE.lunghezzaTesto || prezzo.note.length > SOGLIE.lunghezzaNota) return { ok: false, errori: ['La fonte o la nota sono troppo lunghe.'] };
  return v.ok ? { ok: true, prezzo } : { ok: false, errori: v.errori };
}

const euroFmt = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', useGrouping: 'always' });
export const euro = (centesimi) => (Number.isInteger(centesimi) ? euroFmt.format(centesimi / 100) : '');
// Per i campi: centesimi -> "12,50".
export const euroCampo = (centesimi) => (Number.isInteger(centesimi) ? (centesimi / 100).toFixed(2).replace('.', ',') : '');

export const oggiISO = () => new Date().toISOString().slice(0, 10);

// Logo: solo immagini leggere.
export const LOGO_TIPI = ['image/png', 'image/jpeg', 'image/webp'];
export const LOGO_MAX_BYTE = 1024 * 1024;
export function controllaLogo(file) {
  if (!file) return { ok: true };
  if (!LOGO_TIPI.includes(file.type)) return { ok: false, messaggio: 'Il logo deve essere un\'immagine PNG, JPG o WebP.' };
  if (file.size > LOGO_MAX_BYTE) return { ok: false, messaggio: 'Il logo pesa troppo: massimo 1 MB. Riducilo e riprova.' };
  return { ok: true };
}

// Controlla i primi byte: il file deve essere davvero PNG, JPG o WebP (non basta l'estensione). Accetta null/tipo sbagliato.
export function eImmagineVera(byte) {
  const b = byte instanceof Uint8Array ? byte : new Uint8Array(0);
  const inizia = (...v) => v.length <= b.length && v.every((x, i) => b[i] === x);
  return inizia(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a) || inizia(0xff, 0xd8, 0xff) || (inizia(0x52, 0x49, 0x46, 0x46) && b.length >= 12 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50);
}

// Su localhost il service worker resta spento (si accende con ?sw), per non falsare le prove.
export const eLocale = (hostname) => ['localhost', '127.0.0.1'].includes(hostname);

// ---- Preventivi (gruppo 6): solo forma dei dati, i costi li calcolano i moduli.
import { validaCasa } from '../moduli/validazione.js';
import { classificaVoci, euroDecine, formattaEuro, formattaData } from '../moduli/modelloPdf.js';

// "92", "12,5", " 80 ", "80 mq", "circa 80" -> numero (testo attorno ammesso, una sola cifra); altro -> null.
export function leggiNumero(t) {
  if (typeof t === 'number') return Number.isFinite(t) && t >= 0 ? t : null;
  const m = /^(?:[a-zA-Zàèéìòù]+\s*)?([\d.,]+)(?:\s*[a-zA-Zàèéìòù²³]+\.?)*(?:\s*€)?$/.exec(testo(t));
  const c = m ? cifreItaliane(m[1]) : null; // "1.000" = mille, "12,5" = 12,5, "12.5" = rifiutato
  const n = c ? Number(c.intero + (c.decimali ? '.' + c.decimali : '')) : NaN;
  return Number.isFinite(n) ? n : null;
}

export const CAMPI_CASA = ['indirizzo', 'mq', 'piano', 'bagni', 'locali', 'anno'];
// Testi del modulo -> casa (numeri veri). Una foto gia' presente resta com'e' (il caricamento e' nel gruppo 9).
export function casaDaModulo(v, vecchia) {
  const x = v && typeof v === 'object' ? v : {};
  const intero = (t) => { const n = leggiNumero(t); return n !== null && Number.isInteger(n) ? n : null; };
  const casa = { indirizzo: testo(x.indirizzo), mq: leggiNumero(x.mq), piano: testo(x.piano), bagni: intero(x.bagni), locali: testo(x.locali) && intero(x.locali) === null ? NaN : intero(x.locali), anno: intero(x.anno) };
  if (vecchia && Array.isArray(vecchia.foto) && vecchia.foto.length) casa.foto = vecchia.foto;
  return casa;
}

const MSG_CASA = { mq: 'Scrivi i metri quadri: un numero maggiore di zero, con la virgola per i decimali (ad esempio 85,5).', piano: 'Scrivi il piano, ad esempio 3 oppure terra.',
  bagni: 'Scrivi il numero di bagni (anche 0).', locali: 'Scrivi un numero intero da 1 a 50, oppure lascia vuoto.', anno: 'Scrivi l\'anno di costruzione (da 1800 a oggi).' };

// Errori per campo: [{campo, messaggio}].
export function controllaPasso1(casa) {
  const errori = [];
  for (const c of validaCasa(casa).mancanti) errori.push({ campo: c, messaggio: MSG_CASA[c] });
  for (const k of ['mq', 'bagni', 'locali']) if (casa && casa[k] > SOGLIE.tettiCasa[k] && !errori.some((e) => e.campo === k)) errori.push({ campo: k, messaggio: `Il massimo è ${SOGLIE.tettiCasa[k]}: controlla di non aver scritto uno zero in più.` });
  if (testo(casa?.indirizzo).length > SOGLIE.lunghezzaTesto) errori.push({ campo: 'indirizzo', messaggio: `Il testo è troppo lungo: massimo ${SOGLIE.lunghezzaTesto} caratteri.` });
  return { ok: errori.length === 0, errori };
}

// Un parametro di lavoro scritto a mano: dentro i limiti del lavoro o messaggio. Vuoto = nessun valore (si usa quello della casa, se c'e').
export function controllaParametro(par, scritto) {
  if (testo(scritto) === '') return { ok: true, valore: undefined };
  const n = leggiNumero(scritto);
  const p = par && typeof par === 'object' ? par : {};
  if (n === null && haPuntoDecimale(testo(scritto))) return { ok: false, messaggio: MSG_VIRGOLA };
  if (n === null || n <= 0) return { ok: false, messaggio: 'Scrivi un numero maggiore di zero.' };
  if (p.min !== undefined && n < p.min) return { ok: false, messaggio: `Il minimo è ${p.min}.` };
  if (p.max !== undefined && n > p.max) return { ok: false, messaggio: `Il massimo è ${p.max}: controlla di non aver scritto uno zero in più.` };
  return { ok: true, valore: n };
}

// Valore mostrato in un parametro: quello scritto, altrimenti il dato della casa (mq -> mq, bagni -> bagni).
export function valorePredefinito(par, casa) {
  const c = casa && typeof casa === 'object' ? casa : {};
  const v = { mq: c.mq, bagni: c.bagni }[par?.chiave];
  return typeof v === 'number' && v > 0 ? v : undefined;
}

const unitaVoce = { mq_casa: 'mq', mq: 'mq', pezzo: 'pezzi', punto: 'punti', ml: 'ml', bagno: 'bagni', a_corpo: 'a corpo' };
const SCRITTA = (e) => formattaEuro(e) + ' €';
// Righe del riepilogo (importi alle decine di euro) e totale = somma delle cifre arrotondate.
export function righeRiepilogo(voci) {
  const lista = (Array.isArray(voci) ? voci : []).filter((v) => v && typeof v === 'object');
  const { totale } = classificaVoci(lista);
  const righe = lista.map((v) => {
    const ok = v.stato === 'ok' && [v.min, v.med, v.max].every((x) => euroDecine(x) !== null);
    const q = v.unita === 'a_corpo' || !Number.isFinite(v.quantita) ? '' : `${String(v.quantita).replace('.', ',')} ${unitaVoce[v.unita] || ''}`.trim();
    return { nome: v.nome || 'Lavoro senza nome', misura: v.unita === 'a_corpo' ? 'a corpo' : q, ok, min: ok ? SCRITTA(euroDecine(v.min)) : '', med: ok ? SCRITTA(euroDecine(v.med)) : '', max: ok ? SCRITTA(euroDecine(v.max)) : '' };
  });
  return { righe, totale: totale ? { min: SCRITTA(totale.min), med: SCRITTA(totale.med), max: SCRITTA(totale.max) } : null, daRichiedere: righe.filter((r) => !r.ok).map((r) => r.nome) };
}

// Contatori dell'elenco (R6): un preventivo con stato sconosciuto conta come Bozza.
export function contaStati(preventivi) {
  const c = { 'Bozza': 0, 'Inviato': 0, 'Preso in carico': 0 };
  for (const p of Array.isArray(preventivi) ? preventivi : []) if (p && typeof p === 'object') c[Object.hasOwn(c, p.stato) ? p.stato : 'Bozza']++;
  return c;
}

// Testi di una riga dell'elenco. Dato mancante = pezzo assente.
export function testiRiga(p) {
  const x = p && typeof p === 'object' ? p : {};
  const t = classificaVoci(x.voci).totale;
  const data = formattaData(typeof x.creato_il === 'string' ? x.creato_il.slice(0, 10) : '');
  return {
    titolo: testo(x.casa?.indirizzo) || 'Casa senza indirizzo',
    dettaglio: data,
    totale: t ? SCRITTA(t.med) : 'da richiedere', // R10: il totale medio; senza voci calcolate non si inventa
    stato: Object.hasOwn({ 'Bozza': 1, 'Inviato': 1, 'Preso in carico': 1 }, x.stato) ? x.stato : 'Bozza',
  };
}

// Riga da salvare. Chi modifica un preventivo gia' salvato passa la riga vecchia: si tiene tutto il resto (stato, impresa).
export function rigaPreventivo({ casa, calcolo, vecchia }) {
  return { ...(vecchia && typeof vecchia === 'object' ? vecchia : { stato: 'Bozza' }), casa, voci: calcolo.voci, totale: calcolo.totale };
}
