// Elenco delle case. Banner di avviso cancellazione entro 7 giorni (R21): date e testi dai moduli, qui solo il disegno.
import { D } from "./servizi.js";
import { el, apertura, cornice, pulsante, messaggio, icona, rombo, piede, testoErrore } from "./componenti.js";
import { T } from "./testi.js";
import { casaPerModuli, oggi } from "./forma.js";
import { inScadenza, testoAvvisoScadenza, scadenzaScelto, dataIt } from "../moduli/conservazione.js";
import { statoAbbonamento } from "../moduli/abbonamento.js";
import { PAGAMENTI_ATTIVI } from "../moduli/config.js";
import { euro } from "../moduli/formattazione.js";

export async function schermata(ctx) {
  const E = T.elenco;
  const r = await D.case.elenca();
  if (!r.ok) return el("main", { class: "col" }, messaggio("err", testoErrore(r.errore)));
  // candidati di ogni casa: servono per la data dell'ultima candidatura (R19c) e per i conteggi
  const righe = await Promise.all(r.dati.map(async (c) => {
    const cand = await D.candidati.elenca(c.id);
    return { riga: c, cand: cand.ok ? cand.dati : [] };
  }));
  const case_ = righe.map(({ riga, cand }) => ({ ...casaPerModuli(riga, cand), nuovi: cand.filter((x) => x.stato === "nuovo").length }));
  const scadenze = inScadenza(case_, oggi()); // R21
  const puoCreare = statoAbbonamento(ctx.consulente, oggi(), { PAGAMENTI_ATTIVI }).puoCreare;

  const banner = scadenze.map((v) => el("div", { class: "banner" },
    el("p", { class: "msg avv", style: "margin:0" }, rombo(), el("span", {}, testoAvvisoScadenza(v))),
    v.tipo === "casa" ? pulsante(E.proroga, { tipo: "sec", onclick: () => { ctx.stato.vaiA = "conservazione"; ctx.naviga(`#/casa/${v.casaId}`); } }) : null));

  const scheda = (c) => {
    const dd = [c.canoneCent ? euro(c.canoneCent).replace(",00 €", " €") : "", c.contratto].filter(Boolean).join(" · ");
    const stato = c.sceltoIl ? el("span", { class: "stato s-scelto" }, rombo(), E.scelto)
      : c.nuovi ? el("span", { class: "stato s-nuovo" }, rombo(), E.nuovi(c.nuovi))
      : el("span", { class: `stato ${c.attiva ? "s-visita" : "s-scartato"}` }, rombo(), c.nCandidati ? E.candidati(c.nCandidati) : c.attiva ? E.nessunCandidato : E.linkSpento);
    const pill = c.sceltoIl ? E.pillAssegnata : c.nuovi ? E.pillNuovi(c.nuovi) : null;
    return el("a", { class: "casa", href: `#/casa/${c.id}/candidati` }, cornice(c.foto[0], c.nome, pill),
      el("div", { class: "dentro" }, el("h3", {}, c.nome), icona("chevron"), dd ? el("span", { class: "dd" }, dd) : null, stato,
        c.sceltoIl ? el("span", { class: "stato-data" }, T.conservazione.scelto(dataIt(scadenzaScelto(c.sceltoIl)))) : null)); // la data in una riga a parte (C7)
  };

  const nuova = puoCreare ? pulsante(E.nuova, { href: "#/casa/nuova", classe: "nuova" }) : messaggio("avv", E.abbonamentoScaduto);
  const vuoto = case_.length === 0;
  return el("div", {},
    apertura({ menu: ctx.menu, occhiello: vuoto ? E.occhielloVuoto : E.occhiello(case_.length, case_.reduce((n, c) => n + c.nuovi, 0)), titolo: E.titolo, em: E.titoloEm, figli: vuoto ? [] : [nuova] }),
    banner,
    el("main", { class: "col larga" },
      vuoto ? el("div", { class: "vuoto" }, el("p", {}, E.vuoto), nuova) : el("div", { class: "griglia" }, case_.map(scheda)),
      piede()));
}
