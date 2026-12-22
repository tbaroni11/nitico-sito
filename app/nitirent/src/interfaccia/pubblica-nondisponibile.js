// Schermata tutta notte della pagina del candidato quando non si puo usare: casa non piu disponibile (STILE sez. 6), dati del consulente incompleti,
// pagina non caricata. Logo, titolo, una frase, nessun altro elemento (al massimo il pulsante "Riprova").
import { el, pulsante, logoUrl } from "./componenti.js";
import { T } from "./testi.js";

// testi = {titolo:[prima, corsivo], testo?}; riprova = funzione (solo per l'errore di caricamento)
export function schermata({ testi = T.pubblica.nonDisponibile, riprova } = {}) {
  const [prima, em] = testi.titolo;
  const nodo = el("main", { class: "accesso notte" },
    el("div", { class: "accesso-dentro" },
      el("img", { class: "accesso-logo", src: logoUrl, alt: "NiTico" }),
      el("h1", {}, prima, " ", el("em", {}, em)),
      testi.testo ? el("p", {}, testi.testo) : null,
      riprova ? el("div", { class: "invio" }, pulsante(T.pubblica.nonCaricata.riprova, { onclick: riprova })) : null));
  nodo.dataset.corpo = "pagina-notte";
  return nodo;
}
