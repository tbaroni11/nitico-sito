// Archivio candidati di una casa. Gli esiti (rombo + parola) li decide valutaCandidato(): qui solo il disegno. Mai ordinamenti o nascondimenti automatici (R7).
import { D } from "./servizi.js";
import { el, riempi, apertura, pulsante, messaggio, etichettaStato, etichettaEsito, rombo, conferma, copia, avviso, piede, testoErrore } from "./componenti.js";
import { T } from "./testi.js";
import { casaPerModuli, candidatoPerModuli, oggi } from "./forma.js";
import { valutaCandidato } from "../moduli/esiti.js";
import { cambiaStato } from "../moduli/stati.js";
import { testoRichiestaDocumenti, testoScarto, linkWhatsApp } from "../moduli/messaggi.js";
import { statoAbbonamento } from "../moduli/abbonamento.js";
import { PAGAMENTI_ATTIVI, LIMITI } from "../moduli/config.js";

const STATI_SCELTA = ["nuovo", "documenti", "visita", "scartato"]; // "scelto" solo con "Scegli inquilino" (R19b)

export async function schermata(ctx) {
  const C = T.candidati;
  const rc = await D.case.leggi(ctx.casaId);
  if (!rc.ok) return el("main", { class: "col" }, messaggio("err", testoErrore(rc.errore)));
  const rl = await D.candidati.elenca(ctx.casaId);
  if (!rl.ok) return el("main", { class: "col" }, messaggio("err", testoErrore(rl.errore)));
  let righe = rl.dati;
  const casa = casaPerModuli(rc.dati, righe);
  const sel = new Set((ctx.stato.selezionati[ctx.casaId] || []).filter((id) => righe.some((r) => r.id === id)));
  let aperto = null;
  const esito = el("div", { "aria-live": "polite" });
  const lista = el("div");
  const barra = el("div", { class: "barra azioni", hidden: true });
  const puoCreare = statoAbbonamento(ctx.consulente, oggi(), { PAGAMENTI_ATTIVI }).puoCreare;

  if (ctx.stato.avvisoSalvato) { avviso(esito, "ok", ctx.stato.avvisoSalvato); ctx.stato.avvisoSalvato = null; }

  const ricarica = (testo) => { ctx.stato.avvisoSalvato = testo; ctx.naviga(location.hash); };

  function vaiFascicolo() {
    if (!puoCreare) return avviso(esito, "err", T.fascicolo.abbonamentoScaduto);
    if (sel.size === 0) return avviso(esito, "err", T.fascicolo.scegliAlmeno);
    ctx.stato.selezionati[ctx.casaId] = [...sel];
    ctx.naviga(`#/casa/${ctx.casaId}/fascicolo`);
  }

  async function cambia(riga, nuovo) {
    if (!cambiaStato(riga.stato, nuovo).ok) return;
    const r = await D.candidati.cambiaStato(riga.id, nuovo);
    if (!r.ok) return avviso(esito, "err", testoErrore(r.errore));
    righe = righe.map((x) => (x.id === riga.id ? { ...x, stato: nuovo } : x));
    disegna();
  }

  async function cancella(riga) {
    const c = candidatoPerModuli(riga);
    if (!(await conferma(C.confCancella(c.nome)))) return; // R20
    const r = await D.candidati.cancella(riga.id);
    if (!r.ok) return avviso(esito, "err", testoErrore(r.errore));
    righe = righe.filter((x) => x.id !== riga.id); sel.delete(riga.id); if (aperto === riga.id) aperto = null;
    avviso(esito, "ok", C.cancellato); disegna();
  }

  async function scegli(riga) {
    if (!riga) return;
    const altri = righe.length - 1;
    if (!(await conferma({ ...C.confScegli(candidatoPerModuli(riga).nome, casa.nome, altri, LIMITI.giorniScelto), pericolo: false }))) return; // R19b: dice quanti
    const r = await D.candidati.scegliInquilino(ctx.casaId, riga.id);
    if (!r.ok) return avviso(esito, "err", testoErrore(r.errore));
    ctx.stato.selezionati[ctx.casaId] = [];
    ricarica(C.scelta(Number.isInteger(r.dati) ? r.dati : altri));
  }

  function messaggioPronto(titolo, testo, telefono) {
    if (!testo) return null;
    const wa = linkWhatsApp(telefono, testo);
    const msg = el("div", { "aria-live": "polite" });
    return el("div", { class: "testo-pronto" }, el("h4", {}, titolo), el("p", { class: "pronto" }, testo),
      el("div", { class: "riga-azioni" },
        pulsante(C.copia, { tipo: "sec", onclick: async () => { const ok = await copia(testo); avviso(msg, ok ? "ok" : "err", ok ? C.copiato : T.link.nonCopiato, 3000); } }),
        wa ? pulsante(C.whatsapp, { tipo: "sec", href: wa, esterno: true }) : null), msg);
  }

  function pannello(riga, c) {
    const dato = (et, v) => (v ? el("div", { class: "dato" }, el("small", {}, et), el("p", {}, v)) : null); // dato mancante = riga assente
    const animali = riga.risposte && typeof riga.risposte.animaliTesto === "string" ? riga.risposte.animaliTesto : "";
    // D3: quattro gruppi (dati, cambia stato, messaggi pronti, cancella), ognuno separato da 32 px con un filetto
    return el("div", { class: "scheda-apri" },
      el("div", { class: "gr gr-dati" },
        el("div", { class: "dato" }, el("small", {}, C.esitiTitolo), el("div", { class: "esiti-elenco" }, esiti(c))),
        dato(C.telefono, c.telefono), dato(C.daQuando, c.daQuando), dato(C.lavoro, c.lavoro), dato(C.animaliTesto, animali), dato(C.racconto, c.racconto)),
      el("div", { class: "dato gr" }, el("small", {}, C.cambiaStato),
        el("div", { class: "cambia-stato" }, STATI_SCELTA.map((s) => pulsante(C.stati[s], { tipo: "sec", classe: riga.stato === s ? "attivo" : "", aria: null,
          onclick: () => cambia(riga, s) })).map((b, i) => { b.setAttribute("aria-pressed", String(riga.stato === STATI_SCELTA[i])); b.disabled = riga.stato === "scelto"; return b; })),
        riga.stato === "scartato" ? el("p", { class: "aiuto" }, C.scartoGia) : null,
        scegliBtn(riga)), // solo qui e nella barra (C11)
      el("div", { class: "dato gr" }, el("small", {}, C.messaggi),
        el("p", { class: "aiuto" }, T.avvisi.documenti), // avvertenza 8
        messaggioPronto(C.msgDocumenti, testoRichiestaDocumenti({ casa }), c.telefono), // R22, R23
        el("p", { class: "aiuto" }, T.avvisi.scarto), // avvertenza 16
        messaggioPronto(C.msgScarto, testoScarto(), c.telefono)), // R45
      el("div", { class: "gr gr-cancella" }, pulsante(C.cancella, { tipo: "sec", pericolo: true, onclick: () => cancella(riga) })));
  }

  const esitiDi = (c) => { const v = valutaCandidato(c, casa); return [["persone", v.persone], ...Object.entries(v.domande)]; };
  const esiti = (c) => esitiDi(c).map(([id, e]) => etichettaEsito(C.esiti[id] || id, e)); // elenco con i nomi: solo nella scheda aperta
  // Riga di rombi (STILE 5): pieno = in linea, vuoto = da approfondire; le parole stanno nel riassunto e nel testo per chi non vede (aria-label).
  function rigaEsiti(c) {
    const e = esitiDi(c), si = e.filter(([, x]) => x === "ok").length;
    return el("div", { class: "riga-esiti" },
      el("span", { class: "rombi", role: "img", "aria-label": e.map(([id, x]) => `${C.esiti[id] || id}: ${x === "ok" ? C.inLinea : C.daApprofondire}`).join(", ") }, e.map(([, x]) => rombo(x === "ok" ? "rs" : "rn"))),
      el("span", { class: "riassunto" }, C.riassuntoEsiti(si, e.length - si)));
  }
  const nucleo = (c) => [Number.isInteger(c.persone) ? C.nucleoPersone(c.persone) : "", Number.isInteger(c.personeReddito) ? C.nucleoReddito(c.personeReddito) : ""].filter(Boolean).join(", ");

  function casella(riga, c, conTesto) {
    const cb = el("input", { class: "sel", type: "checkbox", checked: sel.has(riga.id), "aria-label": C.seleziona(c.nome) });
    cb.addEventListener("change", () => { if (cb.checked) sel.add(riga.id); else sel.delete(riga.id); disegna(); });
    return el("label", { class: "cand-sel" }, cb, conTesto ? el("span", {}, C.perFascicolo) : null); // sul telefono l'etichetta e visibile; nella tabella sta nell'intestazione
  }
  const apriChiudi = (riga) => pulsante(aperto === riga.id ? C.chiudi : C.apri, { tipo: "sec", onclick: () => { aperto = aperto === riga.id ? null : riga.id; disegna(); } });
  const scegliBtn = (riga) => (riga.stato !== "scartato" && riga.stato !== "scelto" && !casa.sceltoIl ? pulsante(C.scegliInquilino, { onclick: () => scegli(riga) }) : null);
  const waLink = (c, tipo = "sec") => { const l = linkWhatsApp(c.telefono, ""); return l ? pulsante(C.whatsapp, { tipo, href: l, esterno: true }) : null; };

  function disegna() {
    const cand = righe.map((r) => ({ riga: r, c: candidatoPerModuli(r) }));
    if (!cand.length) { riempi(lista, el("p", { class: "vuoto" }, C.vuoto)); barra.hidden = true; return; }
    const schede = cand.map(({ riga, c }) => el("article", { class: `cand${riga.stato === "scartato" ? " scartato" : ""}` },
      casella(riga, c, true), el("div", {}, el("h3", {}, c.nome), nucleo(c) ? el("div", { class: "nucleo" }, nucleo(c)) : null, el("div", { class: "stato-riga" }, etichettaStato(riga.stato))),
      rigaEsiti(c), el("div", { class: "azioni" }, apriChiudi(riga), waLink(c)),
      aperto === riga.id ? pannello(riga, c) : null));
    const corpo = cand.flatMap(({ riga, c }) => [
      el("tr", { class: riga.stato === "scartato" ? "scartato" : "" }, el("td", {}, casella(riga, c, false)),
        el("td", {}, el("b", {}, c.nome), nucleo(c) ? el("div", { class: "nucleo" }, nucleo(c)) : null),
        el("td", {}, rigaEsiti(c)), el("td", {}, etichettaStato(riga.stato)), el("td", {}, el("div", { class: "azioni" }, apriChiudi(riga), waLink(c, "testuale")))),
      aperto === riga.id ? el("tr", { class: "dettaglio" }, el("td", { colspan: 5 }, pannello(riga, c))) : null]);
    riempi(lista, schede, el("table", { class: "tab" }, el("thead", {}, el("tr", {}, C.colonne.map((h) => el("th", {}, h)))), el("tbody", {}, corpo)));
    // barra fissa: "N selezionati", "Scegli inquilino" solo con 1 selezionato (e casa non ancora assegnata), "Crea fascicolo"
    barra.hidden = sel.size === 0;
    riempi(barra, el("span", { class: "prog" }, el("b", {}, C.selezionati(sel.size))),
      sel.size === 1 && !casa.sceltoIl ? pulsante(C.scegli, { tipo: "sec", onclick: () => scegli(righe.find((x) => x.id === [...sel][0])) }) : null, pulsante(C.creaFascicolo, { onclick: vaiFascicolo }));
  }
  disegna();

  return el("div", {},
    apertura({ menu: ctx.menu, occhiello: C.occhiello(casa.nome, righe.length), titolo: C.titolo, em: C.titoloEm,
      figli: [el("div", { class: "riga-azioni in-apertura" }, pulsante(C.fascicolo, { tipo: "sec", onclick: vaiFascicolo }), pulsante(T.casa.occhiello, { tipo: "sec", href: `#/casa/${casa.id}` }))] }),
    el("main", { class: "col larga" }, el("div", { class: "esito-alto" }, esito),
      el("details", { class: "come-leggere" }, el("summary", {}, C.comeSiLegge),
        el("div", { class: "riquadro-aiuto" }, el("p", { class: "aiuto" }, C.aiutoElenco), el("p", { class: "aiuto" }, C.legenda), el("p", { class: "aiuto" }, C.legendaRombi), el("p", { class: "aiuto" }, T.avvisi.discriminazioni))),
      lista, piede()),
    barra);
}
