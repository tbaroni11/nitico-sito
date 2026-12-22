// Avvio e percorsi (#/...). Una schermata = una funzione che riceve ctx e RESTITUISCE un nodo; qui lo si mette in pagina
// solo se l'utente non e gia andato altrove (giro). Parte B (pagina del candidato): #/q/<token> carica ./pubblica-qualifica.js, che esporta schermata(ctx).
import { D, provaAmmessa, usaProva } from "./servizi.js";
import { el, riempi, messaggio, testoErrore } from "./componenti.js";
import { T } from "./testi.js";

const stato = { consulente: null, selezionati: {}, vaiA: null, avvisoAccesso: null, avvisoSalvato: null }; // creato una volta, modificato sul posto
let giro = 0;
const radice = () => document.getElementById("app");

export function naviga(hash) {
  if (location.hash === hash) mostra(); else location.hash = hash;
}

// A ogni accesso (COLLEGAMENTI sez. 10): cancella le righe scadute di chi entra e svuota la coda delle foto. Un errore non blocca l'app.
async function entrato(consulente) {
  stato.consulente = consulente;
  stato.avvisoAccesso = null;
  try { await D.consulente.puliziaMia(); } catch { /* resta il cron notturno */ }
  D.consulente.svuotaCoda().catch(() => {});
}

async function sessione() {
  if (stato.consulente) return stato.consulente;
  const r = await D.consulente.profilo();
  if (!r.ok) { stato.avvisoAccesso = r.errore === "profilo_mancante" ? r.errore : null; return null; }
  await entrato(r.dati.consulente);
  return stato.consulente;
}

async function esci() {
  await D.consulente.logout();
  stato.consulente = null; stato.selezionati = {};
  naviga("#/accesso");
}

const ctxBase = () => ({
  stato, naviga, entrato, esci,
  menu: [{ testo: T.menu.case, href: "#/" }, { testo: T.menu.impostazioni, href: "#/impostazioni" }, { testo: T.menu.esci, onclick: esci }],
});

async function protetta(carica, extra) {
  const consulente = await sessione();
  if (!consulente) { naviga("#/accesso"); return null; }
  const m = await carica();
  return m.schermata({ ...ctxBase(), consulente, ...extra });
}

async function instrada(seg) {
  const [a, b, c] = seg;
  if (seg.length === 0) return protetta(() => import("./case-elenco.js"));
  if (a === "accesso") return (await import("./accesso.js")).schermata({ ...ctxBase() });
  if (a === "impostazioni") return protetta(() => import("./impostazioni.js"));
  if (a === "casa" && b === "nuova" && !c) return protetta(() => import("./casa-scheda.js"), { casaId: null });
  if (a === "casa" && b && !c) return protetta(() => import("./casa-scheda.js"), { casaId: b });
  if (a === "casa" && b && c === "candidati") return protetta(() => import("./candidati.js"), { casaId: b });
  if (a === "casa" && b && c === "fascicolo") return protetta(() => import("./fascicolo-stampa.js"), { casaId: b });
  if (a === "q" && (b || seg.length > 1)) { // pagina del candidato: senza login (parte B)
    try { return (await import("./pubblica-qualifica.js")).schermata({ ...ctxBase(), token: b || "-" }); }
    catch { return el("main", { class: "col" }, messaggio("avv", T.pubblicaNonPronta)); }
  }
  naviga("#/");
  return null;
}

// Indirizzo con % rotto: segmento vuoto, cosi la pagina dice "non disponibile" o torna all'inizio.
const decodifica = (s) => { try { return decodeURIComponent(s); } catch { return ""; } };

export async function mostra() {
  const n = ++giro;
  riempi(radice(), el("main", { class: "col caricamento" }, el("p", { role: "status" }, T.caricamento)));
  try {
    const seg = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean).map(decodifica);
    const nodo = await instrada(seg);
    if (n !== giro || !nodo) return;
    document.body.className = nodo.dataset ? nodo.dataset.corpo || "" : "";
    riempi(radice(), nodo);
    const dove = stato.vaiA && document.getElementById(stato.vaiA);
    stato.vaiA = null;
    if (dove) dove.scrollIntoView(); else window.scrollTo(0, 0);
  } catch (e) {
    console.error("Errore nel caricamento della schermata."); // senza dettagli: possono contenere dati personali
    if (n === giro) riempi(radice(), el("main", { class: "col" }, messaggio("err", testoErrore((e && e.codice) || "generico"))));
  }
}

export async function avvia() {
  if (provaAmmessa()) await usaProva(); // solo localhost con ?prova=1
  window.addEventListener("hashchange", mostra);
  await mostra();
}
