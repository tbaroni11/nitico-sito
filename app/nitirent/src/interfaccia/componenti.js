// Mattoni di disegno condivisi (schermate del consulente e, poi, pagina pubblica). Nessuna regola: i numeri arrivano gia calcolati.
// Mai null/undefined a append: aggiungi() li filtra.
import { T } from "./testi.js";
import { D } from "./servizi.js";
import { euro } from "../moduli/formattazione.js";
import { percento } from "./forma.js";

const LOGO = new URL("../img/nitico-logo.svg", import.meta.url).href;
export const logoUrl = LOGO;

// ---------- base ----------
export function aggiungi(e, figli) {
  for (const f of figli.flat(Infinity)) {
    if (f == null || f === false || f === "") continue;
    e.append(f instanceof Node ? f : String(f));
  }
  return e;
}
export function el(tag, attr, ...figli) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attr || {})) {
    if (v == null || v === false) continue;
    if (k === "class") e.className = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? "" : v);
  }
  return aggiungi(e, figli);
}
export function riempi(contenitore, ...figli) { contenitore.replaceChildren(); return aggiungi(contenitore, figli); }

const ICONE = { // Lucide (ISC), tratto 2; da design/grafica/icone
  chevron: '<path d="m9 6 6 6-6 6"/>', spunta: '<path d="M20 6 9 17l-5-5"/>', x: '<path d="M18 6 6 18M6 6l12 12"/>', whatsapp: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>', invia: '<path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4z"/>',
};
export function icona(nome, px = 20) {
  const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("fill", "none"); s.setAttribute("stroke", "currentColor");
  s.setAttribute("stroke-width", "2"); s.setAttribute("stroke-linecap", "round"); s.setAttribute("stroke-linejoin", "round");
  s.setAttribute("width", px); s.setAttribute("height", px); s.setAttribute("aria-hidden", "true");
  s.innerHTML = ICONE[nome] || ""; // testo fisso scritto qui sopra, mai dati dell'utente
  return s;
}
export const rombo = (classe = "") => el("i", { class: `rombo ${classe}`.trim(), "aria-hidden": "true" });

export const testoErrore = (codice) => T.errori[codice] || T.errori.generico;

// tipo: ok | err | avv. Una riga con rombo colorato + testo (mai solo colore).
export function messaggio(tipo, testo) {
  return el("p", { class: `msg ${tipo}`, role: tipo === "err" ? "alert" : "status" }, rombo(), el("span", {}, testo));
}

// ---------- pulsanti ----------
// tipo: principale | sec | testuale. onclick puo essere async: il pulsante si disattiva mentre lavora (niente doppi invii).
export function pulsante(testo, { tipo = "principale", href, onclick, pericolo, icona: ic, esterno, classe, aria } = {}) {
  const base = tipo === "principale" ? "pulsante" : tipo === "testuale" ? "testuale" : `sec${pericolo ? " pericolo" : ""}`;
  const n = el(href ? "a" : "button", { class: `${base}${classe ? ` ${classe}` : ""}`, href, type: href ? null : "button", "aria-label": aria,
    target: esterno ? "_blank" : null, rel: esterno ? "noopener" : null }, ic, testo);
  if (onclick) n.addEventListener("click", async (e) => {
    if (n.disabled) return;
    if (!href) n.disabled = true;
    try { await onclick(e); } finally { n.disabled = false; }
  });
  return n;
}

// ---------- campi ----------
// Ritorna un blocco con .controllo (il campo vero) e .errore(testo|null). opzioni = [[valore, testo]].
export function campo({ etichetta, nome, tipo = "text", valore = "", righe, opzioni, aiuto, solaLettura, inputmode, autocomplete, max, oninput }) {
  let ctl;
  if (righe) ctl = el("textarea", { name: nome, rows: righe, maxlength: max });
  else if (opzioni) ctl = el("select", { name: nome }, opzioni.map(([v, t]) => el("option", { value: v }, t)));
  else ctl = el("input", { type: tipo, name: nome, inputmode, autocomplete, readonly: solaLettura, maxlength: max });
  ctl.value = valore == null ? "" : String(valore);
  if (oninput) ctl.addEventListener("input", oninput);
  const label = el("label", { class: "campo" }, el("span", {}, etichetta), ctl);
  const msg = el("div", {});
  const nodo = el("div", { class: "gruppo" }, label, aiuto && el("p", { class: "aiuto" }, aiuto), msg);
  const id = `e-${Math.random().toString(36).slice(2, 8)}`;
  nodo.controllo = ctl;
  nodo.errore = (testo) => {
    label.classList.toggle("err", !!testo);
    riempi(msg, testo ? Object.assign(messaggio("err", testo), { id }) : null);
    if (testo) ctl.setAttribute("aria-describedby", id); else ctl.removeAttribute("aria-describedby");
    ctl.setAttribute("aria-invalid", testo ? "true" : "false");
  };
  return nodo;
}

