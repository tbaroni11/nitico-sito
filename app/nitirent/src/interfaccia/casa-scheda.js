// Scheda casa (nuova o da modificare). Nessuna regola qui: validaCasa() decide cosa e valido, costiIndicativi() calcola, avvisoContratto() avvisa.
import { D } from "./servizi.js";
import { el, riempi, apertura, sezione, campo, spunta, pulsante, messaggio, riquadroCosti, foto, piede, avviso, testoErrore } from "./componenti.js";
import { T } from "./testi.js";
import { casaPerModuli, centInCampo, percento, percentoInBp, oggi, dueTempi } from "./forma.js";
import { casaPredefinita, validaCasa, avvisoContratto, quotaProprietario, CLASSI_ENERGETICHE } from "../moduli/casa.js";
import { costiIndicativi } from "../moduli/calcoli.js";
import { numeroPlausibile } from "../moduli/validazione.js";
import { statoAbbonamento } from "../moduli/abbonamento.js";
import { PAGAMENTI_ATTIVI, LIMITI } from "../moduli/config.js";
import { pulisci } from "../moduli/testo.js";
import { sezioneLink, sezioneConservazione } from "./casa-link.js";

const MAX_INTERO = 2147483647; // tetto tecnico della colonna intera del database, non una regola

export async function schermata(ctx) {
  const K = T.casa;
  const { casaId, consulente } = ctx;
  let casa = null;
  if (casaId) {
    const r = await D.case.leggi(casaId);
    if (!r.ok) return el("main", { class: "col" }, messaggio("err", testoErrore(r.errore)));
    const c = await D.candidati.elenca(casaId);
    casa = casaPerModuli(r.dati, c.ok ? c.dati : []);
  } else if (!statoAbbonamento(consulente, oggi(), { PAGAMENTI_ATTIVI }).puoCreare) {
    return el("main", { class: "col" }, messaggio("avv", T.elenco.abbonamentoScaduto));
  }
  const p = casaPredefinita({ ivaBp: consulente.iva_bp }); // R1-R6, R36 (valori di partenza, poi per questa casa sola: R8)
  const v0 = casa || { cauzioneMesi: p.cauzioneMesi, commissioneBp: p.commissioneBp, ivaBp: p.ivaBp, redditoMultiplo: p.redditoMultiplo, maxPersoneReddito: p.maxPersoneReddito,
    animaliAttenzione: p.animaliAttenzione, fumoAttenzione: p.fumoAttenzione, avvisoRacconto: p.avvisoRacconto, contratto: "4+4", foto: [] };

  let fotoCasa = [...v0.foto];
  const f = {
    nome: campo({ nome: "nome", etichetta: K.nome, valore: v0.nome, max: 120 }),
    descrizione: campo({ nome: "descrizione", etichetta: K.descrizione, valore: v0.descrizione, righe: 4, max: 1000 }),
    classe: campo({ nome: "classe", etichetta: K.classe, opzioni: [["", K.classeNonIndicata], ...CLASSI_ENERGETICHE.map((x) => [x, x])], valore: v0.classeEnergetica || "" }),
    canone: campo({ nome: "canone", etichetta: K.canone, valore: centInCampo(v0.canoneCent), inputmode: "decimal" }),
    cauzione: campo({ nome: "cauzione", etichetta: K.cauzione, valore: v0.cauzioneMesi, inputmode: "numeric", aiuto: K.cauzioneAiuto }), // R35
    contratto: campo({ nome: "contratto", etichetta: K.contratto, opzioni: [["4+4", K.c44], ["3+2", K.c32]], valore: v0.contratto || "4+4" }),
    utenze: campo({ nome: "utenze", etichetta: K.utenze, valore: centInCampo(v0.utenzeCent), inputmode: "decimal" }),
    conguaglio: campo({ nome: "conguaglio", etichetta: K.conguaglio, valore: v0.conguaglioMesi || "", inputmode: "numeric" }),
    commissione: campo({ nome: "commissione", etichetta: K.commissione, valore: percento(v0.commissioneBp), inputmode: "decimal", aiuto: T.avvisi.compenso }),
    iva: campo({ nome: "iva", etichetta: K.iva, opzioni: [["2200", K.iva22], ["0", K.iva0]], valore: String(v0.ivaBp), aiuto: T.avvisi.iva }), // R36, avvertenza 18
    reddito: campo({ nome: "reddito", etichetta: K.redditoMultiplo, valore: v0.redditoMultiplo, inputmode: "numeric" }),
    persone: campo({ nome: "persone", etichetta: K.maxPersone, valore: v0.maxPersoneReddito, inputmode: "numeric" }),
    animali: spunta({ testo: K.animali, valore: v0.animaliAttenzione !== false }),
    fumo: spunta({ testo: K.fumo, valore: v0.fumoAttenzione !== false }),
    racconto: spunta({ testo: K.avvisoRacconto, valore: v0.avvisoRacconto !== false }), // R46
    condizioni: campo({ nome: "condizioni", etichetta: K.condizioniLibere, valore: v0.condizioni, righe: 3, max: 600 }),
  };
  const contrattoAvviso = el("div", { class: "avviso-contratto", "aria-live": "polite" });
  const anteprima = el("div", { "aria-live": "polite" });
  const esito = el("div", { "aria-live": "polite" });
  const fotoBox = el("div", { class: "foto-box" });
  const fotoMsg = el("div", { "aria-live": "polite" });

  const valori = () => ({
    nome: f.nome.controllo.value, classeEnergetica: f.classe.controllo.value, canone: f.canone.controllo.value, utenze: f.utenze.controllo.value, cauzioneMesi: f.cauzione.controllo.value,
    ivaBp: f.iva.controllo.value, commissioneBp: percentoInBp(f.commissione.controllo.value), contratto: f.contratto.controllo.value,
    animaliAttenzione: f.animali.controllo.checked, fumoAttenzione: f.fumo.controllo.checked, avvisoRacconto: f.racconto.controllo.checked, foto: fotoCasa,
  });

  // Aggiorna avviso contratto, errore cauzione e anteprima costi a ogni modifica.
  function aggiorna() {
    const val = valori();
    const t = avvisoContratto(val.contratto); // R37: solo un avviso
    riempi(contrattoAvviso, t ? messaggio("avv", t) : null);
    const v = validaCasa({ ...val, nome: val.nome || "anteprima" });
    f.cauzione.errore(pulisci(val.cauzioneMesi) && v.errori && v.errori.cauzioneMesi ? v.errori.cauzioneMesi : null);
    let blocco = null;
    if (v.ok) {
      try { blocco = riquadroCosti({ costi: costiIndicativi(v.dati), mesiCauzione: v.dati.cauzioneMesi, commissioneBp: v.dati.commissioneBp, ivaBp: v.dati.ivaBp, quota: quotaProprietario(v.dati) }); } catch { blocco = null; }
    }
    riempi(anteprima, blocco || el("p", { class: "aiuto" }, K.anteprimaAssente));
  }
  for (const k of ["canone", "cauzione", "contratto", "utenze", "commissione", "iva", "nome"]) f[k].controllo.addEventListener("input", aggiorna);

  function disegnaFoto() {
    riempi(fotoBox, el("div", { class: "miniature" }, fotoCasa.map((perc, i) => el("div", { class: "miniatura" }, foto(perc, `${K.foto} ${i + 1}`, "foto-mini"),
      pulsante(K.togli, { tipo: "sec", onclick: () => { fotoCasa = fotoCasa.filter((_, j) => j !== i); disegnaFoto(); aggiorna(); } })))));
  }
  const scegli = el("input", { type: "file", accept: "image/*", multiple: true, class: "file", "aria-label": K.aggiungiFoto });
  scegli.addEventListener("change", async () => {
    riempi(fotoMsg);
    const files = [...scegli.files];
    scegli.value = "";
    for (const file of files) {
      if (fotoCasa.length >= LIMITI.maxFoto) { riempi(fotoMsg, messaggio("avv", K.fotoMax)); break; }
      riempi(fotoMsg, messaggio("avv", K.fotoCarico));
      const r = await D.case.caricaFoto(file);
      if (!r.ok) { riempi(fotoMsg, messaggio("err", testoErrore(r.errore))); break; }
      fotoCasa.push(r.dati.percorso); riempi(fotoMsg); disegnaFoto();
    }
  });

  async function salva() {
    const val = valori();
    const v = validaCasa(val);
    const mappa = { nome: f.nome, classeEnergetica: f.classe, canone: f.canone, utenze: f.utenze, cauzioneMesi: f.cauzione, ivaBp: f.iva, commissioneBp: f.commissione, contratto: f.contratto };
    for (const x of Object.values(f)) if (x.errore) x.errore(null);
    let errore = false;
    for (const [k, t] of Object.entries(v.errori || {})) { if (mappa[k]) mappa[k].errore(t); else riempi(fotoMsg, messaggio("err", t)); errore = true; }
    const mult = numeroPlausibile(f.reddito.controllo.value, 1, MAX_INTERO), pers = numeroPlausibile(f.persone.controllo.value, 1, MAX_INTERO); // il database chiede solo > 0
    if (!mult.ok) { f.reddito.errore(K.numeroNonValido); errore = true; }
    if (!pers.ok) { f.persone.errore(K.numeroNonValido); errore = true; }
    const cong = pulisci(f.conguaglio.controllo.value);
    const congN = cong ? numeroPlausibile(cong, 1, MAX_INTERO) : { ok: true, valore: null };
    if (!congN.ok) { f.conguaglio.errore(K.numeroNonValido); errore = true; }
    if (errore || !v.ok) { avviso(esito, "err", K.salvaErrori); const primo = document.querySelector(".campo.err input, .campo.err textarea, .campo.err select"); if (primo) primo.focus(); return; }
    const d = v.dati;
    const r = await D.case.salva({
      nome: d.nome, descrizione: pulisci(f.descrizione.controllo.value) || null, foto: d.foto, canone_cent: d.canoneCent, tipo_contratto: d.contratto || "4+4",
      utenze_cent: d.utenzeCent || null, conguaglio_mesi: congN.valore, cauzione_mesi: d.cauzioneMesi, commissione_bp: d.commissioneBp, iva_bp: d.ivaBp,
      reddito_multiplo: mult.valore, max_persone_reddito: pers.valore, animali_attenzione: d.animaliAttenzione, fumo_attenzione: d.fumoAttenzione,
      condizioni: pulisci(f.condizioni.controllo.value) || null, avviso_racconto: d.avvisoRacconto, classe_energetica: d.classeEnergetica || null,
    }, casaId);
    if (!r.ok) return avviso(esito, "err", testoErrore(r.errore));
    ctx.stato.avvisoSalvato = K.salvata;
    ctx.naviga(`#/casa/${r.dati.id}`);
  }

  async function ricarica(testo) { ctx.stato.avvisoSalvato = testo; ctx.naviga(location.hash); }
  if (ctx.stato.avvisoSalvato) { avviso(esito, "ok", ctx.stato.avvisoSalvato); ctx.stato.avvisoSalvato = null; }

  disegnaFoto(); aggiorna();
  let n = 2;
  const link = casa ? sezioneLink(n + 1, casa) : null;
  if (link) n++;
  const conserva = casa ? sezioneConservazione(n + 1, casa, ricarica) : null;
  if (conserva) n++;
  const pill = !casa ? null : casa.sceltoIl ? K.pillAssegnata : casa.attiva ? K.pillAttiva : K.pillSpenta;
  const titolo = casa ? casa.nome : K.nuovaTitolo;

  return el("div", {},
    apertura({ menu: ctx.menu, occhiello: casa ? K.occhiello : K.nuovaOcchiello, titolo: casa ? dueTempi(titolo)[0] : K.nuovaTitolo, em: casa ? dueTempi(titolo)[1] : K.nuovaTitoloEm, pill,
      figli: casa ? [pulsante(T.candidati.titolo + " " + T.candidati.titoloEm, { tipo: "sec", href: `#/casa/${casa.id}/candidati`, classe: "in-apertura" })] : [] }),
    el("main", { class: "col larga" }, el("div", { class: "due" },
      el("div", {},
        sezione(1, K.s1, messaggio("avv", T.avvisi.anteprimaSocial), f.nome, f.descrizione, f.classe, el("div", { class: "gruppo" }, el("span", { class: "etichetta" }, K.foto), fotoBox, el("label", { class: "sec file-btn" }, scegli, K.aggiungiFoto), fotoMsg)),
        sezione(2, K.s2, el("p", { class: "aiuto" }, K.predefiniti), f.canone, f.cauzione, f.contratto, contrattoAvviso, f.utenze, f.conguaglio, f.commissione, f.iva, f.reddito, f.persone, f.animali, f.fumo, f.racconto, f.condizioni),
        link, conserva),
      el("aside", { class: "lato" }, sezione(null, K.costiTitolo, anteprima)) /* senza numero: sta accanto a 01 (C22) */),
      piede()),
    el("div", { class: "barra azioni" }, el("div", { class: "esito-barra" }, esito), pulsante(K.salva, { onclick: salva })));
}
