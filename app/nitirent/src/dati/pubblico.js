// Pagina del candidato (senza login): parla SOLO con la funzione aff-pubblico, con la chiave pubblica. Nessuna regola qui.
// Risposte: {ok:true, dati} oppure {ok:false, errore} con errore = non_disponibile | rete | troppe_richieste | errore_temporaneo | non_configurato;
// invia puo dare anche {ok:false, errori:{campo:messaggio}} (dati da correggere). "rete" = non raggiungibile o oltre 8 secondi: la pagina
// non dice mai "casa sparita" in quel caso e lascia sempre il pulsante WhatsApp.
import { CONFIG } from "./configurazione.js";

const TIMEOUT_MS = 8000;
let altroFetch = null;
export function impostaFetch(f) { altroFetch = f || null; } // per le prove

async function chiamaFunzione(corpo, config = CONFIG) {
  if (!config || !/^https:\/\//.test(String(config.url)) || !config.chiave || /SEGNAPOSTO/.test(config.chiave)) return { ok: false, errore: "non_configurato" };
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), (config && config.timeoutMs) || TIMEOUT_MS); // timeoutMs solo per le prove
  try {
    const risposta = await (altroFetch || fetch)(`${config.url}/functions/v1/aff-pubblico`, {
      method: "POST", signal: ac.signal,
      headers: { "Content-Type": "application/json", apikey: config.chiave, Authorization: `Bearer ${config.chiave}` },
      body: JSON.stringify(corpo),
    });
    const r = await risposta.json();
    if (!r || typeof r !== "object") return { ok: false, errore: "errore_temporaneo" };
    return r;
  } catch {
    return { ok: false, errore: "rete" };
  } finally { clearTimeout(t); }
}

// Indirizzo pubblico di una foto (bucket aff-foto, lettura pubblica): senza libreria supabase e senza rete.
export function urlFoto(percorso, config = CONFIG) {
  if (typeof percorso !== "string" || !percorso || percorso.includes("..") || !config || !/^https:\/\//.test(String(config.url)) || /SEGNAPOSTO/.test(config.url)) return "";
  return `${config.url}/storage/v1/object/public/aff-foto/${percorso.split("/").map(encodeURIComponent).join("/")}`;
}

export async function leggiCasa(token, config) {
  const r = await chiamaFunzione({ azione: "leggiCasa", token }, config);
  return r.ok === true ? { ok: true, dati: r.casa } : { ok: false, errore: r.errore || "errore_temporaneo" };
}

// sitoWeb = campo-trappola: nella pagina e un campo nascosto che una persona non compila (si passa il suo valore, di solito "").
export async function invia(token, dati, { sitoWeb = "", informativaVersione } = {}, config) {
  const r = await chiamaFunzione({ azione: "invia", token, dati, sitoWeb, informativaVersione }, config);
  if (r.ok === true) return { ok: true, dati: null };
  return r.errori && typeof r.errori === "object" ? { ok: false, errore: "dati_non_validi", errori: r.errori } : { ok: false, errore: r.errore || "errore_temporaneo" };
}
