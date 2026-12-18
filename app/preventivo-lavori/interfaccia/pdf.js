// Disegno del PDF in jsPDF (gruppo 7). Segue design/TEMPLATE.md: misure in mm, corpi in pt. Dal modello di modelloPdf.js, nient'altro.
// R8 avvertenza sempre in pagina 1 (viene dal modello); R9 nessun marchio NiTico (si disegna solo cio' che e' nel modello).
import { formattaEuro } from '../moduli/modelloPdf.js';

const PT = 25.4 / 72; // 1 pt in mm
const C = { notte: '#0B1630', blu: '#13254A', champ: '#D9C39B', oro: '#B08D57', oroT: '#7A5E2E', crema: '#F6F0E3', rosso: '#FF3D52', att: '#5B6573', filetto: '#E3E1DC', suNotte: '#AEB7C6', bianco: '#FFFFFF' };
const L = 18, R = 192, W = 174, LIMITE = 270; // margini e fondo utile (TEMPLATE "Pagina e griglia")
const COL = { medioR: 158, barX: 91, barW: 44, lavoroW: 64 }; // colonne tabella
const FILE = { t7: 'bricolage-grotesque-latin-700-normal.ttf', t8: 'bricolage-grotesque-latin-800-normal.ttf', x4: 'instrument-sans-latin-400-tnum.ttf', x6: 'instrument-sans-latin-600-tnum.ttf' };
const NOME = { t7: 'Bricolage7', t8: 'Bricolage8', x4: 'Instrument4', x6: 'Instrument6' };
const PIENO = (v) => typeof v === 'string' && v.trim() !== '';
const MISURA = { mq_casa: ['mq', 'mq'], mq: ['mq', 'mq'], ml: ['ml', 'ml'], pezzo: ['pezzo', 'pezzi'], punto: ['punto', 'punti'], bagno: ['bagno', 'bagni'] };
export const MSG_ERRORE_PDF = 'Non riesco a creare il PDF. Riprova tra un momento. Se succede ancora, ricarica la pagina.';

const aBinario = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000)); return s; };

async function leggiCarattereBrowser(nome) {
  const r = await fetch(new URL('../caratteri/' + nome, import.meta.url));
  if (!r.ok) throw new Error('carattere mancante ' + nome);
  return new Uint8Array(await r.arrayBuffer());
}

export async function caricaJsPdf() {
  if (globalThis.jspdf?.jsPDF) return globalThis.jspdf.jsPDF;
  await new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = new URL('../librerie/jspdf.umd.min.js', import.meta.url).href;
    s.onload = ok; s.onerror = () => no(new Error('jsPDF non caricato'));
    document.head.appendChild(s);
  });
  return globalThis.jspdf.jsPDF;
}

// Logo (o foto) da link a data URL: serve a jsPDF. Errore = null (il PDF esce senza).
export async function immagineDaLink(url) {
  try {
    const risposta = await fetch(url);
    if (!risposta.ok) return null; // 404/500 = come rete caduta
    const b = await risposta.blob();
    return await new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = no; f.readAsDataURL(b); });
  } catch { return null; }
}

const misuraDi = (v) => {
  if (v.unita === 'a_corpo') return 'a corpo';
  if (!Number.isFinite(v.quantita)) return '';
  const u = MISURA[v.unita];
  return `${String(v.quantita).replace('.', ',')}${u ? ' ' + (v.quantita === 1 ? u[0] : u[1]) : ''}`;
};
const euro = (n) => formattaEuro(n);
const daA = (v) => `${euro(v.min)} – ${euro(v.max)}`;

