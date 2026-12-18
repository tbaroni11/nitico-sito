// Catalogo lavori e calcolo della quantità (ARCHITETTURA 2.1). Funzioni pure.

export const UNITA = ['mq_casa', 'mq', 'pezzo', 'punto', 'ml', 'bagno', 'a_corpo'];

// Per ogni unità: quale parametro inserito dal consulente dà la quantità,
// e (se c'è) quale dato della casa fa da valore di partenza.
const REGOLA_UNITA = {
  mq_casa: { parametro: null, casa: 'mq' },
  mq: { parametro: 'mq', casa: 'mq' },
  pezzo: { parametro: 'pezzi', casa: null },
  punto: { parametro: 'punti', casa: null },
  ml: { parametro: 'ml', casa: null },
  bagno: { parametro: 'bagni', casa: 'bagni' },
  a_corpo: { parametro: null, casa: null },
};

const par = (chiave, etichetta, min, max) => ({ chiave, etichetta, tipo: 'numero', min, max });

// Parametri iniziali proposti, da rivedere da Tiziano.
// Scelta: impianto elettrico = mq_casa, impianto idraulico = a_corpo (l'architettura dice "o").
export const LAVORI = [
  { id: 'tinteggiatura', nome: 'Tinteggiatura', unita: 'mq_casa', parametri: [], gruppo: 'Finiture' },
  { id: 'pavimenti', nome: 'Pavimenti', unita: 'mq', parametri: [par('mq', 'Metri quadri', 1, 1000)], gruppo: 'Finiture' },
  { id: 'infissi', nome: 'Infissi', unita: 'pezzo', parametri: [par('pezzi', 'Numero di infissi', 1, 100)], gruppo: 'Serramenti' },
  { id: 'caldaia', nome: 'Caldaia', unita: 'a_corpo', parametri: [], gruppo: 'Impianti' },
  { id: 'impianto_elettrico', nome: 'Impianto elettrico', unita: 'mq_casa', parametri: [], gruppo: 'Impianti' },
  { id: 'impianto_idraulico', nome: 'Impianto idraulico', unita: 'a_corpo', parametri: [], gruppo: 'Impianti' },
  { id: 'ristrutturazione_bagno', nome: 'Ristrutturazione bagno', unita: 'bagno', parametri: [par('bagni', 'Numero di bagni', 1, 20)], gruppo: 'Bagno' },
  { id: 'rimozione_pavimenti', nome: 'Rimozione vecchi pavimenti', unita: 'mq', parametri: [par('mq', 'Metri quadri', 1, 1000)], gruppo: 'Demolizioni' },
  { id: 'porte_interne', nome: 'Porte interne', unita: 'pezzo', parametri: [par('pezzi', 'Numero di porte', 1, 100)], gruppo: 'Serramenti' },
  { id: 'cucina_opere', nome: 'Cucina: opere murarie e impianti (senza mobili)', unita: 'a_corpo', parametri: [], gruppo: 'Impianti' },
  { id: 'climatizzazione', nome: 'Climatizzazione', unita: 'pezzo', parametri: [par('pezzi', 'Numero di split (stanze)', 1, 50)], gruppo: 'Impianti' },
  { id: 'demolizione_tramezzi', nome: 'Demolizione tramezzi', unita: 'mq', parametri: [par('mq', 'Metri quadri di parete', 1, 1000)], gruppo: 'Demolizioni' },
  { id: 'cartongesso', nome: 'Pareti / controsoffitti in cartongesso', unita: 'mq', parametri: [par('mq', 'Metri quadri', 1, 1000)], gruppo: 'Finiture' },
  { id: 'intonaci', nome: 'Rifacimento intonaci interni', unita: 'mq', parametri: [par('mq', 'Metri quadri di parete', 1, 1000)], gruppo: 'Finiture' },
  { id: 'cappotto', nome: 'Cappotto / isolamento esterno', unita: 'mq', parametri: [par('mq', 'Metri quadri di facciata', 1, 2000)], gruppo: 'Esterni' },
  { id: 'massetto', nome: 'Massetto', unita: 'mq', parametri: [par('mq', 'Metri quadri', 1, 1000)], gruppo: 'Finiture' },
  { id: 'smaltimento_macerie', nome: 'Smaltimento macerie', unita: 'a_corpo', parametri: [], gruppo: 'Demolizioni' },
  { id: 'pratica_cila', nome: 'Pratica CILA (tecnico)', unita: 'a_corpo', parametri: [], gruppo: 'Pratiche e tecnici' },
  { id: 'direzione_lavori', nome: 'Direzione lavori', unita: 'a_corpo', parametri: [], gruppo: 'Pratiche e tecnici' },
  { id: 'altri', nome: 'Altri lavori (voce libera)', unita: 'a_corpo', parametri: [], gruppo: 'Altro' },
];

export function trovaLavoro(id, lavori = LAVORI) {
  return Array.isArray(lavori) ? lavori.find((l) => l && l.id === id) || null : null;
}

const numeroValido = (n) => typeof n === 'number' && Number.isFinite(n) && n > 0;

// Quantità del lavoro, oppure null se non calcolabile (mai un errore).
export function quantita(lavoro, parametri, casa) {
  const regola = REGOLA_UNITA[lavoro && lavoro.unita];
  if (!regola) return null;
  if (lavoro.unita === 'a_corpo') return 1;
  const p = parametri && typeof parametri === 'object' ? parametri : {};
  const c = casa && typeof casa === 'object' ? casa : {};
  // Il parametro inserito vince; se manca si usa il dato della casa.
  let q = regola.parametro ? p[regola.parametro] : undefined;
  if (q === undefined || q === null) q = regola.casa ? c[regola.casa] : undefined;
  return numeroValido(q) ? q : null;
}
