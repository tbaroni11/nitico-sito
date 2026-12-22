// Client Supabase condiviso + aiuti comuni del livello dati. Nessuna regola di business qui.
// Ogni funzione dei moduli dati restituisce {ok:true, dati} o {ok:false, errore:<codice>}; mai testi del server (potrebbero contenere dati personali).
import { CONFIG } from "./configurazione.js";

const LIBRERIA = "../vendor/supabase.umd.js"; // copia locale di supabase-js 2.45.4, niente CDN (ARCHITETTURA 0)
let client = null;

// Per le prove: passa un client finto. Con null si torna a quello vero.
export function impostaClient(c) { client = c || null; }

// Solo chiave pubblica: rifiuta quella con ruolo diverso da "anon" e le chiavi segrete nuove (sb_secret_).
export function chiaveAnon(chiave) {
  try {
    const k = String(chiave);
    if (k.startsWith("sb_publishable_")) return true;
    const p = k.split(".");
    if (p.length !== 3) return false;
    return JSON.parse(atob(p[1].replace(/-/g, "+").replace(/_/g, "/"))).role === "anon";
  } catch { return false; }
}

// Script classico (non import): la libreria cerca il proprio indirizzo con document.currentScript, che nei moduli non c'e.
function caricaLibreria() {
  if (self.supabase) return Promise.resolve();
  return new Promise((ok, ko) => {
    const s = document.createElement("script");
    s.src = new URL(LIBRERIA, import.meta.url).href; s.onload = ok; s.onerror = () => ko(new Error("libreria"));
    document.head.append(s);
  });
}

export async function dammiClient(config = CONFIG) {
  if (client) return client;
  if (!config || !/^https:\/\//.test(String(config.url)) || !config.chiave || /SEGNAPOSTO/.test(config.chiave)) {
    throw Object.assign(new Error("non_configurato"), { codice: "non_configurato" });
  }
  if (!chiaveAnon(config.chiave)) throw Object.assign(new Error("chiave_non_pubblica"), { codice: "chiave_non_pubblica" });
  await caricaLibreria();
  client = self.supabase.createClient(config.url, config.chiave); // sessione salvata dal browser (localStorage)
  return client;
}

const PER_CODICE = { // codici Postgres e di Supabase Auth -> codici nostri
  "42501": "non_permesso", "23505": "duplicato", "23514": "dati_non_validi", "23502": "dati_non_validi", "22P02": "dati_non_validi",
  "23503": "dati_non_validi", PGRST301: "non_autenticato", invalid_credentials: "credenziali_errate", user_already_exists: "email_gia_registrata",
  email_exists: "email_gia_registrata", weak_password: "password_debole", over_request_rate_limit: "troppe_richieste",
  email_not_confirmed: "email_non_confermata",
};
export function codiceErrore(e) {
  try {
    const da = PER_CODICE[String(e && e.code)];
    if (da) return da;
    if (e && (e.status === 401 || e.status === 403)) return "non_autenticato";
    if (e && e.status === 429) return "troppe_richieste";
  } catch { /* cade nel codice generico */ }
  return "errore_dati";
}

// Esegue fn(client) e porta tutto nella forma {ok, dati|errore}. Eccezioni (rete, configurazione) = codice, mai testo.
export async function chiama(fn) {
  try {
    return await fn(await dammiClient());
  } catch (e) {
    return { ok: false, errore: (e && e.codice) || "rete" };
  }
}

// Risposta {data, error} di supabase-js -> nostra forma. vuotoSignifica: codice se data e null o lista vuota (es. RLS ha filtrato tutto).
export function esito({ data, error }, vuotoSignifica = null) {
  if (error) return { ok: false, errore: codiceErrore(error) };
  if (vuotoSignifica && (data == null || (Array.isArray(data) && data.length === 0))) return { ok: false, errore: vuotoSignifica };
  return { ok: true, dati: data };
}

// Id di chi e loggato, dal client (nessuna rete se la sessione e gia in memoria).
export async function utenteId(db) {
  const { data } = await db.auth.getUser();
  return (data && data.user && data.user.id) || null;
}

// Risposta di una Edge Function: il corpo {ok:false, errore} puo arrivare anche con stato 4xx (error.context e la Response).
export async function esitoFunzione({ data, error }) {
  let corpo = data;
  if (error) {
    try { corpo = await error.context.json(); } catch { return { ok: false, errore: "rete" }; }
  }
  if (!corpo || typeof corpo !== "object") return { ok: false, errore: "risposta_non_valida" };
  const { ok, errore, ...resto } = corpo;
  return ok === true ? { ok: true, dati: resto } : { ok: false, errore: typeof errore === "string" ? errore : "errore_funzione", ...(typeof resto.stato === "string" ? { stato: resto.stato } : {}) };
}
