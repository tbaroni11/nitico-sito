// MODULO CRITICO (R24-R27, R48): il fascicolo va a un terzo. Si copiano UNO PER UNO solo i campi ammessi:
// mai telefono, email, indirizzo, id, risposte grezze, testo animali, quota proprietario, compenso, IVA, costi.
import { pulisci, taglia } from "./testo.js";
import { euro } from "./formattazione.js";
import { valutaCandidato } from "./esiti.js";
import { dataIt } from "./conservazione.js";

const RACCONTO_MAX = 500; // R48
export const COLONNE = Object.freeze(["Candidato", "Persone", "Con reddito", "Lavoro", "Reddito", "Documenti", "Abitazione", "Animali", "Fumo"]);
export const LEGENDA = "✅ in linea con la richiesta - ⚠️ da approfondire";
export const NOTE = "Documento riservato, da usare solo per scegliere l'inquilino. Le risposte sono dichiarazioni dei candidati, non verificate. La decisione spetta al proprietario.";

const simbolo = (e) => (e === "ok" ? "✅" : "⚠️"); // "animale di assistenza" e gia "ok" in esiti.js: mai scritto (P)
const ETICHETTE = { lavoro: "Lavoro con reddito dimostrabile", documenti: "Può fornire i documenti", abitazione: "Abitazione principale", animali: "Animali", fumo: "Si fuma in casa" };

function leggi(o, k) { try { return o?.[k]; } catch { return undefined; } }

function schedaCandidato(c, casa) {
  const nome = pulisci(leggi(c, "nome"));
  if (!nome) return null;
  const v = valutaCandidato(c, casa);
  const soglia = euro(leggi(c, "redditoSogliaCent")); // R2: la soglia salvata col candidato, non quella di oggi
  const riga = (id, testo, esito) => ({ id, testo, simbolo: simbolo(esito) });
  const esiti = [
    riga("persone", "Persone con reddito", v.persone),
    riga("lavoro", ETICHETTE.lavoro, v.domande.lavoro),
    riga("reddito", soglia ? `Reddito netto del nucleo di almeno ${soglia}` : "Reddito netto del nucleo sufficiente", v.domande.reddito),
    ...["documenti", "abitazione", "animali", "fumo"].map((id) => riga(id, ETICHETTE[id], v.domande[id])),
  ];
  const scheda = { nome, esiti };
  const persone = leggi(c, "persone");
  const pr = leggi(c, "personeReddito");
  if (Number.isInteger(persone)) scheda.persone = persone;
  if (Number.isInteger(pr) && pr >= 0) scheda.personeReddito = pr; // 0 e valido
  for (const k of ["daQuando", "lavoro"]) {
    const t = pulisci(leggi(c, k));
    if (t) scheda[k] = t; // R27: vuoto = chiave assente
  }
  const racconto = taglia(pulisci(leggi(c, "racconto")), RACCONTO_MAX);
  if (racconto) scheda.racconto = racconto;
  return { scheda, riga: [nome, scheda.persone === undefined ? "" : String(scheda.persone), ...esiti.map((e) => e.simbolo)] };
}

export function costruisciFascicolo(dati) {
  const errore = { ok: false, errore: "Spunta almeno un candidato con la casella «Nel fascicolo», nella lista dei candidati." };
  let casa, consulente, candidati, ids, oggi;
  try { ({ casa, consulente, candidati, selezionatiIds: ids, oggi } = dati); } catch { return errore; }
  if (!Array.isArray(candidati) || !Array.isArray(ids)) return errore;
  const casaId = leggi(casa, "id");

  const schede = [];
  const righe = [];
  const visti = new Set();
  for (const id of ids) { // ordine di selezione, mai per esiti (R7)
    if (visti.has(id)) continue;
    visti.add(id);
    const c = candidati.find((x) => id !== undefined && leggi(x, "id") === id && leggi(x, "casaId") === casaId);
    const r = c && casaId !== undefined ? schedaCandidato(c, casa) : null; // R26: altre case e id sconosciuti ignorati
    if (r) { schede.push(r.scheda); righe.push(r.riga); }
  }
  if (!schede.length) return errore;

  const copertina = { casa: pulisci(leggi(casa, "nome")), numeroCandidati: schede.length };
  const canone = euro(leggi(casa, "canoneCent"));
  if (canone) copertina.canone = `${canone} al mese`;
  const nomeC = pulisci(leggi(consulente, "nome"));
  const agenzia = pulisci(leggi(consulente, "agenzia"));
  if (nomeC) copertina.consulente = nomeC;
  if (agenzia) copertina.agenzia = agenzia;
  const data = dataIt(oggi);
  if (data) copertina.data = data;

  return { ok: true, copertina, tabella: { colonne: [...COLONNE], righe, legenda: LEGENDA }, schede, note: NOTE };
}

// P: 6+ cifre anche separate da singoli spazi, punti o trattini, oppure "@". Non blocca.
export function avvisoNumeriNelTesto(testo) {
  const t = typeof testo === "string" ? testo : "";
  return /\d(?:[ .-]?\d){5}/.test(t) || t.includes("@");
}
