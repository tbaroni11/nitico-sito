// Pagina del candidato (#/q/<token>), senza login, pensata prima per il telefono. Parla solo con D.pubblico (funzione aff-pubblico).
// Nessuna regola qui: costi da calcoli.js, domande e controllo dei dati da modulo-qualifica.js, informativa da informativa.js, messaggio da messaggi.js.
// MAI mostrare: quota del proprietario, soglie del consulente, dati di altri candidati (R30).
import { D } from "./servizi.js";
import { el, riempi, campo, spunta, pulsante, messaggio, riquadroCosti, sezione, piede, icona, logoUrl, testoErrore, marchioApp } from "./componenti.js";
import { T } from "./testi.js";
import { dueTempi } from "./forma.js";
import { costiIndicativi } from "../moduli/calcoli.js";
import { DOMANDE, testoDomanda2, TESTO_ANIMALI_DOMANDA, TESTO_INFORMATIVA, AVVISO_RACCONTO, validaInvio } from "../moduli/modulo-qualifica.js";
import { informativaCompleta, RIGA_BOZZA } from "../moduli/informativa.js";
import { INFORMATIVA_BOZZA } from "../moduli/config.js";
import { messaggioCandidato, linkWhatsApp } from "../moduli/messaggi.js";
import { euro } from "../moduli/formattazione.js";
import { schermata as nonDisponibile } from "./pubblica-nondisponibile.js";

// Versione del testo dell'informativa salvata con ogni richiesta (R31). Cambia quando il legale approva il testo definitivo.
const VERSIONE = INFORMATIVA_BOZZA ? "bozza-1" : "1";
const P = T.pubblica;

