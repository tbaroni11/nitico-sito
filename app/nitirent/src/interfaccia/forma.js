// Cambia solo la FORMA dei dati: righe del database (snake_case, timestamp) -> oggetti dei moduli (camelCase, date AAAA-MM-GG).
// Nessuna regola qui (le regole stanno in src/moduli).
import { pulisci } from "../moduli/testo.js";

// Giorno di calendario italiano di un timestamp: "AAAA-MM-GG" (o null).
export function giorno(iso) {
  try {
    const d = new Date(iso);
    if (!iso || Number.isNaN(d.getTime())) return null;
    const t = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Rome", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
    return /^\d{4}-\d{2}-\d{2}$/.test(t) ? t : null;
  } catch { return null; }
}
export const oggi = () => giorno(new Date().toISOString());

// righe candidati -> candidati dei moduli. casaId serve a costruisciFascicolo (R26).
export function candidatoPerModuli(r) {
  const x = r && typeof r === "object" ? r : {};
  return {
    id: x.id, casaId: x.casa_id, nome: pulisci(x.nome), telefono: pulisci(x.telefono),
    persone: x.persone, personeReddito: x.persone_reddito, daQuando: pulisci(x.da_quando), lavoro: pulisci(x.lavoro), racconto: pulisci(x.racconto),
    risposte: x.risposte && typeof x.risposte === "object" ? x.risposte : {}, redditoSogliaCent: x.reddito_soglia_cent,
    stato: x.stato, creato: x.creato,
  };
}

// riga casa (+ sue righe candidati) -> casa dei moduli. ultimaCandidatura = giorno dell'ultimo candidato (serve alla scadenza, R19c).
export function casaPerModuli(r, righeCandidati = []) {
  const x = r && typeof r === "object" ? r : {};
  const giorni = (Array.isArray(righeCandidati) ? righeCandidati : []).map((c) => giorno(c && c.creato)).filter(Boolean).sort();
  return {
    id: x.id, nome: pulisci(x.nome), descrizione: pulisci(x.descrizione), foto: Array.isArray(x.foto) ? x.foto : [],
    canoneCent: x.canone_cent, utenzeCent: x.utenze_cent == null ? 0 : x.utenze_cent, conguaglioMesi: x.conguaglio_mesi,
    cauzioneMesi: x.cauzione_mesi, commissioneBp: x.commissione_bp, ivaBp: x.iva_bp, contratto: x.tipo_contratto,
    redditoMultiplo: x.reddito_multiplo, maxPersoneReddito: x.max_persone_reddito, animaliAttenzione: x.animali_attenzione, fumoAttenzione: x.fumo_attenzione,
    avvisoRacconto: x.avviso_racconto === true, condizioni: pulisci(x.condizioni), token: x.token_pubblico, attiva: x.attiva !== false,
    sceltoIl: giorno(x.scelto_il), prorogaFino: giorno(x.proroga_fino), ultimaCandidatura: giorni.length ? giorni[giorni.length - 1] : null, primaCandidatura: giorni.length ? giorni[0] : null,
    nCandidati: giorni.length, classeEnergetica: pulisci(x.classe_energetica),
  };
}

// Percentuale a video: 1000 -> "10", 850 -> "8,5".
export const percento = (bp) => (Number.isFinite(bp) ? String(bp / 100).replace(".", ",") : "");
// Percentuale scritta dall'utente -> punti base (NaN se non e un numero: validaCasa lo segnala).
export function percentoInBp(testo) {
  const t = pulisci(testo).replace(",", ".").replace("%", "");
  return /^\d+(\.\d+)?$/.test(t) ? Math.round(Number(t) * 100) : NaN;
}
// Euro scritti nel database (centesimi) -> testo per un campo ("700" o "700,50").
export function centInCampo(cent) {
  if (!Number.isSafeInteger(cent) || cent <= 0) return "";
  const e = Math.floor(cent / 100), c = cent % 100;
  return c ? `${e},${String(c).padStart(2, "0")}` : String(e);
}

// Titolo in due tempi (STILE 3): le ultime due parole vanno in corsivo. Una parola sola = nessun corsivo.
export function dueTempi(testo) {
  const parole = pulisci(testo).split(" ").filter(Boolean);
  if (parole.length < 2) return [parole.join(" "), ""];
  const n = parole.length >= 3 ? 2 : 1;
  return [parole.slice(0, -n).join(" "), parole.slice(-n).join(" ")];
}
