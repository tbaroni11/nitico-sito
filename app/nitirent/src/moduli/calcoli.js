// UNICO posto dei calcoli dei costi (R9-R13). Importi in centesimi interi, percentuali in punti base.
import { IVA_AMMESSE_BP, LIMITI } from "./config.js";

// Mezzo centesimo in su, solo con interi (mai virgola mobile).
const arr = (num, den) => Math.floor((2 * num + den) / (2 * den));

const intero = (n) => Number.isSafeInteger(n);

// Compenso, IVA e compenso con IVA; commissione 0 -> tutto null (la riga sparisce).
function compensoDi(canoneCent, commissioneBp, ivaBp) {
  if (commissioneBp === 0) return { compenso: null, iva: null, compensoConIva: null };
  const compenso = arr(canoneCent * 12 * commissioneBp, 10000);
  const iva = ivaBp === 0 ? 0 : arr(compenso * ivaBp, 10000);
  return { compenso, iva, compensoConIva: compenso + iva };
}

// Lancia errore se l'ingresso non e valido: l'interfaccia in quel caso non mostra il blocco.
export function costiIndicativi(ingresso) {
  let canoneCent, utenzeCent, cauzioneMesi, commissioneBp, ivaBp;
  try {
    ({ canoneCent, utenzeCent, cauzioneMesi, commissioneBp, ivaBp } = ingresso);
  } catch {
    throw new Error("Costi non calcolabili: mancano i dati della casa");
  }
  if (!intero(canoneCent) || canoneCent <= 0) throw new Error("Canone non valido: serve un importo maggiore di zero");
  if (utenzeCent == null) utenzeCent = 0;
  if (!intero(utenzeCent) || utenzeCent < 0) throw new Error("Utenze non valide");
  // R35: solo mensilita intere, tetto di legge in config
  if (typeof cauzioneMesi !== "number" || !intero(cauzioneMesi) || cauzioneMesi < 0 || cauzioneMesi > LIMITI.cauzioneMaxMesi)
    throw new Error("Cauzione non valida: 0, 1, 2 o 3 mensilità intere");
  if (!intero(commissioneBp) || commissioneBp < 0 || commissioneBp > 10000) throw new Error("Commissione non valida");
  if (!IVA_AMMESSE_BP.includes(ivaBp)) throw new Error("IVA non valida: solo 22% oppure 0%"); // R36

  const cauzione = arr(canoneCent * cauzioneMesi * 10, 10);
  const primoMese = canoneCent;
  const utenze = utenzeCent > 0 ? utenzeCent : null; // R13
  const { compenso, iva, compensoConIva } = compensoDi(canoneCent, commissioneBp, ivaBp);
  const totale = cauzione + primoMese + (utenze || 0) + (compensoConIva || 0);
  // Solo al consulente: stessa percentuale dell'inquilino (R6)
  const quotaProprietarioConIva = compensoConIva;
  return { cauzione, primoMese, utenze, compenso, iva, compensoConIva, totale, quotaProprietarioConIva };
}
