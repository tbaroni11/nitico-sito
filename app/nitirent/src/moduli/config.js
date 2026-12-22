// UNICO posto dei numeri. Importi in centesimi, percentuali in punti base (10% = 1000).
export const LIMITI = Object.freeze({
  cauzioneMaxMesi: 3,        // R35
  cauzionePredefMesi: 2,     // R5
  commissionePredefBp: 1000, // R6: 10% del canone annuo
  redditoMultiploPredef: 3,  // R1
  maxPersoneRedditoPredef: 2, // R3
  ivaPredefBp: 2200,         // R36: 22% (l'altra scelta e 0)
  giorniScelto: 90,          // R19
  giorniCasa: 90,            // R19c
  giorniAvviso: 7,           // R21
  maxMesiProroga: 12,        // R19c
  maxFoto: 4,                // ARCHITETTURA (scheda casa)
});

export const IVA_AMMESSE_BP = Object.freeze([2200, 0]); // R36

export const PAGAMENTI_ATTIVI = false; // R33: nessun pagamento senza il si di Tiziano

export const INFORMATIVA_BOZZA = true; // R31: resta true finche un professionista non rivede il testo (punto fermo 3)

// Servizio di anteprima (foto e prezzo) per i link condivisi. Vuoto = si condivide il link diretto.
export const ANTEPRIMA_BASE = "https://nitirent-nitico.netlify.app";
