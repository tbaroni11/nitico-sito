// Imprese del consulente: aggiungi, modifica, elimina. Solo le sue (R7: lo garantisce il database).
import { el, riempi, campo, conferma } from '../dom.js';
import { validaImpresa, impresaDoppia } from '../logica.js';

export async function mostraImprese(ctx, daModificare = null) {
  const r = await ctx.dati.imprese.elenca();
  if (!r.ok) { ctx.avvisa('ko', r.errore.messaggio); return riempi(ctx.main, el('h1', {}, 'Le mie imprese')); }
  const lista = (r.dati || []).slice().sort((a, b) => String(a.nome).localeCompare(String(b.nome), 'it'));
  const ricarica = () => mostraImprese(ctx);

  async function elimina(i) {
    // R5: si cancella solo su richiesta esplicita. I preventivi gia' inviati restano (dati.js).
    if (!await conferma({ titolo: 'Eliminare questa impresa?', testo: `"${i.nome}" sparisce dalla tua lista. I preventivi già fatti restano.` })) return;
    const e = await ctx.dati.imprese.elimina(i.id);
    if (!e.ok) return ctx.avvisa('ko', e.errore.messaggio);
    ctx.avvisa('ok', 'impresa eliminata.');
    ricarica();
  }

  const riga = (i) => el('li', { class: 'riga' },
    el('div', { class: 'testo' }, el('strong', {}, i.nome),
      el('span', { class: 'sec' }, [i.email, i.whatsapp ? 'WhatsApp ' + i.whatsapp : null, i.telefono ? 'Tel. ' + i.telefono : null].filter(Boolean).join(' · ')),
      i.note ? el('span', { class: 'sec' }, i.note) : null),
    el('div', { class: 'azioni-riga' },
      el('button', { type: 'button', class: 'btn sec', 'aria-label': 'Modifica ' + i.nome, onclick: () => { mostraImprese(ctx, i); scrollTo(0, 0); } }, 'Modifica'),
      el('button', { type: 'button', class: 'btn pericolo', 'aria-label': 'Elimina ' + i.nome, onclick: () => elimina(i) }, 'Elimina')));

  riempi(ctx.main, [
    el('h1', {}, 'Le mie imprese'),
    el('p', { class: 'intro' }, 'Le imprese a cui puoi mandare i preventivi. Le vedi solo tu.'),
    modulo(ctx, daModificare, ricarica, lista),
    lista.length
      ? el('ul', { class: 'elenco' }, lista.map(riga))
      : el('p', { class: 'vuoto' }, 'Non hai ancora nessuna impresa. Scrivi i suoi dati nel modulo qui sopra e premi + Aggiungi impresa.'),
  ]);
}

function modulo(ctx, i, ricarica, lista) {
  const c = {
    nome: campo({ etichetta: 'Nome dell\'impresa', nome: 'nome', valore: i?.nome, required: true }),
    email: campo({ etichetta: 'Email', nome: 'email', tipo: 'email', valore: i?.email }),
    whatsapp: campo({ etichetta: 'Numero WhatsApp', nome: 'whatsapp', tipo: 'tel', valore: i?.whatsapp }),
    telefono: campo({ etichetta: 'Telefono', nome: 'telefono', tipo: 'tel', valore: i?.telefono }),
    note: campo({ etichetta: 'Zona e tipo di lavori (facoltativo)', nome: 'note', valore: i?.note }),
  };
  const salva = el('button', { type: 'submit', class: 'btn' }, i ? 'Salva le modifiche' : '+ Aggiungi impresa');
  let occupato = false;
  async function invia(ev) {
    ev.preventDefault();
    if (occupato) return;
    ctx.avvisa();
    const d = Object.fromEntries(Object.entries(c).map(([k, x]) => [k, x.input.value.trim()]));
    const v = validaImpresa(d);
    Object.entries(c).forEach(([k, x]) => x.errore(v.errori.find((e) => e.campo === k)?.messaggio));
    if (!v.ok) return ctx.main.querySelector('.ko input')?.focus();
    const doppia = impresaDoppia(lista, d, i?.id);
    if (doppia) return ctx.avvisa('ko', `L'impresa "${doppia.nome}" con questo contatto è già nella tua lista. Modifica quella invece di aggiungerne un'altra.`);
    occupato = true; salva.disabled = true;
    const e = await ctx.dati.imprese.salva(i ? { ...d, id: i.id } : d);
    occupato = false; salva.disabled = false;
    if (!e.ok) return ctx.avvisa('ko', e.errore.messaggio); // i dati scritti restano sullo schermo
    ctx.avvisa('ok', i ? 'impresa aggiornata.' : 'impresa aggiunta.');
    ricarica();
  }
  return el('form', { class: 'form riquadro', novalidate: true, onsubmit: invia },
    el('h2', {}, i ? 'Modifica impresa' : 'Nuova impresa'),
    c.nome.riga, c.email.riga, c.whatsapp.riga, c.telefono.riga, c.note.riga,
    el('p', { class: 'aiuto' }, 'Scrivi almeno un modo per contattare l\'impresa: email, WhatsApp o telefono.'),
    el('div', { class: 'azioni' }, i ? el('button', { type: 'button', class: 'btn sec', onclick: ricarica }, 'Annulla') : null, salva));
}
