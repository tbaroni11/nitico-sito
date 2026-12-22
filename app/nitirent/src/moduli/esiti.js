// MODULO CRITICO (R2-R4, R7, R16). Solo "ok" o "attenzione": mai "escluso", mai ordinamento. Mai eccezioni.
import { DOMANDE } from "./modulo-qualifica.js";
import { LIMITI } from "./config.js";

const OK = "ok";
const ATT = "attenzione";

// candidato: {risposte:{...}, personeReddito}; casa: {maxPersoneReddito, animaliAttenzione, fumoAttenzione} (predefiniti: 2, true, true).
// La soglia di reddito NON entra qui: e gia nella risposta data al testo salvato col candidato (R2), la casa di oggi non la cambia.
export function valutaCandidato(candidato, casa) {
  const leggi = (o, k) => { try { return o?.[k]; } catch { return undefined; } };
  const r = leggi(candidato, "risposte");
  const animaliAtt = leggi(casa, "animaliAttenzione") !== false; // R3-R4
  const fumoAtt = leggi(casa, "fumoAttenzione") !== false;
  const maxP = Number.isInteger(leggi(casa, "maxPersoneReddito")) ? casa.maxPersoneReddito : LIMITI.maxPersoneRedditoPredef;

  const domande = {};
  for (const d of DOMANDE) {
    const v = r && typeof r === "object" ? leggi(r, d.id) : undefined;
    let esito;
    if (d.id === "animali") esito = v === "no" || v === "assistenza" ? OK : v === "si" && !animaliAtt ? OK : ATT; // R4: assistenza sempre ok
    else if (d.id === "fumo") esito = v === "no" ? OK : v === "si" && !fumoAtt ? OK : ATT;
    else esito = v === d.attesa ? OK : ATT; // mancante o sconosciuto = attenzione
    domande[d.id] = esito;
  }
  const pr = leggi(candidato, "personeReddito");
  const persone = Number.isInteger(pr) && pr >= 0 && pr <= maxP ? OK : ATT;
  const nAttenzione = Object.values(domande).filter((e) => e === ATT).length + (persone === ATT ? 1 : 0);
  return { domande, persone, nAttenzione };
}
