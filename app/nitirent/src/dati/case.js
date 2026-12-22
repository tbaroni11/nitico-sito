// Case del consulente. Nessuna regola: validaCasa() sta in moduli/casa.js. Le righe sono protette dalle regole per riga (consulente_id = auth.uid()).
import { chiama, esito, utenteId } from "./client.js";

const BUCKET = "aff-foto";
const COL = "id,consulente_id,nome,descrizione,foto,canone_cent,tipo_contratto,utenze_cent,conguaglio_mesi,cauzione_mesi,commissione_bp,iva_bp,reddito_multiplo,max_persone_reddito,animali_attenzione,fumo_attenzione,condizioni,avviso_racconto,token_pubblico,attiva,scelto_candidato_id,scelto_il,proroga_fino,proroga_motivo,classe_energetica,creato";
const CAMPI = ["nome", "descrizione", "foto", "canone_cent", "tipo_contratto", "utenze_cent", "conguaglio_mesi", "cauzione_mesi", "commissione_bp", "iva_bp",
  "reddito_multiplo", "max_persone_reddito", "animali_attenzione", "fumo_attenzione", "condizioni", "avviso_racconto", "attiva", "classe_energetica"]; // colonne scrivibili (002, 006)
const LATO_MAX = 1280;

const solo = (d) => { const r = {}; for (const k of CAMPI) if (d && d[k] !== undefined) r[k] = d[k]; return r; };

export const elenca = () => chiama(async (db) => esito(await db.from("aff_case").select(COL).order("creato", { ascending: false })));
export const leggi = (id) => chiama(async (db) => esito(await db.from("aff_case").select(COL).eq("id", id).maybeSingle(), "non_trovata"));

// dati: campi gia validati. Con id = modifica, senza = nuova casa.
export function salva(dati, id = null) {
  return chiama(async (db) => {
    if (id) return esito(await db.from("aff_case").update(solo(dati)).eq("id", id).select(COL).single());
    const uid = await utenteId(db);
    if (!uid) return { ok: false, errore: "non_autenticato" };
    return esito(await db.from("aff_case").insert({ consulente_id: uid, ...solo(dati) }).select(COL).single());
  });
}

export const disattiva = (id) => salva({ attiva: false }, id);

// Elimina la casa: i candidati vanno a cascata; le foto finiscono nella coda e le toglie aff-account.
export const cancella = (id) => chiama(async (db) => esito(await db.from("aff_case").delete().eq("id", id)));

// Proroga di conservazione (R19c): controlli e tetto di 12 mesi li fa la funzione SQL. data = "AAAA-MM-GG".
export const proroga = (casaId, nuovaData, motivo) =>
  chiama(async (db) => esito(await db.rpc("aff_proroga_casa", { p_casa: casaId, p_data: nuovaData, p_motivo: motivo })));

// Ridimensiona a 1280 px sul lato lungo e ricomprime in JPEG, nel browser (prima di caricare: meno peso, e toglie i dati EXIF).
async function ridimensiona(file) {
  const img = await createImageBitmap(file);
  const s = Math.min(1, LATO_MAX / Math.max(img.width, img.height));
  const c = new OffscreenCanvas(Math.round(img.width * s), Math.round(img.height * s));
  c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  return c.convertToBlob({ type: "image/jpeg", quality: 0.82 });
}

// -> {ok:true, dati:{percorso}} ; il percorso si mette poi in "foto" della casa. Percorso: <uid>/<id casuale>.jpg
export function caricaFoto(file) {
  return chiama(async (db) => {
    const uid = await utenteId(db);
    if (!uid) return { ok: false, errore: "non_autenticato" };
    let blob;
    try { blob = await ridimensiona(file); } catch { return { ok: false, errore: "foto_non_valida" }; }
    const percorso = `${uid}/${crypto.randomUUID()}.jpg`;
    const { error } = await db.storage.from(BUCKET).upload(percorso, blob, { contentType: "image/jpeg", upsert: false });
    return error ? { ok: false, errore: "foto_non_caricata" } : { ok: true, dati: { percorso } };
  });
}

// Indirizzo pubblico di una foto (il bucket e pubblico, nessun dato personale).
export const urlFoto = (db, percorso) => db.storage.from(BUCKET).getPublicUrl(percorso).data.publicUrl;
