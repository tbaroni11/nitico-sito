// Accesso e iscrizione del consulente. R49: per iscriversi servono la spunta di abilitazione e quella delle condizioni d'uso.
import { D } from "./servizi.js";
import { el, riempi, campo, spunta, pulsante, messaggio, testoErrore, logoUrl, marchioApp } from "./componenti.js";
import { T } from "./testi.js";
import { telefonoValido } from "../moduli/validazione.js";
import { pulisci } from "../moduli/testo.js";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/; // controllo di forma, non una regola di dominio

export async function schermata(ctx) {
  const A = T.accesso;
  // modo: entra | iscriviti | completa (ha gia un accesso NiTico, manca il profilo NitiRent)
  let modo = ctx.stato.avvisoAccesso === "profilo_mancante" ? "completa" : "entra";
  const pannello = el("div", { class: "pannello" });
  const avvisi = el("div", { "aria-live": "polite" });

  function disegna() {
    const iscrizione = modo !== "entra", completa = modo === "completa";
    const email = !completa && campo({ etichetta: A.email, nome: "email", tipo: "email", autocomplete: "email", inputmode: "email" });
    const password = !completa && campo({ etichetta: A.password, nome: "password", tipo: "password", autocomplete: iscrizione ? "new-password" : "current-password", aiuto: iscrizione ? A.aiutoPassword : null });
    const nome = iscrizione && campo({ etichetta: A.nome, nome: "nome", autocomplete: "name", max: 80 });
    const agenzia = iscrizione && campo({ etichetta: A.agenzia, nome: "agenzia", max: 80 });
    const telefono = iscrizione && campo({ etichetta: A.telefono, nome: "telefono", tipo: "tel", autocomplete: "tel", inputmode: "tel" });
    const abil = iscrizione && spunta({ testo: A.abilitazione }); // R49
    const cond = iscrizione && spunta({ testo: A.condizioni });
    const errAbil = el("div"), errCond = el("div");
    const lette = iscrizione && el("details", { class: "condizioni" }, el("summary", {}, A.leggiCondizioni), el("p", {}, A.testoCondizioni)); // R49

    async function invia(e) {
      e.preventDefault();
      riempi(avvisi);
      const em = completa ? "" : pulisci(email.controllo.value), pw = completa ? "" : password.controllo.value;
      let ok = true;
      const sbaglia = (c, t) => { c.errore(t); ok = false; };
      if (!completa) {
        email.errore(null); password.errore(null);
        if (!EMAIL.test(em)) sbaglia(email, A.manca.email);
        if (!pw) sbaglia(password, A.manca.password);
      }
      let profilo = null;
      if (iscrizione) {
        [nome, telefono].forEach((c) => c.errore(null)); riempi(errAbil); riempi(errCond);
        const n = pulisci(nome.controllo.value);
        if (!n) sbaglia(nome, A.manca.nome);
        const tel = pulisci(telefono.controllo.value);
        if (tel && !telefonoValido(tel).ok) sbaglia(telefono, A.manca.telefono);
        if (!abil.controllo.checked) { riempi(errAbil, messaggio("err", A.manca.abilitazione)); ok = false; } // R49
        if (!cond.controllo.checked) { riempi(errCond, messaggio("err", A.manca.condizioni)); ok = false; }
        profilo = { nome: n, agenzia: pulisci(agenzia.controllo.value) || null, telefono_wa: tel || null, iva_bp: 2200, abilitazione_dichiarata: true, condizioni_accettate_il: new Date().toISOString() };
      }
      if (!ok) return;
      const r = completa ? await D.consulente.completaProfilo(profilo) : iscrizione ? await D.consulente.iscrivi({ email: em, password: pw, ...profilo }) : await D.consulente.login(em, pw);
      if (!r.ok) { riempi(avvisi, messaggio(r.errore === "conferma_email" ? "avv" : "err", testoErrore(r.errore))); return; }
      const p = completa ? r : await D.consulente.profilo();
      if (!p.ok && p.errore === "profilo_mancante") { // ha l'accesso ma non il profilo NitiRent: lo completa qui, senza rifare l'accesso
        modo = "completa"; ctx.stato.avvisoAccesso = null; riempi(avvisi); disegna(); return;
      }
      if (!p.ok) { riempi(avvisi, messaggio("err", testoErrore(p.errore))); return; }
      await ctx.entrato(completa ? r.dati : p.dati.consulente);
      ctx.naviga("#/");
    }

    const invio = pulsante(completa ? A.completaInvio : iscrizione ? A.invioIscrizione : A.invio, { tipo: "principale" });
    invio.type = "submit";
    async function protetto(e) { // niente doppi invii: il pulsante resta disattivo mentre lavora
      if (invio.disabled) { e.preventDefault(); return; }
      invio.disabled = true;
      try { await invia(e); } finally { invio.disabled = false; }
    }
    const form = el("form", { novalidate: true, onsubmit: protetto }, email, password, nome, agenzia, telefono, abil, errAbil, cond, errCond, lette, el("div", { class: "invio" }, invio));
    riempi(pannello,
      completa ? el("p", { class: "aiuto" }, A.completaIntro) : el("div", { class: "schede", role: "tablist" },
        el("button", { type: "button", role: "tab", "aria-selected": String(!iscrizione), class: "scheda-tab", onclick: () => { modo = "entra"; riempi(avvisi); disegna(); } }, A.entra),
        el("button", { type: "button", role: "tab", "aria-selected": String(iscrizione), class: "scheda-tab", onclick: () => { modo = "iscriviti"; riempi(avvisi); disegna(); } }, A.iscriviti)),
      form, completa ? pulsante(A.altraEmail, { tipo: "testuale", onclick: async () => { await D.consulente.logout(); ctx.stato.avvisoAccesso = null; modo = "entra"; disegna(); } }) : null, avvisi);
  }
  disegna();
  if (ctx.stato.avvisoAccesso && modo !== "completa") riempi(avvisi, messaggio("avv", testoErrore(ctx.stato.avvisoAccesso)));

  const nodo = el("main", { class: "accesso notte" },
    el("div", { class: "accesso-dentro" },
      el("img", { class: "accesso-logo", src: logoUrl, alt: "NiTico" }),
      el("h1", {}, A.titolo, " ", marchioApp()),
      pannello,
      el("nav", { class: "accesso-link", "aria-label": "Informazioni" }, // C9: sotto il pannello
        el("a", { href: T.piede.privacy[1], target: "_blank", rel: "noopener" }, A.linkPrivacy),
        el("a", { href: T.piede.guida[1], target: "_blank", rel: "noopener" }, A.linkGuida))));
  nodo.dataset.corpo = "pagina-notte";
  return nodo;
}
