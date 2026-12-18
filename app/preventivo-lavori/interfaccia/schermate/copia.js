// "I miei dati": avviso R28, salva una copia, ripristina da una copia, cancella tutto. Solo su richiesta esplicita (R5, R29-R33).
import { el, riempi, conferma, confermaForte } from '../dom.js';
import { nomeCopia } from '../../moduli/copia.js';
import { AVVISO_TITOLO, AVVISO_R28, DATI, plurale } from '../../testi/schermate.js';

const preventivi = (n) => plurale(n, 'preventivo', 'preventivi');
const imprese = (n) => plurale(n, 'impresa', 'imprese');

// Avviso R28 (primo avvio e accanto a "Salva una copia").
export const avvisoPerdita = () => el('div', { class: 'avviso', role: 'note' }, el('strong', {}, AVVISO_TITOLO), el('p', {}, AVVISO_R28));

// Scarica il file di copia. Restituisce { ok, messaggio }.
async function salvaCopia(ctx) {
  const r = await ctx.dati.copia.esporta();
  if (!r.ok) return { ok: false, messaggio: r.errore.messaggio };
  const n = await ctx.dati.riepilogo();
  const nome = nomeCopia(new Date());
  const url = URL.createObjectURL(r.dati);
  const a = el('a', { href: url, download: nome });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 10000);
  return { ok: true, messaggio: DATI.copiaFatta(nome, preventivi(n.ok ? n.dati.preventivi : 0), imprese(n.ok ? n.dati.imprese : 0)) };
}

export function sezioneMieiDati(ctx, { conAvviso = true, soloRipristina = false } = {}) {
  const extraSalva = { testo: DATI.salvaPrima, azione: async () => { const r = await salvaCopia(ctx); return { ok: r.ok, messaggio: r.ok ? DATI.copiaSalvata : r.messaggio }; } };

  const salva = async (ev) => {
    ev.target.disabled = true; ctx.avvisa();
    const r = await salvaCopia(ctx);
    ev.target.disabled = false;
    ctx.avvisa(r.ok ? 'ok' : 'ko', r.messaggio);
  };

  const fileCopia = el('input', { id: 'file-copia', type: 'file', accept: '.json,application/json', class: 'solo-sr' });
  fileCopia.addEventListener('change', async () => {
    const file = fileCopia.files[0]; fileCopia.value = '';
    if (!file) return;
    ctx.avvisa();
    const l = await ctx.dati.copia.leggi(file); // non scrive nulla (R31)
    if (!l.ok) return ctx.avvisa('ko', l.errore.messaggio);
    const { copia, conteggi, attuali } = l.dati;
    const g = await ctx.dati.riepilogo();
    if (!g.ok) return ctx.avvisa('ko', g.errore.messaggio);
    const c = { p: preventivi(conteggi.preventivi), i: imprese(conteggi.imprese) };
    const si = await conferma(g.dati.haDati
      ? { titolo: DATI.ripristinoTitolo, testo: DATI.ripristinoConDati({ p: preventivi(attuali.preventivi), i: imprese(attuali.imprese) }, c), azione: DATI.ripristinaAzione, extra: extraSalva } // R32
      : { titolo: DATI.ripristinoTitolo, testo: DATI.ripristinoSenzaDati(c.p, c.i), azione: DATI.ripristinaAzione, pericolo: false });
    if (!si) return;
    const r = await ctx.dati.copia.ripristina(copia);
    if (!r.ok) return ctx.avvisa('ko', r.errore.messaggio); // i dati di prima restano (R31, R34)
    ctx.dopo = ['ok', DATI.ripristinato(preventivi(r.dati.preventivi), imprese(r.dati.imprese)) + (r.dati.fotoMancanti > 0 ? DATI.fotoMancanti(r.dati.fotoMancanti) : '')]; // R33
    ctx.vai('preventivi');
  });

  const cancella = async () => {
    ctx.avvisa();
    const si = await confermaForte({ titolo: DATI.cancellaTitolo, testo: DATI.cancellaTesto, parola: 'CANCELLA', etichetta: DATI.cancellaEtichetta, azione: DATI.cancellaAzione, extra: extraSalva }); // R29
    if (!si) return;
    const r = await ctx.dati.cancellaTutto();
    if (!r.ok) return ctx.avvisa('ko', r.errore.messaggio);
    ctx.dopo = ['ok', DATI.cancellato];
    ctx.vai('preventivi'); // senza profilo si torna al primo avvio
  };

  fileCopia.addEventListener('cancel', () => ctx.avvisa('ko', DATI.nessunFile)); // finestra di scelta chiusa senza file

  return el('section', { class: 'zona-dati', 'aria-labelledby': 'miei-dati' },
    el('h2', { id: 'miei-dati' }, DATI.titolo),
    conAvviso ? avvisoPerdita() : null,
    soloRipristina ? null : el('div', { class: 'gruppo' }, el('p', { class: 'aiuto' }, DATI.salvaAiuto),
      el('div', { class: 'azioni' }, el('button', { type: 'button', class: 'btn sec', onclick: salva }, DATI.salva))),
    el('div', { class: 'gruppo' }, el('p', { class: 'aiuto' }, DATI.ripristinaAiuto),
      el('div', { class: 'azioni' }, el('label', { class: 'btn sec', for: 'file-copia' }, DATI.ripristina), fileCopia)),
    soloRipristina ? null : el('div', { class: 'gruppo cancella' }, el('div', { class: 'azioni' }, el('button', { type: 'button', class: 'btn pericolo', onclick: cancella }, DATI.cancella))));
}
