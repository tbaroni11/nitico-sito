// Pagina di stampa del fascicolo per il proprietario (R24-R27, R48). Il contenuto viene SOLO da costruisciFascicolo(): niente telefoni ne contatti.
// Il PDF si salva dal browser (Stampa > Salva come PDF). Nel PDF nessuna emoji: gli esiti sono rombi disegnati + parola (STILE 5, TEMPLATE 3).
import { D } from "./servizi.js";
import { el, riempi, foto, logoUrl, pulsante, messaggio, testoErrore } from "./componenti.js";
import { T } from "./testi.js";
import { casaPerModuli, candidatoPerModuli, oggi, dueTempi } from "./forma.js";
import { costruisciFascicolo, avvisoNumeriNelTesto } from "../moduli/fascicolo.js";

const IN_LINEA = "✅"; // simbolo del modello: qui diventa un rombo pieno; ogni altro valore = rombo vuoto

const esitoNodo = (s) => [el("i", { class: `r${s === IN_LINEA ? "" : " v"}` }), s === IN_LINEA ? T.candidati.inLinea : T.candidati.daApprofondire];
const piuAttenzione = (simboli) => simboli.some((s) => s !== IN_LINEA);

// Misure del foglio (TEMPLATE 3): corpo delle pagine interne da y 104 a 1027; piede da 1087; sintesi di copertina entro 1051 (piede - 36 di respiro).
const LIMITE_SINTESI = 1051;

// Aggiunge un blocco in fondo al corpo di una pagina solo se ci sta (misura vera, non stima): altrimenti lo toglie e dice false.
function provaAggiungi(corpo, nodo) {
  corpo.append(nodo);
  if (corpo.scrollHeight <= corpo.clientHeight + 1) return true;
  nodo.remove();
  return false;
}

// D1: foto + velo cotti in un unico JPEG opaco 794x592 (disegnato a 2x). I gradienti trasparenti sopra la foto, nel PDF, in pdf.js diventano rosa.
// Velo: alfa 0 a y 266, 1 a y 592, colore notte rgb(11,22,49). Se la foto non si legge (rete, permessi) torna null: resta la foto semplice, senza velo.
async function copertinaCotta(percorso) {
  try {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = await D.urlFoto(percorso);
    await img.decode();
    const c = document.createElement("canvas");
    c.width = 1588; c.height = 1184;
    const g = c.getContext("2d");
    g.scale(2, 2);
    g.fillStyle = "rgb(11,22,49)"; g.fillRect(0, 0, 794, 592);
    const k = Math.max(794 / img.naturalWidth, 592 / img.naturalHeight); // come object-fit: cover
    const w = img.naturalWidth * k, h = img.naturalHeight * k;
    g.drawImage(img, (794 - w) / 2, (592 - h) / 2, w, h);
    const velo = g.createLinearGradient(0, 266, 0, 592);
    velo.addColorStop(0, "rgba(11,22,49,0)"); velo.addColorStop(1, "rgba(11,22,49,1)");
    g.fillStyle = velo; g.fillRect(0, 0, 794, 592);
    const blob = await new Promise((ok) => c.toBlob(ok, "image/jpeg", 0.9));
    return blob ? URL.createObjectURL(blob) : null;
  } catch { return null; }
}

// Le pagine si misurano fuori schermo (host) e poi si spostano nella pagina vera. async: aspetta i caratteri.
async function creaDocumento(m, casa) {
  try { await document.fonts.ready; } catch { /* si misura comunque */ }
  const cotta = casa.foto[0] ? await copertinaCotta(casa.foto[0]) : null;
  const host = el("div", { class: "fasc fasc-misura" });
  document.body.append(host);
  try { return impagina(m, casa, host, cotta); } finally { host.remove(); }
}