// Disegna tutto e restituisce il documento jsPDF.
async function disegna(modello, { jsPDF, leggiCarattere }) {
  const sezioni = Array.isArray(modello?.sezioni) ? modello.sezioni : [];
  const sez = (t) => sezioni.find((s) => s.tipo === t);
  const int = sez('intestazione') || {}, tot = sez('totali'), avv = sez('avvertenza'), tab = sez('tabellaVoci'), dar = sez('daRichiedere'), casa = sez('casa'), foto = sez('foto'), data = sez('dataCreazione');
  const cc = (et) => casa?.campi?.find((c) => c.etichetta === et)?.valore || '';

  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait', compress: true });
  doc.setProperties({ title: 'Preventivo lavori', author: int.consulente || int.agenzia || '' });

  // Caratteri incorporati; se non caricano resta Helvetica (TEMPLATE).
  const incorporati = {};
  await Promise.all(Object.entries(FILE).map(async ([k, f]) => {
    try {
      doc.addFileToVFS(f, aBinario(await leggiCarattere(f)));
      doc.addFont(f, NOME[k], 'normal', 400, 'Identity-H');
      incorporati[k] = true;
    } catch { incorporati[k] = false; }
  }));
  const font = (k) => { if (incorporati[k]) doc.setFont(NOME[k], 'normal'); else doc.setFont('helvetica', k === 'x4' ? 'normal' : 'bold'); };
  const colore = (c) => doc.setTextColor(c);
  const base = (top, lh, size) => top + lh * PT / 2 + 0.35 * size * PT; // linea di base di una riga alta lh pt
  // Testo in una riga: top = alto della riga, cs = spaziatura in em.
  const testo = (s, x, top, { k = 'x4', size = 10, lh = 14, col = C.blu, align = 'left', cs = 0 } = {}) => {
    font(k); doc.setFontSize(size); colore(col);
    doc.text(String(s), x, base(top, lh, size), { align, ...(cs ? { charSpace: cs * size * PT } : {}) });
  };
  const larg = (s, k, size, cs = 0) => { font(k); doc.setFontSize(size); return doc.getTextWidth(String(s)) + cs * size * PT * String(s).length; };
  const righe = (s, k, size, w) => { font(k); doc.setFontSize(size); return doc.splitTextToSize(String(s), w); };
  const rett = (x, y, w, h, c, r = 0) => { doc.setFillColor(c); if (r) doc.roundedRect(x, y, w, h, r, r, 'F'); else doc.rect(x, y, w, h, 'F'); };
  const filo = (x1, y, x2, spessorePt, c) => { doc.setDrawColor(c); doc.setLineWidth(spessorePt * PT); doc.line(x1, y, x2, y); };
  const pallino = (x, y, c = C.rosso) => { doc.setFillColor(c); doc.circle(x, y, 1.4, 'F'); };
  const etichetta = (s, x, top, align = 'left') => {
    const t = s.toUpperCase();
    if (align === 'right') x -= larg(t, 'x6', 9.5, 0.14);
    testo(t, x, top, { k: 'x6', size: 9.5, lh: 12, col: C.oroT, cs: 0.14 });
  };
  const tronca = (s, k, size, w) => { let t = s; while (t.length > 1 && larg(t, k, size) > w) t = t.slice(0, -2) + '…'; return t; };

  // Logo: solo se jsPDF lo legge; altrimenti il PDF esce senza.
  let logo = null;
  if (int.logo && typeof int.logo === 'string') {
    try {
      const p = doc.getImageProperties(int.logo);
      const h = Math.min(11, 34 * p.height / p.width), w = h * p.width / p.height;
      logo = { dati: int.logo, tipo: p.fileType, w, h };
    } catch { logo = null; }
  }

  const nomeAg = int.agenzia || int.consulente || '';
  const indirizzoCasa = [cc('Indirizzo'), cc('Città')].filter(Boolean).join(', ');
  const st = { y: 0, pagina: 1 };

  // ---------- fascia notte (pagina 1 grande, poi ridotta)
  function fascia(grande) {
    const su = grande ? 9 : 6, giu = grande ? 7 : 5, sz = grande ? 15 : 12, lh = grande ? 18 : 15;
    const ind = grande ? int.indirizzoAgenzia || '' : '';
    const logoBox = grande && logo ? { w: logo.w + 4, h: logo.h + 3 } : null;
    const nomeH = nomeAg ? lh * PT + (ind ? 1 + 13 * PT : 0) : 0;
    const agH = Math.max(logoBox ? logoBox.h : 0, nomeH);
    // Colonna destra (D3): riga 1 sulla stessa linea di base del nome, riga 2 sotto.
    const riga1 = int.numero ? `STIMA N. ${int.numero}` : data?.breve ? `STIMA DEL ${data.breve}` : '';
    const riga2 = grande && int.numero ? data?.testo || '' : indirizzoCasa;
    const dy = (lh * PT / 2 + 0.35 * sz * PT) - (13 * PT / 2 + 0.35 * 9.5 * PT);
    const ny = su + (agH - nomeH) / 2;
    const rifH = (riga1 ? 13 * PT : 0) + (riga2 ? 13 * PT : 0);
    const contenuto = Math.max(agH, ny - su + dy + rifH, 6);
    const h = su + contenuto + giu;
    rett(0, 0, 210, h, C.notte);
    const agTop = su;
    if (logoBox) {
      const by = agTop + (agH - logoBox.h) / 2;
      rett(L, by, logoBox.w, logoBox.h, C.bianco, 1);
      doc.addImage(logo.dati, logo.tipo, L + 2, by + 1.5, logo.w, logo.h);
    }
    const nx = L + (logoBox ? logoBox.w + 5 : 0);
    if (nomeAg) {
      testo(tronca(nomeAg, 't7', sz, R - 60 - nx), nx, ny, { k: 't7', size: sz, lh, col: C.bianco });
      if (ind) testo(tronca(ind, 'x4', 9.5, R - 60 - nx), nx, ny + lh * PT + 1, { size: 9.5, lh: 13, col: C.suNotte });
    }
    let ry = ny + dy;
    if (riga1) { testo(riga1, R - larg(riga1, 'x6', 9.5, 0.06), ry, { k: 'x6', size: 9.5, lh: 13, col: C.champ, cs: 0.06 }); ry += 13 * PT; }
    if (riga2) testo(tronca(riga2, 'x4', 9.5, 60), R, ry, { size: 9.5, lh: 13, col: C.suNotte, align: 'right' });
    return h;
  }
  const nuovaPagina = () => {
    doc.addPage(); st.pagina++;
    st.y = fascia(false);
  };
  const serve = (h) => { if (st.y + h > LIMITE) { nuovaPagina(); st.y += 8; return true; } return false; };

  // ---------- pagina 1: titolo, cifra, avvertenza
  st.y = fascia(true) + 8;
  const ind = cc('Indirizzo');
  const cifraTit = tot ? (tot.med >= 1000 ? `${Math.round(tot.med / 1000)}\u00a0mila\u00a0euro` : `${euro(tot.med)}\u00a0euro`) : '';
  const titolo = ind ? [`Sistemare ${ind}`, ...(tot ? [`costa circa\u00a0${cifraTit}`] : [])] : [tot ? `Questi lavori costano circa\u00a0${cifraTit}` : 'Preventivo lavori'];
  const tRighe = [];
  titolo.forEach((t, i) => (i === 0 ? righe(t, 't8', 27, 160) : [t]).forEach((r) => tRighe.push(r)));
  tRighe.forEach((r, i) => testo(r, L, st.y + i * 29 * PT, { k: 't8', size: 27, lh: 29, col: C.notte, cs: -0.025 }));
  st.y += tRighe.length * 29 * PT;

  const riga = [cc('Città'), cc('Superficie'), cc('Piano') && `piano ${cc('Piano')}`].filter(Boolean).join(' · ');
  if (riga) {
    st.y += 2.5;
    const rr = righe(riga, 'x4', 10, W);
    rr.forEach((r, i) => testo(r, L, st.y + i * 14 * PT, { size: 10, lh: 14, col: C.att }));
    st.y += rr.length * 14 * PT;
  }

  if (tot) {
    st.y += 6;
    filo(L, st.y, R, 0.75, C.champ);
    const top = st.y + 4;
    const sx = top + 12 * PT + 2; // alto del numero grande
    const altSx = 12 * PT + 2 + 52 * PT;
    etichetta('Spesa stimata, valore medio, IVA esclusa', L, top);
    const num = euro(tot.med);
    testo(num, L, sx, { k: 't8', size: 54, lh: 52, col: C.blu, cs: -0.035 });
    testo('€', L + larg(num, 't8', 54, -0.035) + 2, sx + 0.35 * (54 - 26) * PT, { k: 't8', size: 26, lh: 52, col: C.oro }); // stessa linea di base del numero (D5)
    // minimo / massimo / lavori, a fondo del blocco
    const rows = [['Minimo', `${euro(tot.min)} €`], ['Massimo', `${euro(tot.max)} €`], ['Lavori', String(tot.nVoci)]];
    const mmH = rows.length * 14 * PT + (rows.length - 1) * 1.5;
    rows.forEach(([a, b], i) => {
      const ry = top + altSx - 1 - mmH + i * (14 * PT + 1.5);
      testo(a, 142, ry, { size: 10, lh: 14, col: C.att });
      testo(b, R, ry, { k: 'x6', size: 10, lh: 14, align: 'right' });
    });
    st.y = top + altSx;

    // forbice del totale
    st.y += 4;
    const s0 = st.y;
    rett(L, s0 + 2.6, W, 0.8, C.blu); rett(L, s0 + 1.2, 0.8, 3.6, C.blu); rett(R - 0.8, s0 + 1.2, 0.8, 3.6, C.blu);
    const frac = tot.max > tot.min ? (tot.med - tot.min) / (tot.max - tot.min) : 0.5;
    const px = L + W * frac;
    pallino(px, s0 + 3);
    testo(euro(tot.min), L, s0 + 4.6, { size: 9.5, lh: 12, col: C.att });
    testo(euro(tot.max), R, s0 + 4.6, { size: 9.5, lh: 12, col: C.att, align: 'right' });
    testo(euro(tot.med), Math.min(Math.max(px, L + 20), R - 20), s0 + 4.6, { k: 'x6', size: 9.5, lh: 12, col: C.blu, align: 'center' });
    st.y = s0 + 8;
  }

  // avvertenza (R8): sempre pagina 1, mai spezzata
  if (avv) {
    st.y += 5;
    const x0 = L + 6, tw = W - 12; // tutta la larghezza: testo su 162 mm (TEMPLATE, giudizio F-1)
    const tt = righe(avv.testo || '', 'x4', 9.5, tw);
    const h = 4 + 14 * PT + 0.8 + tt.length * 12.5 * PT + 4; // 5 righe: 35,8 mm (massimo 36)
    rett(L, st.y, W, h, C.crema); rett(L, st.y, 0.9, h, C.champ);
    etichetta('Avvertenza', x0, st.y + 4 + 0.8);
    testo(avv.titolo || '', x0 + larg('AVVERTENZA', 'x6', 9.5, 0.14) + 3, st.y + 4, { k: 't7', size: 11.5, lh: 14, col: C.notte });
    tt.forEach((r, i) => testo(r, x0, st.y + 4 + 14 * PT + 0.8 + i * 12.5 * PT, { size: 9.5, lh: 12.5, col: C.blu }));
    st.y += h;
  }

  // ---------- titolo di sezione
  const sezioneTitolo = (n, t, top) => {
    const by = base(top, 14, 14);
    const xt = L + larg(n, 'x6', 11) + 4; // prima di cambiare carattere
    font('x6'); doc.setFontSize(11); colore(C.oroT); doc.text(n, L, by);
    font('t7'); doc.setFontSize(14); colore(C.notte); doc.text(t, xt, by);
    return 14 * PT;
  };

  // ---------- tabella dei lavori
  const lavori = [
    ...(tab?.voci || []).map((v) => ({ nome: v.nome, misura: misuraDi(v), min: v.min, med: v.med, max: v.max })),
    ...(dar?.dettaglio || (dar?.voci || []).map((n) => ({ nome: n }))).map((v) => ({ nome: v.nome, misura: misuraDi(v) || 'a corpo', richiedere: true })),
  ];
  if (lavori.length) {
    const scala = Math.max(1000, Math.ceil(Math.max(0, ...lavori.filter((r) => !r.richiedere).map((r) => r.max)) / 1000) * 1000);
    const altRiga = (r) => 3.2 + righe(r.nome, 'x4', 10, COL.lavoroW).length * 14 * PT + (r.misura ? 12 * PT : 0);
    const altTot = 2.5 + 14 * PT + 0.4, altLeg = 2 + 12 * PT;
    const altTesta = 12 * PT + 1.5 + 0.26;
    const testaTab = () => {
      const t = st.y;
      etichetta('Lavoro', L, t); etichetta('Fascia', COL.barX, t); etichetta('Medio', COL.medioR, t, 'right'); etichetta('Da – a', R, t, 'right');
      filo(L, t + 12 * PT + 1.5, R, 0.75, C.notte);
      st.y = t + altTesta;
    };
    const apriSezione = (segue) => {
      const titolo = 'I lavori, uno per uno' + (segue ? ' (segue)' : '');
      st.y += segue ? 0 : 6;
      st.y += sezioneTitolo('01', titolo, st.y) + 2.5;
      testaTab();
    };
    // titolo + testata + prima riga insieme
    if (st.y + 6 + 14 * PT + 2.5 + altTesta + altRiga(lavori[0]) > LIMITE) { nuovaPagina(); st.y += 8; apriSezione(true); } else apriSezione(false);

    lavori.forEach((r, i) => {
      const h = altRiga(r), ultima = i === lavori.length - 1;
      const riserva = st.pagina === 1 && !ultima ? 7 : 0; // posto per "Le altre voci ... a pagina N"
      const serveSpazio = ultima ? h + (tab ? altTot + altLeg : 0) : h + riserva;
      if (st.y + serveSpazio > LIMITE) {
        if (st.pagina === 1 && i > 0) testo(`Le altre voci e il totale sono a pagina ${st.pagina + 1}`, R, st.y + 2.5, { size: 9.5, lh: 12, col: C.att, align: 'right' });
        nuovaPagina(); st.y += 8; apriSezione(true);
      }
      const t = st.y, mid = t + h / 2;
      const nr = righe(r.nome, 'x4', 10, COL.lavoroW);
      nr.forEach((x, j) => testo(x, L, t + 1.6 + j * 14 * PT, { size: 10, lh: 14, col: C.blu }));
      if (r.misura) testo(r.misura, L, t + 1.6 + nr.length * 14 * PT, { size: 9.5, lh: 12, col: C.att });
      if (r.richiedere) {
        testo('prezzo da richiedere', COL.barX, mid - 7 * PT, { size: 10, lh: 14, col: C.att });
        testo('non in totale', R, mid - 7 * PT, { size: 10, lh: 14, col: C.att, align: 'right' });
      } else {
        const x0 = COL.barX + COL.barW * r.min / scala, x1 = COL.barX + COL.barW * r.max / scala, xm = COL.barX + COL.barW * r.med / scala;
        rett(x0, mid - 0.4, Math.max(x1 - x0, 0.8), 0.8, C.blu); pallino(xm, mid);
        testo(euro(r.med), COL.medioR, mid - 7 * PT, { k: 'x6', size: 10, lh: 14, align: 'right' });
        testo(daA(r), R, mid - 7 * PT, { size: 10, lh: 14, col: C.att, align: 'right' });
      }
      filo(L, t + h, R, 0.5, C.filetto);
      st.y += h;
    });

    if (tab) { // riga totale (R10: IVA esclusa nella nota del modello)
      const t = st.y;
      filo(L, t, R, 2, C.notte);
      testo('Totale in euro, IVA esclusa', L, t + 2.5, { k: 't7', size: 12, lh: 14, col: C.notte });
      if (tot) {
        testo(euro(tot.med), COL.medioR, t + 2.5, { k: 'x6', size: 10, lh: 14, align: 'right' });
        testo(daA(tot), R, t + 2.5, { k: 'x6', size: 10, lh: 14, align: 'right' });
      }
      st.y += altTot;
      // legenda
      st.y += 2;
      const ly = st.y; let x = L;
      rett(x, ly + 6 * PT - 0.4, 8, 0.8, C.blu); x += 9.5;
      testo('da minimo a massimo', x, ly, { size: 9.5, lh: 12, col: C.att }); x += larg('da minimo a massimo', 'x4', 9.5) + 6;
      pallino(x + 1.4, ly + 6 * PT); x += 4.3;
      testo('valore medio', x, ly, { size: 9.5, lh: 12, col: C.att }); x += larg('valore medio', 'x4', 9.5) + 6;
      testo(`Scala comune da 0 a ${euro(scala)} €`, x, ly, { size: 9.5, lh: 12, col: C.att });
      st.y += 12 * PT;
    }

    if (dar?.voci?.length) { // nota voce da richiedere
      const msg = 'La voce segnata così non ha un prezzo di riferimento: non è inclusa nel totale e va chiesta all\'impresa.';
      const sp = larg(' ', 'x4', 9.5), wb = larg('Prezzo da richiedere.', 'x6', 9.5) + sp;
      const pad = ' '.repeat(Math.ceil(wb / sp));
      const tw = W - 0.9 - 8, nr = righe(pad + msg, 'x4', 9.5, tw);
      const h = 5 + nr.length * 13 * PT;
      if (st.y + 4 + h > LIMITE) { nuovaPagina(); st.y += 8 - 4; }
      st.y += 4;
      rett(L, st.y, W, h, C.crema); rett(L, st.y, 0.9, h, C.champ);
      const tx = L + 0.9 + 4;
      testo('Prezzo da richiedere.', tx, st.y + 2.5, { k: 'x6', size: 9.5, lh: 13, col: C.blu });
      nr.forEach((x, j) => testo(j === 0 ? x.slice(pad.length) : x, j === 0 ? tx + wb : tx, st.y + 2.5 + j * 13 * PT, { size: 9.5, lh: 13, col: C.blu }));
      st.y += h;
    }
  }

  // ---------- scheda casa
  const blocco = (t, altezzaPrimo) => { // altezzaPrimo = quanto deve stare insieme al titolo
 if (st.y + 6 + 14 * PT + 2.5 + altezzaPrimo > LIMITE) { nuovaPagina(); st.y += 8 - 6; } st.y += 6; st.y += sezioneTitolo(t[0], t[1], st.y) + 2.5; };
  // D9: Indirizzo e Citta' sono gia' nel titolo: la scheda ha solo gli altri dati, in UNA riga di colonne uguali (giudizio F-2).
  const dati = (casa?.campi || []).filter((c) => c.etichetta !== 'Indirizzo' && c.etichetta !== 'Città');
  if (dati.length) {
    const cw = W / dati.length;
    const celle = dati.map((c) => { const r = righe(c.valore, 'x6', 10, cw - 3); return { ...c, r: r.length > 2 ? [r[0], tronca(r.slice(1).join(' '), 'x6', 10, cw - 3)] : r }; });
    const h = Math.max(...celle.map((c) => 1.5 + 12 * PT + c.r.length * 14 * PT));
    blocco(['02', 'La casa'], h); // la scheda sta tutta insieme
    celle.forEach((c, j) => {
      const x = L + j * cw;
      filo(x, st.y, x + cw, 0.5, C.filetto);
      etichetta(c.etichetta, x, st.y + 1.5);
      c.r.forEach((r, k) => testo(r, x, st.y + 1.5 + 12 * PT + k * 14 * PT, { k: 'x6', size: 10, lh: 14, col: C.blu }));
    });
    st.y += h;
  }

  // ---------- foto (facoltative, ultima pagina)
  const fotoOk = [];
  for (const f of foto?.foto || []) {
    const d = typeof f === 'string' ? f : f?.dati;
    try { if (typeof d === 'string') fotoOk.push({ d, ...doc.getImageProperties(d) }); } catch { /* foto illeggibile: salta */ }
  }
  if (fotoOk.length) {
    const fw = (W - 8) / 3, fh = fw * 3 / 4;
    blocco(['03', 'Le foto'], fh);
    fotoOk.forEach((f, i) => {
      if (i > 0 && i % 3 === 0) { st.y += fh + 4; if (st.y + fh > LIMITE) { nuovaPagina(); st.y += 8; } }
      const x = L + (i % 3) * (fw + 4);
      // la foto riempie tutto il riquadro (D8): scala "cover", il resto e' tagliato dal riquadro
      const c = Math.max(fw / f.width, fh / f.height), cwid = f.width * c, chei = f.height * c;
      doc.saveGraphicsState(); doc.rect(x, st.y, fw, fh, null); doc.clip(); doc.discardPath();
      doc.addImage(f.d, f.fileType, x + (fw - cwid) / 2, st.y + (fh - chei) / 2, cwid, chei);
      doc.restoreGraphicsState();
      doc.setDrawColor(C.filetto); doc.setLineWidth(0.5 * PT); doc.rect(x, st.y, fw, fh, 'S');
    });
  }

  // ---------- piede su ogni pagina (alla fine: serve il numero totale)
  const nPag = doc.getNumberOfPages();
  const rest = [PIENO(int.agenzia) && int.agenzia].filter(Boolean);
  const sx = int.consulente ? `, consulente immobiliare${rest.length ? ' · ' : ''}` : rest.length ? ' · ' : '';
  const contatti = [int.telefono, int.email].filter(PIENO).join(' · ');
  const dBreve = data?.breve ? `Creata il ${data.breve} · ` : '';
  for (let p = 1; p <= nPag; p++) {
    doc.setPage(p);
    const top = 297 - 10 - 2 * 13 * PT;
    filo(L, top - 3, R, 0.75, C.champ);
    const maxS = 108;
    if (int.consulente) {
      const n = tronca(int.consulente, 'x6', 9.5, maxS);
      testo(n, L, top, { k: 'x6', size: 9.5, lh: 13, col: C.blu });
      const dopo = tronca(sx + (rest[0] || ''), 'x4', 9.5, maxS - larg(n, 'x6', 9.5));
      testo(dopo, L + larg(n, 'x6', 9.5), top, { size: 9.5, lh: 13, col: C.att });
    } else if (rest[0]) testo(tronca(rest[0], 'x4', 9.5, maxS), L, top, { size: 9.5, lh: 13, col: C.att });
    if (contatti) testo(tronca(contatti, 'x4', 9.5, maxS), L, top + 13 * PT, { size: 9.5, lh: 13, col: C.att });
    testo(`${dBreve}Pagina ${p} di ${nPag}`, R, top, { size: 9.5, lh: 13, col: C.att, align: 'right' });
    testo('Stima indicativa, non ufficiale', R, top + 13 * PT, { size: 9.5, lh: 13, col: C.att, align: 'right' });
  }
  return doc;
}

// Crea il PDF. Mai PDF a meta': o { ok:true, blob, pagine } o { ok:false, errore:{messaggio} }.
// opzioni (solo per le prove): jsPDF = classe, leggiCarattere = async (nomeFile) => Uint8Array.
export async function creaPdf(modello, opzioni = {}) {
  try {
    const jsPDF = opzioni.jsPDF || await caricaJsPdf();
    const doc = await disegna(modello, { jsPDF, leggiCarattere: opzioni.leggiCarattere || leggiCarattereBrowser });
    return { ok: true, blob: doc.output('blob'), pagine: doc.getNumberOfPages() };
  } catch (e) {
    return { ok: false, errore: { codice: 'pdf', messaggio: MSG_ERRORE_PDF, dettaglio: String(e?.message || e) } };
  }
}

// Scarica il file (browser). Il nome nasce dall'indirizzo: solo lettere, numeri e trattini.
export function scaricaPdf(blob, indirizzo) {
  const nome = 'preventivo-lavori-' + String(indirizzo || 'casa').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) + '.pdf';
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: nome });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  return nome;
}