export async function schermata(ctx) {
  if (!/^[0-9a-f]{32,}$/.test(String(ctx.token))) return nonDisponibile({ testi: P.nonTrovata }); // indirizzo sbagliato: "non trovo", non "non piu disponibile"
  const r = await D.pubblico.leggiCasa(ctx.token);
  if (!r.ok) {
    if (r.errore === "non_disponibile") return nonDisponibile();
    // il candidato non vede mai "l'app non e collegata" (e un problema del consulente): per lui e solo "non riesco a collegarmi"
    return nonDisponibile({ testi: { titolo: P.nonCaricata.titolo, testo: testoErrore(r.errore === "non_configurato" ? "rete" : r.errore) }, riprova: () => ctx.naviga(location.hash) });
  }
  const c = r.dati;
  const cons = c.consulente || {};
  const tit = cons.titolare || {};
  const info = informativaCompleta({ titolare: { ragione: tit.ragione, indirizzo: tit.indirizzo, email: tit.email, telefono: cons.telefonoWa }, versione: VERSIONE, casa: c.nome });
  const testoReddito = testoDomanda2(c.canoneCent, c.redditoMultiplo);
  if (!info.ok || !testoReddito) return nonDisponibile({ testi: P.nonPronta }); // senza informativa (R31) o senza soglia non si raccolgono dati

  const radice = el("div");
  const conWa = !!linkWhatsApp(cons.telefonoWa, ""); // numero del consulente usabile
  const linkWa = (dati) => (conWa ? linkWhatsApp(cons.telefonoWa, messaggioCandidato({ casa: { nome: c.nome }, dati })) : null); // R47

  // ---------- apertura ----------
  const fotoUrl = (p) => { try { return D.pubblico.urlFoto(p); } catch { return ""; } };
  const foti = (Array.isArray(c.foto) ? c.foto : []).map((p, i) => ({ url: fotoUrl(p), alt: i === 0 ? P.fotoAlt(c.nome) : P.fotoAltN(c.nome, i + 1) })).filter((f) => f.url);
  const [prima, em] = dueTempi(c.nome);
  const cifre = [[P.canone, euro(c.canoneCent)], [P.contratto, c.tipoContratto]].filter(([, v]) => v);
  const apertura = el("div", { class: "apertura notte" },
    el("header", { class: "testata" }, el("img", { src: logoUrl, alt: "NiTico" }), marchioApp()),
    el("div", { class: "dentro" },
      el("div", { class: "cornice" }, foti.length ? el("img", { class: "foto", src: foti[0].url, alt: foti[0].alt }) : el("div", { class: "foto-manca", role: "img", "aria-label": P.fotoAlt(c.nome) }, el("i"))),
      el("div", { class: "ap" }, el("div", { class: "occhiello" }, P.occhiello), el("h1", {}, prima, em ? " " : "", em ? el("em", {}, em) : null),
        c.descrizione ? el("p", { class: "lead" }, c.descrizione) : null),
      cifre.length ? el("div", { class: "dati d2" }, cifre.map(([k, v]) => el("div", {}, el("small", {}, k), el("b", {}, v)))) : null));

  // ---------- 01 condizioni (riga assente se manca il dato) ----------
  const tipo = c.tipoContratto === "3+2" ? T.casa.c32 : c.tipoContratto === "4+4" ? T.casa.c44 : null;
  const righe = [
    [P.cauzione, c.cauzioneMesi > 0 ? P.mensilita(String(c.cauzioneMesi).replace(".", ",")) : null],
    [P.tipoContratto, tipo], [P.altre, c.condizioni, "lunga"],
  ].filter(([, v]) => v);
  let n = 0;
  const sezCondizioni = righe.length ? sezione(++n, P.s1, el("table", { class: "righe" }, el("tbody", {}, righe.map(([k, v, classe]) => el("tr", { class: classe || null }, el("th", { scope: "row" }, k), el("td", {}, v)))))) : null;

  // ---------- 02 costi (R14, R38-R42 dentro riquadroCosti; nessuna quota del proprietario) ----------
  let blocco = null;
  try {
    const costi = costiIndicativi({ canoneCent: c.canoneCent, utenzeCent: c.utenzeCent, cauzioneMesi: c.cauzioneMesi, commissioneBp: c.commissioneBp, ivaBp: c.ivaBp });
    blocco = riquadroCosti({ costi, mesiCauzione: c.cauzioneMesi, commissioneBp: c.commissioneBp, ivaBp: c.ivaBp });
  } catch { blocco = null; }
  const sezCosti = blocco ? sezione(++n, T.casa.costiTitolo, blocco) : null;

  // ---------- 03 domande ----------
  const risposte = {};
  const schede = {};
  const animaliTesto = campo({ etichetta: TESTO_ANIMALI_DOMANDA, nome: "animaliTesto", max: 100 });
  animaliTesto.hidden = true;
  const bottoneSn = (id, valore, testo) => el("button", { type: "button", class: risposte[id] === valore ? "sel" : null, "aria-pressed": String(risposte[id] === valore),
    onclick: () => scegli(id, valore) }, risposte[id] === valore ? icona(valore === "no" ? "x" : "spunta", 18) : null, testo);
  function disegnaScheda(i) {
    const d = DOMANDE[i], s = schede[d.id], dato = risposte[d.id] !== undefined;
    riempi(s.q, dato ? P.data(i + 1, risposte[d.id] === "si" ? P.si : risposte[d.id] === "no" ? P.no : P.assistenza) : P.domanda(i + 1));
    s.q.className = dato ? "q fatto" : "q";
    riempi(s.sn, bottoneSn(d.id, "si", P.si), bottoneSn(d.id, "no", P.no));
    if (d.tipo === "animali") {
      riempi(s.extra, el("button", { type: "button", class: `sec${risposte.animali === "assistenza" ? " sel" : ""}`, "aria-pressed": String(risposte.animali === "assistenza"), onclick: () => scegli("animali", "assistenza") },
        risposte.animali === "assistenza" ? icona("spunta", 18) : null, P.assistenza));
      animaliTesto.hidden = risposte.animali !== "si";
    }
  }
  function scegli(id, valore) {
    risposte[id] = valore;
    disegnaScheda(DOMANDE.findIndex((d) => d.id === id));
    aggiorna();
  }
  const cardDomande = DOMANDE.map((d, i) => {
    const s = { q: el("div"), sn: el("div", { class: "sn", role: "group", "aria-label": `${i + 1}. ${d.id === "reddito" ? testoReddito : d.testo}` }), extra: el("div", { class: "extra-sn" }), errore: el("div", { "aria-live": "polite" }) };
    schede[d.id] = s;
    const testo = d.id === "reddito" ? testoReddito : d.testo;
    const nodo = el("div", { class: "dom", id: `d-${d.id}` }, s.q, el("p", {}, testo), s.sn, s.extra,
      d.tipo === "animali" ? el("p", { class: "aiuto" }, P.aiutoAnimali) : null, d.tipo === "animali" ? animaliTesto : null, s.errore);
    disegnaScheda(i);
    return nodo;
  });

  // ---------- 04 dati ----------
  const f = {
    nome: campo({ etichetta: `${P.nome} *`, nome: "nome", autocomplete: "name", max: 80, oninput: () => aggiorna() }),
    telefono: campo({ etichetta: `${P.telefono} *`, nome: "telefono", tipo: "tel", autocomplete: "tel", inputmode: "tel", max: 30, oninput: () => aggiorna() }),
    persone: campo({ etichetta: `${P.persone} *`, nome: "persone", inputmode: "numeric", max: 2, oninput: () => aggiorna() }),
    personeReddito: campo({ etichetta: `${P.personeReddito} *`, nome: "personeReddito", inputmode: "numeric", max: 2, oninput: () => aggiorna() }),
    daQuando: campo({ etichetta: P.daQuando, nome: "daQuando", max: 30, aiuto: P.daQuandoAiuto, oninput: () => aggiorna() }),
    lavoro: campo({ etichetta: P.lavoro, nome: "lavoro", max: 100, oninput: () => aggiorna() }),
    racconto: campo({ etichetta: P.racconto, nome: "racconto", righe: 4, max: 500, aiuto: c.avvisoRacconto ? AVVISO_RACCONTO : null, oninput: () => aggiorna() }), // R46
  };
  const lettaInfo = spunta({ testo: TESTO_INFORMATIVA, oninput: () => aggiorna() }); // R15, R31
  const erroreInfo = el("div", { "aria-live": "polite" });
  const trappola = el("input", { type: "text", name: "sitoWeb", tabindex: "-1", autocomplete: "off" }); // anti-robot: una persona non lo vede
  const testoInformativa = el("details", { class: "condizioni" }, el("summary", {}, P.informativaLeggi),
    el("div", { class: "informativa" }, info.sezioni.map((s) => el("div", {}, el("h3", {}, s.titolo), s.testo.split("\n").map((p) => el("p", {}, p))))));
  const sezDomande = sezione(++n, P.s3, cardDomande, el("p", { class: "aiuto" }, T.avvisi.sottoDomande)); // avvertenza 6
  const sezDati = sezione(++n, P.s4, el("p", { class: "aiuto" }, P.obbligatori), ...Object.values(f), info.bozza ? el("p", { class: "aiuto" }, RIGA_BOZZA) : null, testoInformativa, lettaInfo, erroreInfo,
    conWa ? el("p", { class: "aiuto" }, T.avvisi.whatsapp) : null, // avvertenza 7
    el("div", { class: "antirobot", "aria-hidden": "true" }, trappola));

  // ---------- barra fissa ----------
  const manca = el("p", { class: "manca", "aria-live": "polite" }); // nel corpo, sopra il piede (C6)
  const seg =el("div", { class: "seg", "aria-hidden": "true" }, DOMANDE.map(() => el("i")));
  const esito = el("div", { class: "esito-barra", "aria-live": "polite" });
  const fallback = el("div");
  const erroreInvio = el("div", { class: "errore-invio" }, esito, fallback); // sopra la barra, mai dentro: la barra resta bassa
  const bottone = pulsante(conWa ? P.invia : P.inviaSenzaWa, { icona: conWa ? icona("whatsapp") : null, onclick: invia });
  const barra = el("div", { class: "barra qualifica", role: "region", "aria-label": P.invia }, seg, bottone); // solo segmenti e pulsante: 72-88 px (C6)

  function leggi() {
    const d = { nome: f.nome.controllo.value, telefono: f.telefono.controllo.value, persone: f.persone.controllo.value, personeReddito: f.personeReddito.controllo.value,
      daQuando: f.daQuando.controllo.value, lavoro: f.lavoro.controllo.value, racconto: f.racconto.controllo.value, risposte: { ...risposte }, informativaLetta: lettaInfo.controllo.checked };
    if (risposte.animali === "si") d.animaliTesto = animaliTesto.controllo.value;
    return d;
  }

  function elencoMancanti(errori) {
    const nRis = Object.keys(errori).filter((k) => k.startsWith("risposte.")).length;
    const campi = ["nome", "telefono", "persone", "personeReddito", "informativaLetta"].filter((k) => errori[k]);
    const voci = [nRis ? P.mancaRisposte(nRis) : null, ...campi.map((k) => P.mancaCampi[k])].filter(Boolean);
    if (voci.length > 3) return [nRis ? P.mancaRisposte(nRis) : null, P.mancaDati(campi.length)].filter(Boolean).join(" e "); // massimo 2 righe (C6)
    return voci.length ? voci.join(", ") : P.mancaCampi.altro;
  }

  let provato = false; // dopo il primo tentativo di invio gli errori si aggiornano mentre si scrive
  function mostraErrori(errori) {
    const msg = (k, m) => (k === "personeReddito" && /superare/.test(m) ? P.redditoOltre : m);
    for (const k of Object.keys(f)) f[k].errore(errori[k] ? msg(k, errori[k]) : null);
    animaliTesto.errore(errori.animaliTesto || null);
    for (const d of DOMANDE) riempi(schede[d.id].errore, errori[`risposte.${d.id}`] ? messaggio("err", errori[`risposte.${d.id}`]) : null);
    riempi(erroreInfo, errori.informativaLetta ? messaggio("err", errori.informativaLetta) : null);
  }

  function aggiorna() {
    const v = validaInvio(leggi());
    const nRis = Object.keys(risposte).length;
    riempi(manca, v.ok ? null : P.mancano(elencoMancanti(v.errori)));
    manca.hidden = v.ok;
    [...seg.children].forEach((i, k) => { i.className = k < nRis ? "ok" : ""; });
    riempi(bottone, v.ok && conWa ? icona("whatsapp") : null, v.ok ? (conWa ? P.invia : P.inviaSenzaWa) : nRis < 6 ? P.mancanoRisposte(6 - nRis) : P.mancanoDati); // il contatore sta nel pulsante (C6)
    bottone.classList.toggle("inattivo", !v.ok);
    bottone.setAttribute("aria-disabled", String(!v.ok));
    if (provato) mostraErrori(v.ok ? {} : v.errori);
    return v;
  }

  function conferma(datiPuliti) {
    const wa = linkWa(datiPuliti);
    const [a, b] = wa ? P.inviataWaTitolo : P.inviata; // con WhatsApp il messaggio e l'ultimo passo della candidatura
    riempi(radice, el("main", { class: "accesso notte" }, el("div", { class: "accesso-dentro" },
      el("img", { class: "accesso-logo", src: logoUrl, alt: "NiTico" }), el("h1", {}, a, " ", el("em", {}, b)),
      el("p", {}, wa ? P.inviataTesto : P.inviataSenzaWa),
      wa ? el("div", { class: "invio" }, pulsante(P.apriWa, { href: wa, esterno: true, icona: icona("whatsapp"), classe: "wa-conferma" })) : null,
      el("p", { class: "aiuto" }, wa ? P.inviataWaFine : P.inviataFine)))); // uscita chiara; il modulo non c'e piu, quindi niente doppio invio
    document.body.className = "pagina-notte";
    window.scrollTo(0, 0);
  }

  async function invia() {
    riempi(esito); riempi(fallback);
    provato = true;
    const v = aggiorna();
    if (!v.ok) {
      // attenzione sul primo che manca: prima una domanda senza risposta, poi il primo campo
      const dom = DOMANDE.find((d) => v.errori[`risposte.${d.id}`]);
      const campoMan = Object.keys(f).find((k) => v.errori[k]);
      if (dom) radice.querySelector(`#d-${dom.id}`)?.scrollIntoView?.({ block: "center" });
      else if (campoMan) { f[campoMan].controllo.focus?.(); f[campoMan].controllo.scrollIntoView?.({ block: "center" }); }
      else (radice.querySelector(".msg.err") || {}).scrollIntoView?.({ block: "center" });
      return;
    }
    const risp = await D.pubblico.invia(ctx.token, v.dati, { sitoWeb: trappola.value, informativaVersione: VERSIONE });
    if (risp.ok) return conferma(v.dati);
    if (risp.errore === "non_disponibile") { riempi(radice, nonDisponibile()); document.body.className = "pagina-notte"; return; }
    if (risp.errori) { mostraErrori(risp.errori); riempi(esito, messaggio("err", testoErrore("dati_non_validi"))); (radice.querySelector(".msg.err") || {}).scrollIntoView?.({ block: "center" }); return; }
    const wa = linkWa(v.dati); // rete assente o errore: WhatsApp resta disponibile con il messaggio pronto
    riempi(esito, messaggio("err", risp.errore === "troppe_richieste" ? testoErrore("troppe_richieste") : wa ? P.reteGiu : P.reteGiuSenzaWa));
    if (wa) riempi(fallback, pulsante(P.scriviWa, { tipo: "sec", href: wa, esterno: true, icona: icona("whatsapp"), classe: "ripeti" }));
    esito.scrollIntoView?.({ block: "center" });
  }

  const extra = foti.slice(1);
  riempi(radice, apertura, el("main", { class: "col" },
    extra.length ? el("div", { class: "miniature extra-foto" }, extra.map((x) => el("img", { class: "foto-mini", src: x.url, alt: x.alt, loading: "lazy" }))) : null,
    sezCondizioni, sezCosti, sezDomande, sezDati, erroreInvio, manca, barra, piede({ candidato: true })));
  radice.dataset.corpo = "pubblica";
  aggiorna();
  // il corpo ha sotto un margine pari all'altezza vera della barra + 16 (variabile CSS, mai 128 fisso: C6)
  const misuraBarra = () => { if (barra.isConnected) document.documentElement.style.setProperty("--barra-h", `${barra.offsetHeight}px`); };
  window.addEventListener("resize", misuraBarra);
  requestAnimationFrame(misuraBarra);
  return radice;
}
