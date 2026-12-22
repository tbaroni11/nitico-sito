// Regole della casa (R1-R8, R35-R37). Mai eccezioni: ingressi sbagliati danno {ok:false}.
import { IVA_AMMESSE_BP, LIMITI } from "./config.js";
import { pulisci } from "./testo.js";
import { importoInCent } from "./validazione.js";
import { costiIndicativi } from "./calcoli.js";

export const CLASSI_ENERGETICHE = ["A4", "A3", "A2", "A1", "B", "C", "D", "E", "F", "G"]; // APE; stesso elenco di 006_ape.sql
const vuoto = (v) => v == null || (typeof v !== "number" && pulisci(v) === ""); // un numero (anche NaN, Infinity) non e mai vuoto: lo giudica la regola

// Numero da numero o testo ("2,5"); NaN se non e un numero.
function numero(v) {
  if (typeof v === "number") return v;
  const t = pulisci(v).replace(",", ".");
  return /^-?\d+(\.\d+)?$/.test(t) ? Number(t) : NaN;
}

// R1, R3, R5, R6; l'IVA viene dalle impostazioni del consulente se ammessa (R36).
export function casaPredefinita(impostazioniConsulente) {
  let iva;
  try { iva = numero(impostazioniConsulente.ivaBp); } catch { iva = NaN; }
  return {
    redditoMultiplo: LIMITI.redditoMultiploPredef,
    maxPersoneReddito: LIMITI.maxPersoneRedditoPredef,
    cauzioneMesi: LIMITI.cauzionePredefMesi,
    commissioneBp: LIMITI.commissionePredefBp,
    ivaBp: IVA_AMMESSE_BP.includes(iva) ? iva : LIMITI.ivaPredefBp,
    animaliAttenzione: true, // modulo 3: valori prudenti
    fumoAttenzione: true,
    avvisoRacconto: true,
  };
}

// Ingresso: nome, canone e utenze in euro (testo o numero), cauzioneMesi, commissioneBp, ivaBp, contratto, foto[].
// Uscita: dati puliti con canoneCent e utenzeCent.
export function validaCasa(dati) {
  const errori = {};
  const d = {};
  const leggi = (k) => { try { return dati[k]; } catch { return undefined; } };
  const predef = casaPredefinita({});

  d.nome = pulisci(leggi("nome"));
  if (!d.nome) errori.nome = "Scrivi il nome della casa";

  const canone = importoInCent(leggi("canone"));
  if (canone.ok) d.canoneCent = canone.valore;
  else errori.canone = "Scrivi il canone mensile, maggiore di zero";

  const ut = leggi("utenze");
  if (vuoto(ut)) d.utenzeCent = 0;
  else {
    const u = importoInCent(ut, true); // zero ammesso: utenze nascoste
    if (u.ok) d.utenzeCent = u.valore;
    else errori.utenze = "Le utenze devono essere un importo, oppure lascia vuoto";
  }

  const cm = leggi("cauzioneMesi");
  const mesi = cm == null || (typeof cm === "string" && pulisci(cm) === "") ? predef.cauzioneMesi : typeof cm === "number" || typeof cm === "string" ? numero(cm) : NaN; // tipo sbagliato (true, {}, [2,3]) = errore, non il predefinito
  if (mesi > LIMITI.cauzioneMaxMesi) errori.cauzioneMesi = "Massimo 3 mensilità (legge)"; // R35
  else if (!(mesi >= 0) || !Number.isInteger(mesi)) errori.cauzioneMesi = "La cauzione si scrive in mensilità intere: 0, 1, 2 o 3."; // R35: niente mezze
  else d.cauzioneMesi = mesi;

  const iv = leggi("ivaBp");
  const iva = vuoto(iv) ? predef.ivaBp : numero(iv);
  if (IVA_AMMESSE_BP.includes(iva)) d.ivaBp = iva; // R36
  else errori.ivaBp = "IVA non valida: scegli 22% oppure 0%";

  const cb = leggi("commissioneBp");
  const comm = vuoto(cb) ? predef.commissioneBp : numero(cb);
  if (Number.isInteger(comm) && comm >= 0 && comm <= 10000) d.commissioneBp = comm;
  else errori.commissioneBp = "Commissione non valida: da 0% a 100%";

  // Veri booleani: vuoto = predefinito (true); "false" o altro tipo = errore
  for (const k of ["animaliAttenzione", "fumoAttenzione", "avvisoRacconto"]) {
    const b = leggi(k);
    if (b == null) d[k] = predef[k];
    else if (typeof b === "boolean") d[k] = b;
    else errori[k] = "Scegli sì o no";
  }

  const c = leggi("contratto");
  if (c == null || c === "") d.contratto = null;
  else if (typeof c === "string" && pulisci(c) === "") d.contratto = null;
  else if (typeof c === "string" && (pulisci(c) === "3+2" || pulisci(c) === "4+4")) d.contratto = pulisci(c);
  else errori.contratto = "Scegli il tipo di contratto: 3+2 oppure 4+4";

  const ce = pulisci(leggi("classeEnergetica")); // facoltativa: vuoto = non indicata
  if (CLASSI_ENERGETICHE.includes(ce)) d.classeEnergetica = ce;
  else if (ce) errori.classeEnergetica = "Scegli la classe energetica dall'elenco, oppure lasciala non indicata";

  const foto = leggi("foto");
  if (foto == null) d.foto = [];
  else if (!Array.isArray(foto)) errori.foto = "Foto non valide";
  else if (foto.length > LIMITI.maxFoto) errori.foto = `Massimo ${LIMITI.maxFoto} foto`;
  else d.foto = [...foto];

  return Object.keys(errori).length ? { ok: false, errori } : { ok: true, dati: d };
}

// R37: solo un avviso, mai un canone suggerito.
export function avvisoContratto(tipo) {
  const t = pulisci(tipo);
  if (t === "3+2") return "Contratto concordato: il canone deve rispettare gli accordi territoriali";
  if (t === "4+4") return "Contratto libero";
  return "";
}

// Solo al consulente. Casa non valida -> null.
export function quotaProprietario(casa) {
  try {
    return costiIndicativi(casa).quotaProprietarioConIva;
  } catch {
    return null;
  }
}
