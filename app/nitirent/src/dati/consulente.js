// Iscrizione, accesso, profilo e impostazioni del consulente. Nessuna regola: i dati arrivano gia validati dai moduli.
import { chiama, esito, esitoFunzione, codiceErrore } from "./client.js";

const COL = "id,nome,telefono_wa,agenzia,titolare_ragione,titolare_indirizzo,titolare_email,iva_bp,abilitazione_dichiarata,condizioni_accettate_il,abbonamento_stato,abbonamento_fino,creato";
const CAMPI = ["nome", "telefono_wa", "agenzia", "titolare_ragione", "titolare_indirizzo", "titolare_email", "iva_bp", "abilitazione_dichiarata", "condizioni_accettate_il"]; // colonne che 002 permette di scrivere

const solo = (d) => { const r = {}; for (const k of CAMPI) if (d && d[k] !== undefined) r[k] = d[k]; return r; };

// dati: {email, password, ...CAMPI}. Il profilo viaggia nei metadati: se serve la conferma email lo si crea al primo accesso (profilo()).
export function iscrivi(dati) {
  return chiama(async (db) => {
    const d = dati && typeof dati === "object" ? dati : {};
    const { data, error } = await db.auth.signUp({ email: d.email, password: d.password, options: { data: { aff_profilo: solo(d) } } });
    if (error) return { ok: false, errore: codiceErrore(error) };
    if (!data || !data.session || !data.user) return { ok: false, errore: "conferma_email" };
    return esito(await db.from("aff_consulenti").insert({ id: data.user.id, ...solo(d) }).select(COL).single());
  });
}

// Chi ha gia un accesso (altre app NiTico) ma non il profilo NitiRent: lo crea ora con i dati scritti (solo i campi ammessi da CAMPI).
export function completaProfilo(dati) {
  return chiama(async (db) => {
    const { data: u } = await db.auth.getUser();
    if (!u || !u.user) return { ok: false, errore: "non_autenticato" };
    return esito(await db.from("aff_consulenti").insert({ id: u.user.id, ...solo(dati) }).select(COL).single());
  });
}

export function login(email, password) {
  return chiama(async (db) => {
    const { data, error } = await db.auth.signInWithPassword({ email, password });
    if (error) return { ok: false, errore: codiceErrore(error) };
    return { ok: true, dati: { id: data && data.user ? data.user.id : null } };
  });
}

export function logout() {
  return chiama(async (db) => {
    const { error } = await db.auth.signOut({ scope: "local" }); // toglie la sessione dal browser anche senza rete
    return error ? { ok: false, errore: codiceErrore(error) } : { ok: true, dati: null };
  });
}

// -> {ok:true, dati:{consulente}} oppure errore "non_autenticato" / "profilo_mancante"
export function profilo() {
  return chiama(async (db) => {
    const { data: u } = await db.auth.getUser();
    const utente = u && u.user;
    if (!utente) return { ok: false, errore: "non_autenticato" };
    const c = esito(await db.from("aff_consulenti").select(COL).eq("id", utente.id).maybeSingle());
    if (!c.ok) return c;
    if (c.dati) return { ok: true, dati: { consulente: c.dati } };
    const meta = utente.user_metadata && utente.user_metadata.aff_profilo;
    if (!meta || typeof meta !== "object" || !meta.nome) return { ok: false, errore: "profilo_mancante" };
    const n = esito(await db.from("aff_consulenti").insert({ id: utente.id, ...solo(meta) }).select(COL).single());
    return n.ok ? { ok: true, dati: { consulente: n.dati } } : n;
  });
}

export function salvaImpostazioni(campi) {
  return chiama(async (db) => {
    const { data: u } = await db.auth.getUser();
    if (!u || !u.user) return { ok: false, errore: "non_autenticato" };
    return esito(await db.from("aff_consulenti").update(solo(campi)).eq("id", u.user.id).select(COL).single());
  });
}

// Riserva se il cron notturno non parte: cancella solo le righe SCADUTE del consulente (R19, R19c). Da chiamare all'accesso.
export function puliziaMia() {
  return chiama(async (db) => esito(await db.rpc("aff_pulizia_mia")));
}

// Toglie dal bucket le foto in coda (case cancellate o foto tolte). Da chiamare all'accesso; un errore non blocca l'app.
export function svuotaCoda() {
  return chiama(async (db) => esitoFunzione(await db.functions.invoke("aff-account", { body: { azione: "svuotaCoda" } })));
}

// Cancella tutti i dati NitiRent dell'account (case, candidati, foto). L'accesso condiviso con altre app resta. Poi si esce.
export function cancellaAccount() {
  return chiama(async (db) => {
    // Toglie anche la copia del profilo nei metadati dell'accesso: senza, al prossimo accesso profilo() lo ricreerebbe (diritto di cancellazione).
    await db.auth.updateUser({ data: { aff_profilo: null } });
    return esitoFunzione(await db.functions.invoke("aff-account", { body: { azione: "cancellaAccount" } }));
  });
}
