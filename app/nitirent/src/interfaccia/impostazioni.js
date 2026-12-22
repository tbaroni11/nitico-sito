// Impostazioni del consulente: dati del titolare (informativa), IVA predefinita, abbonamento, anteprima dell'informativa.
import { D } from "./servizi.js";
import { el, riempi, apertura, sezione, campo, pulsante, piede, avviso, conferma, testoErrore } from "./componenti.js";
import { T } from "./testi.js";
import { telefonoValido } from "../moduli/validazione.js";
import { pulisci } from "../moduli/testo.js";
import { statoAbbonamento } from "../moduli/abbonamento.js";
import { informativaCompleta } from "../moduli/informativa.js";
import { PAGAMENTI_ATTIVI } from "../moduli/config.js";
import { oggi } from "./forma.js";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function schermata(ctx) {
  const I = T.impostazioni;
  const c = ctx.consulente;
  const f = {
    nome: campo({ etichetta: I.nome, valore: c.nome, max: 80, autocomplete: "name" }),
    agenzia: campo({ etichetta: I.agenzia, valore: c.agenzia, max: 80 }),
    telefono: campo({ etichetta: I.telefono, valore: c.telefono_wa, tipo: "tel", inputmode: "tel" }),
    ragione: campo({ etichetta: I.ragione, valore: c.titolare_ragione, max: 120 }),
    indirizzo: campo({ etichetta: I.indirizzo, valore: c.titolare_indirizzo, max: 160 }),
    email: campo({ etichetta: I.email, valore: c.titolare_email, tipo: "email", inputmode: "email", max: 120 }),
    iva: campo({ etichetta: I.iva, opzioni: [["2200", I.iva22], ["0", I.iva0]], valore: String(c.iva_bp), aiuto: `${I.ivaAiuto} ${T.avvisi.iva}` }), // R36, avvertenza 18
  };
  const esito = el("div", { "aria-live": "polite" });
  const testoInfo = el("div");

  function anteprimaInformativa() {
    const r = informativaCompleta({ titolare: { ragione: pulisci(f.ragione.controllo.value), indirizzo: pulisci(f.indirizzo.controllo.value), email: pulisci(f.email.controllo.value), telefono: pulisci(f.telefono.controllo.value) }, versione: "anteprima" });
    riempi(testoInfo, r.ok
      ? el("div", { class: "informativa" }, r.bozza ? el("p", { class: "aiuto" }, r.testo.split("\n")[0]) : null, r.sezioni.map((s) => el("div", {}, el("h3", {}, s.titolo), s.testo.split("\n").map((p) => el("p", {}, p)))))
      : el("p", { class: "aiuto" }, r.errore));
  }

  async function salva() {
    let ok = true;
    for (const x of Object.values(f)) x.errore(null);
    const nome = pulisci(f.nome.controllo.value);
    if (!nome) { f.nome.errore(T.accesso.manca.nome); ok = false; }
    const tel = pulisci(f.telefono.controllo.value);
    if (tel && !telefonoValido(tel).ok) { f.telefono.errore(T.accesso.manca.telefono); ok = false; }
    const em = pulisci(f.email.controllo.value);
    if (em && !EMAIL.test(em)) { f.email.errore(I.emailNonValida); ok = false; }
    if (!ok) return;
    const r = await D.consulente.salvaImpostazioni({
      nome, agenzia: pulisci(f.agenzia.controllo.value) || null, telefono_wa: tel || null,
      titolare_ragione: pulisci(f.ragione.controllo.value) || null, titolare_indirizzo: pulisci(f.indirizzo.controllo.value) || null,
      titolare_email: em || null, iva_bp: Number(f.iva.controllo.value),
    });
    if (!r.ok) return avviso(esito, "err", testoErrore(r.errore));
    Object.assign(ctx.consulente, r.dati); // stato condiviso: si modifica sul posto
    anteprimaInformativa();
    avviso(esito, "ok", I.salvato);
  }

  // Diritto di cancellazione del consulente: cancella i dati NitiRent (non l'accesso condiviso con le altre app), poi esce.
  async function cancellaAccount() {
    const C = I.confCancellaAccount;
    if (!(await conferma({ titolo: C.titolo, frase: C.frase, si: C.si }))) return;
    const r = await D.consulente.cancellaAccount();
    if (!r.ok) return avviso(esito, "err", testoErrore(r.errore));
    ctx.stato.avvisoAccesso = "account_cancellato"; // lo mostra la schermata di accesso
    await ctx.esci();
  }

  const abb = statoAbbonamento(c, oggi(), { PAGAMENTI_ATTIVI });
  const bottone = el("button", { type: "button", class: "testuale", "aria-expanded": "false" }, I.mostra);
  testoInfo.hidden = true;
  bottone.addEventListener("click", () => {
    testoInfo.hidden = !testoInfo.hidden;
    bottone.textContent = testoInfo.hidden ? I.mostra : I.nascondi;
    bottone.setAttribute("aria-expanded", String(!testoInfo.hidden));
  });
  anteprimaInformativa();

  return el("div", {},
    apertura({ menu: ctx.menu, occhiello: I.occhiello, titolo: I.titolo, em: I.titoloEm }),
    el("main", { class: "col larga" },
      sezione(1, I.s1, el("p", { class: "aiuto" }, I.s1Aiuto), f.nome, f.agenzia, f.telefono, f.ragione, f.indirizzo, f.email),
      sezione(2, I.s2, f.iva),
      sezione(3, I.s3, el("p", { class: "aiuto" }, abb.puoCreare ? I.abbProva : I.abbAltro)),
      sezione(4, I.s4, el("p", { class: "aiuto" }, I.informativaAiuto), bottone, testoInfo),
      sezione(5, I.s5, el("p", { class: "aiuto" }, I.accountAiuto), el("div", { class: "riga-azioni" }, pulsante(I.cancellaAccount, { tipo: "sec", pericolo: true, onclick: cancellaAccount }))),
      piede()),
    el("div", { class: "barra azioni" }, el("div", { class: "esito-barra" }, esito), pulsante(I.salva, { onclick: salva })));
}