export function spunta({ testo, valore = false, oninput }) {
  const cb = el("input", { type: "checkbox", checked: valore });
  if (oninput) cb.addEventListener("change", oninput);
  const nodo = el("label", { class: "spunta" }, cb, el("span", {}, testo));
  nodo.controllo = cb;
  return nodo;
}

// ---------- struttura ----------
export function sezione(numero, [prima, em], ...figli) {
  const spazio = /['’]$/.test(prima) ? "" : " "; // "L'" + "abbonamento" senza spazio in mezzo (C18)
  return el("section", { class: "sez" }, numero == null ? null : el("span", { class: "n" }, String(numero).padStart(2, "0")), el("h2", {}, prima, spazio, el("em", {}, em)), figli);
}

// Marchio NitiRent come il logo NiTico: Ni rosso, ti blu, Rent bianco (sul chiaro: colore del testo, classe "chiaro"). Letto una volta sola dagli screen reader.
export function marchioApp({ chiaro = false } = {}) {
  return el("span", { class: chiaro ? "marchio chiaro" : "marchio" },
    el("span", { class: "sr" }, T.app),
    el("span", { "aria-hidden": "true" }, el("span", { class: "m-ni" }, "Ni"), el("span", { class: "m-ti" }, "ti"), el("span", { class: "m-rent" }, "Rent")));
}

export function testata(voci = []) {
  return el("header", { class: "testata" }, el("a", { href: "#/", class: "logo", "aria-label": "NiTico, torna alle tue case" }, el("img", { src: LOGO, alt: "" })),
    voci.length ? el("nav", { "aria-label": "Menu" }, voci.map((v) => el("a", { href: v.href || "#", onclick: v.onclick ? (e) => { e.preventDefault(); v.onclick(); } : null }, v.testo))) : null);
}

// Apertura notte corta. titolo/em = h1 in due tempi; figli = pulsante o altro sotto il titolo.
export function apertura({ menu, occhiello, titolo, em, figli = [], pill }) {
  return el("div", { class: "apertura notte corta larga" }, testata(menu),
    el("div", { class: "dentro" }, el("div", { class: "ap" },
      el("div", { class: "occhiello" }, occhiello),
      el("h1", {}, titolo, titolo && em ? " " : "", em ? el("em", {}, em) : null),
      pill ? el("div", { class: "pillola-riga" }, el("span", { class: "pill-fissa" }, pill)) : null, figli)));
}

// candidato = pagina pubblica: solo l'informativa. Il consulente vede tutti i link e l'avviso sugli importi (voce 20).
export function piede({ candidato = false } = {}) {
  const link = (k) => el("a", { href: T.piede[k][1], target: "_blank", rel: "noopener" }, T.piede[k][0]);
  return el("footer", { class: "piede" },
    candidato ? null : el("p", { class: "aiuto piede-avviso" }, T.avvisi.importi),
    D.prova ? el("span", { class: "prova" }, T.provaLocale) : null,
    (candidato ? ["informativa"] : ["guida", "informativa", "condizioni", "privacy", "accordo"]).map(link),
    el("span", { class: "firma" }, el("i"), "NiTico"));
}

// Finestra di conferma (cancella, scegli inquilino). Risolve true/false. Mostra SEMPRE cosa e quanti.
export function conferma({ titolo, frase, si, no = "Annulla", pericolo = true }) {
  return new Promise((ris) => {
    const fine = (v) => { d.close(); d.remove(); ris(v); };
    const d = el("dialog", { class: "conferma", "aria-labelledby": "conf-t" }, el("h2", { id: "conf-t" }, titolo), el("p", {}, frase),
      el("div", { class: "azioni-conf" }, pulsante(no, { tipo: "sec", onclick: () => fine(false) }), pulsante(si, { tipo: pericolo ? "sec" : "principale", pericolo, onclick: () => fine(true) })));
    d.addEventListener("cancel", (e) => { e.preventDefault(); fine(false); });
    document.body.append(d);
    d.showModal();
  });
}

// ---------- foto ----------
export function foto(percorso, alt, classe = "foto") {
  const img = el("img", { class: classe, alt, loading: "lazy" });
  D.urlFoto(percorso).then((u) => { img.src = u; }).catch(() => { img.alt = ""; });
  return img;
}
// Foto 4:3 con velo e pillola; senza foto = riquadro blu con rombo oro (mai foto finta).
export function cornice(percorso, alt, pill) {
  if (!percorso) return el("div", { class: "foto-manca", role: "img", "aria-label": T.elenco.fotoAlt(alt) }, el("i"), el("span", { class: "et" }, T.elenco.fotoDaAggiungere)); // C19
  return el("div", { class: "cornice" }, foto(percorso, alt), pill ? el("span", { class: "pill" }, pill) : null);
}

// ---------- costi (R14, R38-R42) ----------
// costi = risultato di costiIndicativi(); mesiCauzione, commissioneBp, ivaBp servono solo alle diciture. quota = solo per il consulente.
export function riquadroCosti({ costi, mesiCauzione, commissioneBp, ivaBp, quota }) {
  if (!costi) return null;
  const riga = (etichetta, importo, nota, classe, spiega) => el("tr", { class: classe }, el("td", {}, etichetta, nota ? el("small", {}, nota) : null, spiega ? el("small", {}, spiega) : null), el("td", {}, euro(importo)));
  const mesi = String(mesiCauzione).replace(".", ",");
  return el("div", { class: "costi" },
    el("h3", { class: "costi-titolo" }, T.costi.titolo), // R14
    el("table", { class: "voci" }, el("tbody", {},
      riga(T.costi.cauzione(mesi), costi.cauzione, T.costi.cauzioneNota, null, T.costi.cauzioneSpiegazione),
      riga(T.costi.primoMese, costi.primoMese),
      costi.utenze != null ? riga(T.costi.utenze, costi.utenze, null, "prima-maiuscola", T.costi.utenzeSpiegazione) : null, // R13: riga assente senza utenze
      costi.compensoConIva != null ? riga(T.costi.compenso, costi.compensoConIva, T.costi.compensoDettaglio(percento(commissioneBp), ivaBp / 100), null, T.costi.compensoSpiegazione) : null)),
    el("div", { class: "totale" }, el("span", {}, T.costi.totale), el("b", {}, euro(costi.totale))),
    el("p", { class: "nota" }, T.costi.nota), // R38
    el("p", { class: "nota altri" }, T.costi.altri), // R42: solo nota, senza cifra
    quota != null ? el("div", { class: "quota" }, el("div", { class: "totale piccolo" }, el("span", {}, T.casa.quota), el("b", {}, euro(quota))), el("p", { class: "nota-q" }, T.casa.quotaAiuto)) : null);
}

// ---------- stati ed esiti ----------
const CLASSE_STATO = { nuovo: "s-nuovo", documenti: "s-doc", visita: "s-visita", scelto: "s-scelto", scartato: "s-scartato" };
export const etichettaStato = (stato) => el("span", { class: `stato ${CLASSE_STATO[stato] || ""}` }, rombo(), T.candidati.stati[stato] || "");
export function etichettaEsito(nome, esito) {
  const ok = esito === "ok";
  return el("span", { class: `esito ${ok ? "e-in" : "e-da"}` }, rombo(), `${nome}: ${ok ? T.candidati.inLinea : T.candidati.daApprofondire}`);
}

// ---------- varie ----------
export async function copia(testo) {
  try { await navigator.clipboard.writeText(testo); return true; } catch { /* prova la via vecchia */ }
  try {
    const t = el("textarea", { class: "antirobot", "aria-hidden": "true" }); t.value = testo; document.body.append(t); t.select();
    const ok = document.execCommand("copy"); t.remove(); return ok;
  } catch { return false; }
}

// Messaggio che sparisce dopo un po' (conferme di salvataggio).
export function avviso(contenitore, tipo, testo, ms = 6000) {
  const m = messaggio(tipo, testo);
  riempi(contenitore, m);
  if (tipo === "ok") setTimeout(() => { if (m.parentNode === contenitore) m.remove(); }, ms);
}
