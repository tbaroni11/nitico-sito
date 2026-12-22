// Sezioni "Il link" (link, QR, testi pronti) e "La conservazione" (scadenza e proroga con motivo) della scheda casa.
import { D, provaAmmessa } from "./servizi.js";
import { el, riempi, sezione, campo, pulsante, copia, avviso, messaggio, testoErrore } from "./componenti.js";
import { T } from "./testi.js";
import { linkPubblico, linkCondivisione, linkWhatsAppCondivisione, linkFacebook, testoPrimaRisposta, testoSocial } from "../moduli/messaggi.js";
import { scadenzaCasa, scadenzaScelto, prorogaValida, dataIt } from "../moduli/conservazione.js";

// Indirizzo della pagina, senza #... e senza index.html: es. https://nitico.it/app/nitirent
const base = () => location.href.split("#")[0].split("?")[0].replace(/index\.html$/, "").replace(/\/+$/, "");

// Libreria QR: script classico caricato solo quando serve (src/vendor/qrcode.js, qrcode-generator 1.4.4).
function caricaQr() {
  if (self.qrcode) return Promise.resolve();
  return new Promise((ok, ko) => {
    const s = document.createElement("script");
    s.src = new URL("../vendor/qrcode.js", import.meta.url).href; s.onload = ok; s.onerror = () => ko(new Error("qr"));
    document.head.append(s);
  });
}

async function disegnaQr(contenitore, link) {
  try {
    await caricaQr();
    const q = self.qrcode(0, "M"); q.addData(link); q.make();
    contenitore.innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); // SVG fatto dalla libreria dal solo link; niente testo dell'utente
    const svg = contenitore.querySelector("svg");
    if (svg) { svg.setAttribute("role", "img"); svg.setAttribute("aria-label", T.link.qrAlt); svg.removeAttribute("width"); svg.removeAttribute("height"); }
  } catch { riempi(contenitore); } // senza QR resta il link: la sezione QR sparisce
}

function bloccoTesto(titolo, testo, avvisoTesto) {
  if (!testo) return null; // testo non costruibile = scheda assente
  const esito = el("div", { "aria-live": "polite" });
  return el("div", { class: "testo-pronto" }, el("h3", {}, titolo), avvisoTesto ? messaggio("avv", avvisoTesto) : null, el("p", { class: "pronto" }, testo),
    pulsante(T.link.copiaTesto, { tipo: "sec", onclick: async () => { const ok = await copia(testo); avviso(esito, ok ? "ok" : "err", ok ? T.link.copiato : T.link.nonCopiato, 3000); } }), esito);
}

// Blocco "Condividi": link con anteprima (foto e prezzo) per WhatsApp e social. Senza link di condivisione il blocco sparisce.
function bloccoCondividi(casa) {
  let url;
  try { url = linkCondivisione(casa.token, base()); } catch { return null; }
  const testo = testoSocial({ casa, link: url });
  const esterno = (t, href) => { if (!href) return null; const a = pulisci2(pulsante(t, { tipo: "sec", href, esterno: true, classe: "condividi" })); return a; };
  const esito = el("div", { "aria-live": "polite" });
  const altro = typeof navigator.share === "function"
    ? pulsante(T.link.altro, { tipo: "sec", classe: "condividi", onclick: async () => { try { await navigator.share({ title: casa.nome, text: testo ? testo.split(url)[0].trim() : "", url }); } catch { /* annullato dall'utente */ } } })
    : null;
  return el("div", { class: "condividi-blocco" }, el("h3", { class: "sotto-titolo" }, T.link.condividi),
    el("div", { class: "condividi-righe" },
      esterno(T.link.whatsapp, linkWhatsAppCondivisione(testo || casa.nome || "", url)),
      esterno(T.link.facebook, linkFacebook(url)),
      altro,
      pulsante(T.link.copiaCondivisione, { tipo: "sec", classe: "condividi", onclick: async () => { const ok = await copia(url); avviso(esito, ok ? "ok" : "err", ok ? T.link.copiato : T.link.nonCopiato, 3000); } })),
    esito, el("p", { class: "aiuto" }, T.link.aiutoSocial));
}
const pulisci2 = (a) => { a.setAttribute("rel", "noopener noreferrer"); return a; }; // anche noreferrer: il sito di destinazione non vede da dove arrivi

