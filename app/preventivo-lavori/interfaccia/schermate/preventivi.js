// Elenco preventivi: contatori per stato (R6), modifica, elimina (R12), cambio stato (stati.js). Nessun calcolo.
import { el, riempi, conferma } from '../dom.js';
import { STATI, prossimiStati, eliminazioneConAvviso } from '../../moduli/stati.js';
import { contaStati, testiRiga } from '../logica.js';

const SEGNO = { 'Bozza': 'st-bozza', 'Inviato': 'st-inviato', 'Preso in carico': 'st-preso' };
const PLURALE = { 'Bozza': 'Bozze', 'Inviato': 'Inviati', 'Preso in carico': 'Presi in carico' };

// Menu ⋯: si chiude con Esc o toccando fuori; con Esc il focus torna al pulsante. Il listener si mette una volta sola.
function chiudiMenu(ev) {
  const aperti = [...document.querySelectorAll('details.menu[open]')];
  if (ev.type === 'keydown') { if (ev.key !== 'Escape') return; aperti.forEach((d) => { d.open = false; d.querySelector('summary').focus(); }); }
  else aperti.filter((d) => !d.contains(ev.target)).forEach((d) => { d.open = false; });
}
document.addEventListener('keydown', chiudiMenu); document.addEventListener('click', chiudiMenu);

export async function mostraPreventivi(ctx, filtro = null) {
  const r = await ctx.dati.preventivi.elenca();
  if (!r.ok) { ctx.avvisa('ko', r.errore.messaggio); return riempi(ctx.main, el('h1', {}, 'I miei preventivi')); }
  const tutti = Array.isArray(r.dati) ? r.dati : [];
  const conta = contaStati(tutti);
  const ricarica = (f = filtro) => mostraPreventivi(ctx, f);
  const visibili = tutti.filter((p) => !filtro || testiRiga(p).stato === filtro);

  const cambiaStato = async (p, nuovo) => {
    if (nuovo === 'Inviato' && !await conferma({ titolo: 'Segnare come inviato?', azione: 'Sì, l\'ho inviato', pericolo: false,
      testo: 'Segnalo come inviato solo se hai già mandato il preventivo all\'impresa. L\'app non invia nulla da sola.' })) return;
    const e = await ctx.dati.preventivi.salva({ ...p, stato: nuovo }); // riga intera: si tiene tutto il resto
    if (!e.ok) return ctx.avvisa('ko', e.errore.messaggio);
    ctx.avvisa('ok', `stato cambiato in "${nuovo}".`); ricarica();
  };
  const elimina = async (p) => {
    const t = testiRiga(p);
    const avviso = eliminazioneConAvviso(t.stato) ? `Attenzione: questo preventivo risulta "${t.stato}". Se lo elimini, si cancella anche la traccia dell'invio. ` : '';
    if (!await conferma({ titolo: 'Eliminare il preventivo?', testo: `${avviso}Eliminerai "${t.titolo}". Non si può annullare.` })) return;
    const e = await ctx.dati.preventivi.elimina(p.id);
    if (!e.ok) return ctx.avvisa('ko', e.errore.messaggio);
    ctx.avvisa('ok', 'preventivo eliminato.'); ricarica();
  };

  const riga = (p) => {
    const t = testiRiga(p);
    const voce = (testo, f, cls = '') => el('button', { type: 'button', class: cls, onclick: (ev) => { const d = ev.target.closest('details'); d.open = false; d.querySelector('summary').focus(); f(); } }, testo);
    return el('li', { class: 'riga' },
      el('div', { class: 'testo' }, el('a', { href: '#/preventivo/' + p.id, class: 'titolo-riga' }, t.titolo), el('span', { class: 'sec data-riga' }, t.dettaglio),
        el('span', { class: 'st ' + SEGNO[t.stato] }, el('i', { 'aria-hidden': 'true' }), t.stato)),
      el('span', { class: 'importo' }, t.totale),
      el('details', { class: 'menu' }, el('summary', { 'aria-label': 'Azioni per ' + t.titolo }, '⋯'),
        el('div', { class: 'menu-voci' },
          el('a', { href: '#/preventivo/' + p.id }, 'Modifica'),
          prossimiStati(t.stato).map((s) => voce(`Segna come ${s}`, () => cambiaStato(p, s))),
          voce('Elimina', () => elimina(p), 'pericolo'))));
  };

  const contatore = (s) => el('button', { type: 'button', 'aria-pressed': String(filtro === s), onclick: () => ricarica(filtro === s ? null : s) },
    el('b', {}, conta[s]), PLURALE[s]);
  riempi(ctx.main, [
    el('h1', {}, 'I miei preventivi'),
    el('p', { class: 'intro' }, 'Qui trovi le stime dei lavori per le case. Tocca un numero (Bozze, Inviati, Presi in carico) per vedere solo quel gruppo.'),
    el('div', { class: 'conti' }, STATI.map(contatore)),
    el('p', { class: 'aiuto' }, 'Bozza: ancora da inviare. Inviato: l\'hai mandato all\'impresa. Preso in carico: l\'impresa lo ha accettato.'),
    el('p', { class: 'tutti' }, filtro ? `${PLURALE[filtro]}: ${visibili.length}` : `Tutti, dal più recente: ${tutti.length}`),
    tutti.length === 0
      ? el('p', { class: 'vuoto' }, 'Non hai ancora nessun preventivo. Premi Nuovo preventivo in basso. Ti servono metri quadri, piano, numero di bagni e anno della casa.')
      : visibili.length === 0 ? el('p', { class: 'vuoto' }, 'Nessun preventivo in questo stato.') : el('ul', { class: 'elenco' }, [el('li', { class: 'riga-testa', 'aria-hidden': 'true' }, ['Preventivo', 'Data', 'Stato', 'Totale medio', ''].map((x) => el('span', {}, x))), visibili.map(riga)]),
    el('div', { class: 'fondo' }, el('a', { class: 'btn', href: '#/preventivo' }, 'Nuovo preventivo', el('span', { class: 'piu', 'aria-hidden': 'true' }, '+'))),
  ]);
}