function impagina(m, casa, host, cotta) {
  const F = T.fascicolo;
  const studio = m.copertina.agenzia || m.copertina.consulente || "";
  const piedeSx = [m.copertina.consulente, m.copertina.agenzia].filter(Boolean).join(" · ");
  const pagine = [];
  const tes = (dx) => el("div", { class: "tes et" }, studio ? el("b", {}, studio) : el("span"), el("span", {}, dx));
  const nuova = (chiara, nodo) => { host.append(nodo); pagine.push({ chiara, nodo }); return nodo; };
  const interna = (dx, ...corpo) => nuova(true, el("section", { class: "pagina interna" }, tes(dx), el("div", { class: "corpo" }, corpo)));
  const legenda = (classe) => el("div", { class: `blocco legenda-blocco ${classe || ""}` }, el("small", { class: "et oc" }, F.comeLeggere),
    el("div", { class: "legenda" }, el("div", {}, el("b", {}, esitoNodo(IN_LINEA)), F.inLineaSpiega), el("div", {}, el("b", {}, esitoNodo("x")), F.daApprofondireSpiega)));

  // 1 - copertina. La sintesi si decide misurando (C4): prima normale, poi stretta; se non ci sta, al suo posto "Come leggere gli esiti".
  const sintesi = (stretta) => el("table", { class: `sint${stretta ? " stretta" : ""}` }, el("thead", {}, el("tr", {}, el("th", {}, F.sintesi), el("th", {}, F.nucleo), el("th", {}, F.esito))),
    el("tbody", {}, m.schede.map((s, i) => {
      const simboli = m.tabella.righe[i].slice(2);
      return el("tr", {}, el("td", {}, el("span", { class: "nm" }, s.nome)), el("td", {}, Number.isInteger(s.persone) ? T.candidati.nucleoPersone(s.persone) : ""), el("td", {}, esitoNodo(piuAttenzione(simboli) ? "x" : IN_LINEA)));
    })));
  const cifre = [[F.cifre.canone, m.copertina.canone], [F.cifre.candidati, F.nCandidati(m.schede.length)], [F.cifre.contratto, casa.contratto]].filter(([, v]) => v);
  const [a, b] = dueTempi(m.copertina.casa);
  const corpoCop = el("div", { class: "corpo" }, el("div", { class: "oc et" }, F.coperOcchiello(m.copertina.data)), el("h1", {}, a, b ? " " : "", b ? el("em", {}, b) : null),
    cifre.length ? el("div", { class: "cifre" }, cifre.map(([k, v]) => el("div", {}, el("small", {}, k), el("b", {}, v)))) : null);
  const copertina = nuova(false, el("section", { class: "pagina copertina" },
    cotta ? el("img", { class: "ft", src: cotta, alt: "" }) : casa.foto[0] ? foto(casa.foto[0], "", "ft") : el("div", { class: "ft ft-manca" }, el("i")), tes(F.riservato), corpoCop));
  const sotto = (nodo) => nodo.getBoundingClientRect().bottom - copertina.getBoundingClientRect().top;
  let legendaInCopertina = true;
  if (m.schede.length <= 6) {
    for (const stretta of [false, true]) {
      const s = sintesi(stretta);
      corpoCop.append(s);
      if (sotto(s) <= LIMITE_SINTESI) { legendaInCopertina = false; break; }
      s.remove();
    }
  }
  if (legendaInCopertina) corpoCop.append(legenda("su-notte"));

  // 2 - confronto: righe = criteri, colonne = candidati (massimo 4 per tabella)
  const col = m.tabella.colonne; // [Candidato, Persone, Con reddito, Lavoro, Reddito, Documenti, Abitazione, Animali, Fumo]
  let corpoConfronto = null;
  for (let da = 0; da < m.schede.length; da += 4) {
    const gruppo = m.schede.slice(da, da + 4).map((s, k) => ({ s, riga: m.tabella.righe[da + k] }));
    const rigaT = (etichetta, celle) => (celle.some((c) => c !== "" && c != null) ? el("tr", {}, el("th", {}, etichetta), celle.map((c) => el("td", {}, c))) : null); // R27
    const gr = (titolo) => el("tr", { class: "gruppo" }, el("th", { colspan: gruppo.length + 1 }, titolo));
    const tabella = el("table", { class: "conf" }, el("thead", {}, el("tr", {}, el("th", { class: "et-col" }), gruppo.map(({ s }) => el("th", {}, s.nome)))),
      el("tbody", {}, gr(F.gruppoNucleo),
        rigaT(F.persone, gruppo.map(({ s }) => (Number.isInteger(s.persone) ? T.candidati.nucleoPersone(s.persone) : ""))),
        rigaT(F.conReddito, gruppo.map(({ s, riga }) => [Number.isInteger(s.personeReddito) ? el("div", { class: "num" }, String(s.personeReddito)) : null, el("span", { class: "ev" }, esitoNodo(riga[2]))])), // D2: numero sulla riga 1, esito sulla 2
        gr(F.gruppoRisposte),
        col.slice(3).map((nome, k) => rigaT(nome, gruppo.map(({ riga }) => el("span", { class: "ev" }, esitoNodo(riga[3 + k])))))));
    const nodo = interna(F.confronto, el("div", { class: "oc et" }, da === 0 ? F.confrontoOcchiello : `${F.confrontoOcchiello} (${da / 4 + 1})`), el("h2", {}, F.confrontoTitolo, " ", el("em", {}, F.confrontoEm)), tabella);
    corpoConfronto = nodo.querySelector(".corpo");
  }
  // note e "La casa" sotto l'ultima tabella se ci stanno (C2); se no passano sotto l'ultima scheda. Mai su una pagina a sé.
  const righeCasa = [["Canone", m.copertina.canone], ["Contratto", casa.contratto]].filter(([, v]) => v); // scheda 2.2: mai cauzione, utenze o costi dell'inquilino
  const finali = [m.note ? el("p", { class: "note-doc" }, m.note) : null,
    righeCasa.length ? el("div", { class: "blocco" }, el("small", { class: "et oc" }, F.laCasa), el("table", { class: "righe-casa" }, el("tbody", {}, righeCasa.map(([k, v]) => el("tr", {}, el("th", {}, k), el("td", {}, v)))))) : null].filter(Boolean);
  const rinviati = finali.filter((blocco) => !provaAggiungi(corpoConfronto, blocco));

  // 3 - schede: due per pagina (C1). Il racconto si accorcia (4, 3, 2, 1 righe) finché la coppia ci sta; se non basta, una per pagina.
  const scheda = (s) => el("section", { class: "scheda" },
    el("div", { class: "testa" }, el("h3", {}, s.nome), Number.isInteger(s.persone) ? el("span", { class: "nucleo" }, T.candidati.nucleoPersone(s.persone)) : null),
    Number.isInteger(s.personeReddito) || s.daQuando ? el("div", { class: "mini" },
      Number.isInteger(s.personeReddito) ? el("div", {}, el("small", {}, F.conReddito), el("b", {}, String(s.personeReddito))) : null,
      s.daQuando ? el("div", {}, el("small", {}, T.candidati.daQuando), el("b", {}, s.daQuando)) : null) : null,
    el("div", { class: "esiti" }, s.esiti.map((e) => el("div", { class: "es" }, el("span", { class: "q" }, e.testo), el("span", { class: "e" }, esitoNodo(e.simbolo))))),
    s.lavoro ? el("div", { class: "racconto lavoro" }, el("small", {}, T.candidati.lavoro), el("p", { class: "t" }, s.lavoro)) : null,
    s.racconto ? el("div", { class: "racconto" }, el("small", {}, T.candidati.racconto), el("p", { class: "t" }, s.racconto)) : null); // R48
  const paginaSchede = (gruppo) => {
    const lista = el("div", { class: "lista-schede" }, gruppo.map(scheda));
    const nodo = interna(F.schede, el("div", { class: "oc et" }, F.schedeOcchiello), el("h2", { class: "schede-h2" }, F.schedeTitolo, " ", el("em", {}, F.schedeEm)), lista);
    const corpo = nodo.querySelector(".corpo");
    for (const righe of [4, 3, 2, 1]) {
      lista.className = `lista-schede r${righe}`;
      if (corpo.scrollHeight <= corpo.clientHeight + 1) return corpo;
    }
    if (gruppo.length === 1) return corpo; // una sola scheda e non ci sta: resta com'e
    nodo.remove(); pagine.pop();
    return gruppo.map((s) => paginaSchede([s])).at(-1);
  };
  let ultimoCorpo = corpoConfronto;
  for (let i = 0; i < m.schede.length; i += 2) ultimoCorpo = paginaSchede(m.schede.slice(i, i + 2));
  for (const blocco of rinviati) provaAggiungi(ultimoCorpo, blocco);
  if (!legendaInCopertina) provaAggiungi(ultimoCorpo, legenda()); // se non ci sta sparisce: la legenda e gia in copertina o negli esiti

  // piedi: "Realizzato con" + marchio una sola volta (C21) + "n / N"
  pagine.forEach((p, i) => p.nodo.append(el("div", { class: "pie" }, el("span", {}, piedeSx),
    el("span", {}, `${F.realizzato} `, p.chiara ? el("b", { class: "firma" }, el("i"), "NiTico") : el("img", { src: logoUrl, alt: "NiTico" }), ` ${i + 1} / ${pagine.length}`))));
  return pagine.map((p) => p.nodo);
}

