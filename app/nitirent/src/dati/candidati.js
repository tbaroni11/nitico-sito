// Candidati di una casa. Nessuna regola: stati e scadenze stanno in moduli/stati.js e conservazione.js; la scelta e le cancellazioni in funzioni SQL.
import { chiama, esito } from "./client.js";

const COL = "id,casa_id,nome,telefono,persone,persone_reddito,da_quando,lavoro,racconto,risposte,reddito_soglia_cent,stato,informativa_versione,informativa_letta_il,scelto_il,creato";

export const elenca = (casaId) => chiama(async (db) => esito(await db.from("aff_candidati").select(COL).eq("casa_id", casaId).order("creato", { ascending: false })));

// "scelto" non si imposta da qui (le regole del database lo rifiutano): solo scegliInquilino.
export const cambiaStato = (id, stato) => chiama(async (db) => esito(await db.from("aff_candidati").update({ stato }).eq("id", id).select(COL).single()));

export const cancella = (id) => chiama(async (db) => esito(await db.rpc("aff_cancella_candidato", { p_id: id })));

// Una transazione: segna lo scelto, cancella gli altri, spegne il link. -> {ok:true, dati:<quanti cancellati>}
export const scegliInquilino = (casaId, candidatoId) =>
  chiama(async (db) => esito(await db.rpc("aff_scegli_inquilino", { p_casa: casaId, p_candidato: candidatoId })));

export const cancellaTuttiDellaCasa = (casaId) => chiama(async (db) => esito(await db.from("aff_candidati").delete().eq("casa_id", casaId)));
