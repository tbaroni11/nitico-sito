// Regole sui dati: casa (R13), invio. Funzioni pure, mai eccezioni.
const eNumero = (v) => typeof v === 'number' && Number.isFinite(v);
const pieno = (v) => typeof v === 'string' && v.trim() !== '';
const obj = (v) => (v && typeof v === 'object' ? v : {});

export const eEmail = (v) => pieno(v) && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
// Telefono: + iniziale facoltativo, spazi/trattini/punti ammessi, 6-15 cifre.
export const eTelefono = (v) => {
  if (!pieno(v)) return false;
  const t = v.trim();
  return /^\+?[\d\s.\-()]+$/.test(t) && t.replace(/\D/g, '').length >= 6 && t.replace(/\D/g, '').length <= 15;
};

// R13: obbligatori mq, piano, bagni, anno; indirizzo, locali e foto facoltativi (se presenti, i locali devono essere validi).
export function validaCasa(casa, oggi = new Date()) {
  const c = obj(casa);
  const annoMax = oggi instanceof Date ? oggi.getFullYear() : new Date().getFullYear();
  const mancanti = [];
  if (!(eNumero(c.mq) && c.mq > 0)) mancanti.push('mq');
  if (!(pieno(c.piano) || eNumero(c.piano))) mancanti.push('piano');
  if (!(Number.isInteger(c.bagni) && c.bagni >= 0)) mancanti.push('bagni');
  if (c.locali !== undefined && c.locali !== null && c.locali !== '' && !(Number.isInteger(c.locali) && c.locali >= 1)) mancanti.push('locali');
  if (!(Number.isInteger(c.anno) && c.anno >= 1800 && c.anno <= annoMax)) mancanti.push('anno');
  return { ok: mancanti.length === 0, mancanti };
}

// Si può inviare con un'impresa raggiungibile e almeno una voce calcolata (nessun consenso: R1 abrogata).
export function puoInviare(dati) {
  const { preventivo, impresa } = obj(dati);
  const motivi = [];
  const imp = obj(impresa);
  if (!(eEmail(imp.email) || eTelefono(imp.whatsapp) || eTelefono(imp.telefono))) motivi.push('Scegli un\'impresa con almeno un\'email, un numero WhatsApp o un telefono.');
  const voci = Array.isArray(obj(preventivo).voci) ? preventivo.voci : [];
  if (!voci.some((v) => v && v.stato === 'ok')) motivi.push('Il preventivo non ha nessuna voce calcolata: aggiungi almeno un lavoro con prezzo.');
  return { ok: motivi.length === 0, motivi };
}