// casa = casa dei moduli (con token). Senza token (casa nuova) la sezione non si crea.
export function sezioneLink(numero, casa) {
  if (!casa || !casa.token) return null;
  let link;
  try { link = linkPubblico(base(), casa.token); } catch { return null; }
  if (provaAmmessa()) link = link.replace("/#/q/", "/?prova=1#/q/"); // solo localhost: il link aperto in un'altra scheda resta in prova
  const campoLink = campo({ etichetta: T.link.etichetta, valore: link, solaLettura: true });
  const esito = el("div", { "aria-live": "polite" });
  const qr = el("div", { class: "qr" });
  disegnaQr(qr, link);
  return sezione(numero, T.casa.s3,
    casa.attiva ? null : messaggio("avv", T.link.spento),
    campoLink,
    el("div", { class: "riga-azioni" }, pulsante(T.link.copia, { tipo: "sec", onclick: async () => { const ok = await copia(link); avviso(esito, ok ? "ok" : "err", ok ? T.link.copiato : T.link.nonCopiato, 3000); } })), esito,
    qr,
    bloccoCondividi(casa),
    el("h3", { class: "sotto-titolo" }, T.link.testiTitolo),
    bloccoTesto(T.link.primaRisposta, testoPrimaRisposta({ casa, link })),
    bloccoTesto(T.link.social, testoSocial({ casa, link }), casa.classeEnergetica ? null : T.link.manca)); // l'avviso sta sopra il testo e il pulsante Copia
}

// Scadenza dei dati (R19, R19c) e proroga con motivo (max 12 mesi: lo controlla prorogaValida e, di nuovo, la funzione SQL).
export function sezioneConservazione(numero, casa, ricarica) {
  const scadenza = casa.sceltoIl ? scadenzaSceltoSicura(casa.sceltoIl) : casa.ultimaCandidatura ? scadenzaCasa({ ultimaCandidatura: casa.ultimaCandidatura, primaCandidatura: casa.primaCandidatura, prorogaFino: casa.prorogaFino }) : null; // R19c: prima data di cancellazione
  if (!scadenza) return null; // nessun candidato = nessuna scadenza = sezione assente
  const C = T.conservazione;
  const frase = casa.sceltoIl ? C.scelto(dataIt(scadenza)) : C.casa(dataIt(scadenza));
  if (casa.sceltoIl) return el("div", { id: "conservazione" }, sezione(numero, T.casa.s4, messaggio("avv", frase)));
  const data = campo({ etichetta: C.nuovaData, tipo: "date" });
  const motivo = campo({ etichetta: C.motivo, righe: 3, max: 200 });
  const esito = el("div", { "aria-live": "polite" });
  const proroga = async () => {
    data.errore(null); motivo.errore(null);
    if (!data.controllo.value) return data.errore(C.scriviData);
    const v = prorogaValida({ ultimaCandidatura: casa.ultimaCandidatura, primaCandidatura: casa.primaCandidatura, scadenzaAttuale: scadenzaCasa({ ultimaCandidatura: casa.ultimaCandidatura, prorogaFino: casa.prorogaFino }), nuovaData: data.controllo.value, motivo: motivo.controllo.value, sceltoIl: casa.sceltoIl });
    if (!v.ok) return /motivo/i.test(v.errore) ? motivo.errore(v.errore) : data.errore(v.errore);
    const r = await D.case.proroga(casa.id, v.scadenza, v.motivo);
    if (!r.ok) return avviso(esito, "err", testoErrore(r.errore));
    await ricarica(C.prorogata(dataIt(v.scadenza)));
  };
  return el("div", { id: "conservazione" }, sezione(numero, T.casa.s4, messaggio("avv", frase), el("p", { class: "aiuto" }, C.aiuto), data, motivo,
    el("div", { class: "riga-azioni" }, pulsante(C.proroga, { tipo: "sec", onclick: proroga })), esito));
}

function scadenzaSceltoSicura(d) { try { return scadenzaScelto(d); } catch { return null; } }
