// MODULO CRITICO (R43-R46). Le 6 domande, i campi ammessi e la validazione dell'invio. Mai eccezioni.
import { pulisci } from "./testo.js";
import { telefonoValido, numeroPlausibile } from "./validazione.js";
import { euro } from "./formattazione.js";

export const RISPOSTE_SI_NO = Object.freeze(["si", "no"]);
export const RISPOSTE_ANIMALI = Object.freeze(["no", "si", "assistenza"]);

// R43: solo queste 6 domande, testo fisso. "attesa" = risposta che da ✅ (animali: "no" o "assistenza").
export const DOMANDE = Object.freeze([
  { id: "lavoro", testo: "Chi firma il contratto ha un lavoro con reddito dimostrabile (tempo indeterminato, partita IVA avviata o pensione)?", tipo: "sino", attesa: "si" },
  { id: "reddito", testo: "Il reddito netto del nucleo è di almeno {soglia} al mese?", tipo: "sino", attesa: "si" },
  { id: "documenti", testo: "Puoi fornire ultima busta paga o cedolino pensione e ultima dichiarazione dei redditi?", tipo: "sino", attesa: "si" },
  { id: "abitazione", testo: "Sarà la tua abitazione principale, con residenza?", tipo: "sino", attesa: "si" },
  { id: "animali", testo: "Hai animali in casa?", tipo: "animali", attesa: "no" },
  { id: "fumo", testo: "Si fuma in casa?", tipo: "sino", attesa: "no" }, // R44: mai "sei fumatore"
]);

// Domanda 2 col valore della soglia (canone x multiplo). Dato non valido = testo con la soglia omessa non esiste: stringa vuota.
export function testoDomanda2(canoneCent, multiplo) {
  const soglia = euro(Number.isSafeInteger(canoneCent) && Number.isSafeInteger(multiplo) ? canoneCent * multiplo : NaN);
  return soglia ? DOMANDE[1].testo.replace("{soglia}", soglia) : "";
}

export const TESTO_ANIMALI_DOMANDA = "Quali e di che taglia?";
export const TESTO_INFORMATIVA = "Ho letto l'informativa"; // R15, R31: presa visione, non consenso
export const AVVISO_RACCONTO = "Non scrivere dati su salute, religione, origini o altre informazioni molto personali. Non scrivere numeri di telefono o documenti."; // R46

// P: limiti proposti dalla scheda (testo max in caratteri)
export const CAMPI_DATI = Object.freeze({
  nome: { obbligatorio: true, max: 80 },
  telefono: { obbligatorio: true },
  persone: { obbligatorio: true },
  personeReddito: { obbligatorio: true },
  daQuando: { obbligatorio: false, max: 30 },
  lavoro: { obbligatorio: false, max: 100 },
  racconto: { obbligatorio: false, max: 500 },
  risposte: { obbligatorio: true },
  animaliTesto: { obbligatorio: false, max: 100 },
  informativaLetta: { obbligatorio: true },
});

// R43: la prova li cerca in DOMANDE e CAMPI_DATI
export const TERMINI_VIETATI = Object.freeze(["nazionalita", "cittadinanza", "religione", "origine", "stato civile", "convivenza", "figli", "gravidanza", "salute", "disabilita", "orientamento", "opinioni", "sindacato", "eta"]);

const ETICHETTE = { nome: "il nome", telefono: "il telefono", persone: "quante persone", personeReddito: "quante persone hanno un reddito" };

// Dati dell'invio -> {ok:true, dati} oppure {ok:false, errori:{campo:messaggio}}. Nessun campo sconosciuto entra.
export function validaInvio(dati) {
  const errori = Object.create(null); // senza prototipo: la chiave "__proto__" resta un campo normale
  const pulito = {};
  if (!dati || typeof dati !== "object" || Array.isArray(dati)) return { ok: false, errori: { generale: "Compila il modulo e riprova" } };

  const leggi = (k) => { try { return dati[k]; } catch { return undefined; } };
  let chiavi = [];
  try { chiavi = Object.keys(dati); } catch { /* resta vuoto */ }
  for (const k of chiavi) if (!Object.hasOwn(CAMPI_DATI, k)) errori[k] = "Campo non ammesso"; // R43

  const nome = pulisci(leggi("nome"));
  if (nome.length < 2) errori.nome = "Scrivi il nome";
  else if (nome.length > CAMPI_DATI.nome.max) errori.nome = "Il nome è troppo lungo (massimo 80 caratteri)";
  else pulito.nome = nome;

  const tel = telefonoValido(leggi("telefono"));
  if (!tel.ok) errori.telefono = "Scrivi un numero di telefono valido";
  else pulito.telefono = pulisci(leggi("telefono"));

  const persone = numeroPlausibile(leggi("persone"), 1, 10);
  if (!persone.ok) errori.persone = "Scrivi quante persone (da 1 a 10)";
  else pulito.persone = persone.valore;

  const pr = numeroPlausibile(leggi("personeReddito"), 0, 10); // numeroPlausibile ha minimo 1: lo zero lo gestiamo qui
  const prZero = pulisci(leggi("personeReddito")) === "0";
  if (!pr.ok && !prZero) errori.personeReddito = "Scrivi quante persone hanno un reddito (da 0 a 10)";
  else {
    const n = prZero ? 0 : pr.valore;
    if (persone.ok && n > persone.valore) errori.personeReddito = "personeReddito non può superare persone";
    else pulito.personeReddito = n;
  }

  for (const k of ["daQuando", "lavoro", "racconto"]) {
    const t = pulisci(leggi(k));
    if (t.length > CAMPI_DATI[k].max) errori[k] = `Testo troppo lungo (massimo ${CAMPI_DATI[k].max} caratteri)`;
    else if (t) pulito[k] = t;
  }

  // R16: tutte e 6 le risposte obbligatorie
  let r = leggi("risposte");
  if (!r || typeof r !== "object") r = {};
  const risposte = {};
  for (const d of DOMANDE) {
    let v; try { v = r[d.id]; } catch { v = undefined; }
    const ammesse = d.tipo === "animali" ? RISPOSTE_ANIMALI : RISPOSTE_SI_NO;
    if (ammesse.includes(v)) risposte[d.id] = v;
    else errori[`risposte.${d.id}`] = "Rispondi a questa domanda";
  }
  for (const k of Object.keys(r)) if (!DOMANDE.some((d) => d.id === k)) errori[`risposte.${k}`] = "Campo non ammesso";
  pulito.risposte = risposte;

  const at = pulisci(leggi("animaliTesto"));
  if (at.length > CAMPI_DATI.animaliTesto.max) errori.animaliTesto = "Testo troppo lungo (massimo 100 caratteri)";
  else if (risposte.animali === "si" && at) pulito.animaliTesto = at; // solo se ha animali

  if (leggi("informativaLetta") !== true) errori.informativaLetta = "Spunta Ho letto l'informativa per inviare";
  else pulito.informativaLetta = true;

  return Object.keys(errori).length ? { ok: false, errori } : { ok: true, dati: pulito };
}