export async function schermata(ctx) {
  const F = T.fascicolo;
  const indietro = `#/casa/${ctx.casaId}/candidati`;
  const errore = (testo) => el("main", { class: "col fasc-vuoto" }, el("div", { class: "occhiello" }, F.occhiello), el("h1", {}, `${F.titolo} `, el("em", {}, F.titoloEm)), messaggio("err", testo),el("div", { class: "riga-azioni" }, pulsante(F.indietro, { tipo: "sec", href: indietro })));
  const rc = await D.case.leggi(ctx.casaId);
  if (!rc.ok) return errore(testoErrore(rc.errore));
  const rl = await D.candidati.elenca(ctx.casaId);
  if (!rl.ok) return errore(testoErrore(rl.errore));
  const casa = casaPerModuli(rc.dati, rl.dati);
  const cands = rl.dati.map(candidatoPerModuli);
  const ids = ctx.stato.selezionati[ctx.casaId] || [];
  const m = costruisciFascicolo({ casa, consulente: { nome: ctx.consulente.nome, agenzia: ctx.consulente.agenzia }, candidati: cands, selezionatiIds: ids, oggi: oggi() });
  if (!m.ok) return errore(m.errore);

  const radice = el("div", { class: "fasc" });
  radice.dataset.corpo = "fasc-pagina";
  const barra = (nodi) => el("div", { class: "no-stampa fasc-barra" }, el("div", { class: "fasc-barra-dentro" }, nodi));

  async function mostraDocumento() {
    const pagine = el("div", { class: "fasc-pagine" }, await creaDocumento(m, casa));
    riempi(radice, barra([pulsante(F.indietro, { tipo: "sec", href: indietro }), pulsante(F.stampa, { onclick: () => window.print() }), el("p", { class: "aiuto" }, F.aiutoStampa), el("p", { class: "aiuto" }, T.avvisi.pdf)]), pagine); // avvertenza 19
    const scala = () => { const s = Math.min(1, (document.documentElement.clientWidth - 16) / 794); pagine.style.zoom = s < 1 ? String(s) : ""; };
    scala();
    window.addEventListener("resize", scala);
    window.addEventListener("beforeprint", () => { pagine.style.zoom = ""; });
    window.addEventListener("afterprint", scala);
  }

  // S3: avviso (non blocca) se il testo libero sembra contenere un telefono o un'email
  const sospetti = cands.filter((c) => ids.includes(c.id) && [c.racconto, c.lavoro, c.daQuando].some((t) => avvisoNumeriNelTesto(t))).map((c) => c.nome);
  if (sospetti.length) {
    riempi(radice, el("main", { class: "col" }, el("h1", { class: "titolo-avviso" }, F.avvisoTitolo), messaggio("avv", F.avvisoNumeri(sospetti.join(", "))),
      el("div", { class: "riga-azioni" }, pulsante(F.indietro, { tipo: "sec", href: indietro }), pulsante(F.creaComunque, { onclick: mostraDocumento }))));
  } else await mostraDocumento();
  return radice;
}
