// Stati del preventivo (R6) e passaggi consentiti. Funzioni pure.
export const STATI = ['Bozza', 'Inviato', 'Preso in carico'];

const PASSAGGI = {
  'Bozza': ['Inviato'],
  'Inviato': ['Preso in carico', 'Bozza'],
  'Preso in carico': ['Inviato'],
};

// Stato sconosciuto -> [] (nessun passaggio), mai eccezione.
export function prossimiStati(stato) {
  return typeof stato === 'string' && Object.hasOwn(PASSAGGI, stato) ? [...PASSAGGI[stato]] : [];
}

export const eStatoValido = (stato) => STATI.includes(stato);

// R12: modificare ed eliminare sempre consentiti, in qualunque stato.
export const puoModificare = () => true;
export const puoEliminare = () => true;

// Eliminare un preventivo gia inviato o preso in carico chiede conferma.
export const eliminazioneConAvviso = (stato) => stato === 'Inviato' || stato === 'Preso in carico';
