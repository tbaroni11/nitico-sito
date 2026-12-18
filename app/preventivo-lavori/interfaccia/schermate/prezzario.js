// Prezzario: prezzi base (sola lettura) + i prezzi e lavori del consulente, che prevalgono. Importi IVA esclusa.
import { el, riempi, campo, scelta, conferma } from '../dom.js';
import { eFuoriData, importaCsv } from '../../moduli/prezzi.js';
import { UNITA } from '../../moduli/catalogo.js';
import { NOTA_IVA } from '../../testi/avvertenza.js';
import { elencoLavori, righePrezzario, prezzoDaModulo, rigaDaPrezzo, nuovoLavoroProprio, euro, euroCampo, oggiISO, ETICHETTA_UNITA } from '../logica.js';

export async function mostraPrezzario(ctx, stato = {}) {
  const [lc, pc, pb] = await Promise.all([ctx.dati.lavoriConsulente.elenca(), ctx.dati.prezziConsulente.elenca(), ctx.dati.prezziBase()]);
  const guasto = [lc, pc, pb].find((x) => !x.ok);
  if (guasto) { ctx.avvisa('ko', guasto.errore.messaggio); return riempi(ctx.main, el('h1', {}, 'Prezzi')); }
  const lavori = elencoLavori(lc.dati);
  const righe = righePrezzario(lavori, pc.dati, pb.dati);
  const ricarica = (nuovoStato = {}) => mostraPrezzario(ctx, nuovoStato);
  const oggi = oggiISO();

  const togliPrezzo = async (r) => {
    if (!await conferma({ titolo: 'Togliere il tuo prezzo?', testo: `Per "${r.lavoro.nome}" tornerà il prezzo base, se c'è.` })) return;
    const e = await ctx.dati.prezziConsulente.elimina(r.proprio.id);
    if (!e.ok) return ctx.avvisa('ko', e.errore.messaggio);
    ctx.avvisa('ok', 'prezzo tolto.'); ricarica();
  };
  const togliLavoro = async (r) => {
    if (!await conferma({ titolo: 'Togliere questo lavoro?', testo: `"${r.lavoro.nome}" e il suo prezzo spariscono dal tuo elenco. I preventivi già fatti restano uguali.` })) return;
    if (r.proprio) { const p = await ctx.dati.prezziConsulente.elimina(r.proprio.id); if (!p.ok) return ctx.avvisa('ko', p.errore.messaggio); }
    const e = await ctx.dati.lavoriConsulente.elimina(r.lavoro.rigaId);
    if (!e.ok) return ctx.avvisa('ko', e.errore.messaggio);
    ctx.avvisa('ok', 'lavoro tolto.'); ricarica();
  };

  const cella = (nome, ...figli) => el('td', { 'data-label': nome }, ...figli);
  const prezzoCelle = (p, chiave) => cella(chiave, p ? el('span', { class: 'num' }, euro(p[chiave === 'Minimo' ? 'min' : chiave === 'Medio' ? 'med' : 'max'])) : '');
  const rigaTab = (r) => {
    const p = r.prezzo;
    const vecchio = p && eFuoriData(p, oggi);
    return el('tr', {},
      cella('Lavoro', el('strong', {}, r.lavoro.nome), el('span', { class: 'sec' }, ETICHETTA_UNITA[r.lavoro.unita] || r.lavoro.unita)),
      p ? [prezzoCelle(p, 'Minimo'), prezzoCelle(p, 'Medio'), prezzoCelle(p, 'Massimo')]
        : el('td', { 'data-label': 'Prezzo', colspan: 3 }, el('span', { class: 'sec' }, r.unitaDiversa ? 'Il prezzo salvato ha un\'unità diversa da quella del lavoro: correggilo.' : 'Prezzo da richiedere (non c\'è ancora un prezzo per questo lavoro)')),
      cella('Origine e fonte', el('div', { class: 'origine' },
        p ? el('span', { class: 'tag ' + (p.origine === 'consulente' ? 'mio' : '') }, p.origine === 'consulente' ? 'Il tuo prezzo' : 'Prezzo base') : null,
        p ? el('span', { class: 'sec data' }, 'Rilevato il ' + p.data.split('-').reverse().join('/')) : null,
        vecchio ? el('span', { class: 'vecchio' }, 'Prezzo vecchio: controlla che sia ancora giusto.') : null,
        p ? el('details', {}, el('summary', {}, 'Fonte'), el('span', { class: 'fonte' }, p.fonte)) : null)),
      cella('Azioni', el('div', { class: 'azioni-riga' },
        el('button', { type: 'button', class: 'btn sec', 'aria-label': (r.proprio ? 'Modifica il tuo prezzo per ' : 'Imposta il tuo prezzo per ') + r.lavoro.nome, onclick: () => { ricarica({ modifica: r.lavoro.id }); scrollTo(0, 0); } }, r.proprio ? 'Modifica il mio prezzo' : 'Imposta il mio prezzo'),
        r.proprio ? el('button', { type: 'button', class: 'btn pericolo', 'aria-label': 'Togli il tuo prezzo per ' + r.lavoro.nome, onclick: () => togliPrezzo(r) }, 'Togli il mio prezzo') : null,
        r.lavoro.proprio ? el('button', { type: 'button', class: 'btn pericolo', 'aria-label': 'Togli il lavoro ' + r.lavoro.nome, onclick: () => togliLavoro(r) }, 'Togli lavoro') : null)));
  };

  const inModifica = righe.find((r) => r.lavoro.id === stato.modifica);
  riempi(ctx.main, [
    el('h1', {}, 'Prezzi'),
    el('p', { class: 'intro' }, 'Qui vedi quanto costa ogni lavoro. Minimo e massimo sono il caso più economico e quello più caro. Il medio è la stima più probabile. Se imposti un tuo prezzo, l\'app usa il tuo al posto di quello base. ' + NOTA_IVA),
    inModifica ? moduloPrezzo(ctx, inModifica, oggi, ricarica) : null,
    el('div', { class: 'scorri' }, el('table', { class: 'tab' },
      el('caption', { class: 'solo-sr' }, 'Prezzi dei lavori, IVA esclusa'),
      el('thead', {}, el('tr', {}, ['Lavoro', 'Minimo', 'Medio', 'Massimo', 'Origine e fonte', 'Azioni'].map((t) => el('th', { scope: 'col' }, t)))),
      el('tbody', {}, righe.map(rigaTab)))),
    moduloLavoro(ctx, ricarica),
    moduloCsv(ctx, righe, ricarica),
  ]);
}

function moduloPrezzo(ctx, r, oggi, ricarica) {
  const p = r.proprio || r.prezzo; // parte dal prezzo che vale adesso, se c'e'
  const c = {
    min: campo({ etichetta: 'Minimo', nome: 'min', valore: euroCampo(p?.min), unita: '€', inputmode: 'decimal', required: true }),
    med: campo({ etichetta: 'Medio', nome: 'med', valore: euroCampo(p?.med), unita: '€', inputmode: 'decimal', required: true }),
    max: campo({ etichetta: 'Massimo', nome: 'max', valore: euroCampo(p?.max), unita: '€', inputmode: 'decimal', required: true }),
    fonte: campo({ etichetta: 'Fonte (facoltativa)', nome: 'fonte', valore: r.proprio?.fonte !== 'prezzario consulente' ? r.proprio?.fonte : '', aiuto: 'Se la lasci vuota scrive "prezzario consulente".' }),
  };
  const salva = el('button', { type: 'submit', class: 'btn' }, 'Salva il mio prezzo');
  let occupato = false;
  const invia = async (ev) => {
    ev.preventDefault();
    if (occupato) return;
    ctx.avvisa(); Object.values(c).forEach((x) => x.errore(''));
    const v = prezzoDaModulo({ lavoro: r.lavoro, min: c.min.input.value, med: c.med.input.value, max: c.max.input.value, fonte: c.fonte.input.value }, oggi);
    if (!v.ok) { c.min.errore(v.errori.join(' ')); return c.min.input.focus(); }
    occupato = true; salva.disabled = true;
    const riga = rigaDaPrezzo(v.prezzo);
    const e = await ctx.dati.prezziConsulente.salva(r.proprio ? { ...riga, id: r.proprio.id } : riga);
    occupato = false; salva.disabled = false;
    if (!e.ok) return ctx.avvisa('ko', e.errore.messaggio);
    ctx.avvisa('ok', 'prezzo salvato.'); ricarica();
  };
  return el('form', { class: 'form riquadro', novalidate: true, onsubmit: invia },
    el('h2', {}, 'Il mio prezzo: ' + r.lavoro.nome),
    el('p', { class: 'aiuto' }, `Importi in euro, ${ETICHETTA_UNITA[r.lavoro.unita] || r.lavoro.unita}, IVA esclusa. Scrivi ad esempio 12,50. La data di oggi viene registrata da sola.`),
    c.min.riga, c.med.riga, c.max.riga, c.fonte.riga,
    el('div', { class: 'azioni' }, el('button', { type: 'button', class: 'btn sec', onclick: () => ricarica() }, 'Annulla'), salva));
}

function moduloLavoro(ctx, ricarica) {
  const nome = campo({ etichetta: 'Nome del lavoro', nome: 'nome', required: true });
  const unita = scelta({ etichetta: 'Come si calcola', nome: 'unita', valore: 'a_corpo', opzioni: UNITA.map((u) => [u, ETICHETTA_UNITA[u]]) });
  const gruppo = campo({ etichetta: 'Gruppo (facoltativo)', nome: 'gruppo', aiuto: 'Ad esempio "Esterni". Se vuoto: "I miei lavori".' });
  const salva = el('button', { type: 'submit', class: 'btn' }, '+ Aggiungi lavoro');
  const invia = async (ev) => {
    ev.preventDefault(); ctx.avvisa(); nome.errore('');
    const n = nuovoLavoroProprio({ nome: nome.input.value, unita: unita.input.value, gruppo: gruppo.input.value });
    if (!n.ok) { nome.errore(n.errore.messaggio); return nome.input.focus(); }
    salva.disabled = true;
    const e = await ctx.dati.lavoriConsulente.salva({ lavoro: n.lavoro });
    salva.disabled = false;
    if (!e.ok) return ctx.avvisa('ko', e.errore.messaggio);
    ctx.avvisa('ok', 'lavoro aggiunto. Ora imposta il suo prezzo nell\'elenco.'); ricarica();
  };
  return el('form', { class: 'form riquadro', novalidate: true, onsubmit: invia },
    el('h2', {}, 'Aggiungi un lavoro mio'), nome.riga, unita.riga, gruppo.riga, el('div', { class: 'azioni' }, salva));
}

function moduloCsv(ctx, righe, ricarica) {
  const file = el('input', { id: 'csv', type: 'file', accept: '.csv,text/csv,text/plain', class: 'solo-sr' }); // nascosto in modo accessibile: al suo posto il bottone-etichetta
  const nomeFile = el('span', { class: 'aiuto' });
  const esito = el('div', { class: 'esito', 'aria-live': 'polite' });
  let pronte = [];
  const importa = el('button', { type: 'button', class: 'btn', hidden: true }, 'Importa');
  file.addEventListener('change', async () => {
    pronte = []; importa.hidden = true; riempi(esito, []);
    riempi(nomeFile, file.files[0]?.name || '');
    if (!file.files[0]) return;
    let testo;
    try { testo = await file.files[0].text(); } catch { return riempi(esito, el('p', { class: 'errore-campo' }, 'Attenzione: non riesco a leggere il file. Salvalo come CSV e riprova.')); }
    const r = importaCsv(testo);
    pronte = r.righe;
    riempi(esito, [
      el('p', {}, `${r.righe.length} prezzi pronti da importare, ${r.errori.length} righe scartate.`),
      r.errori.length ? el('ul', { class: 'errori' }, r.errori.map((e) => el('li', {}, `Riga ${e.riga}: ${e.motivo}`))) : null,
      r.errori.length ? el('p', { class: 'aiuto' }, 'Correggi il file e caricalo di nuovo, oppure importa solo le righe giuste.') : null]);
    importa.textContent = `Importa ${r.righe.length} prezzi`; importa.hidden = !r.righe.length;
  });
  importa.addEventListener('click', async () => {
    importa.disabled = true; ctx.avvisa();
    let fatti = 0;
    for (const p of pronte) { // si ferma al primo errore e dice quanti sono entrati
      const esistente = righe.find((x) => x.lavoro.id === p.lavoroId)?.proprio;
      const riga = rigaDaPrezzo(p);
      const e = await ctx.dati.prezziConsulente.salva(esistente ? { ...riga, id: esistente.id } : riga);
      if (!e.ok) { importa.disabled = false; return ctx.avvisa('ko', `${e.errore.messaggio} Importati ${fatti} prezzi su ${pronte.length}: puoi ripetere l'importazione.`); }
      fatti++;
    }
    ctx.avvisa('ok', `${fatti} prezzi importati.`); ricarica();
  });
  return el('section', { class: 'form riquadro' },
    el('h2', {}, 'Importa un tuo prezzario (CSV)'),
    el('p', { class: 'aiuto' }, 'Il file deve avere sei colonne separate da punto e virgola (;): lavoro; unità; minimo; medio; massimo; fonte. Importi in euro, ad esempio 12,50, IVA esclusa. Unità ammesse: ' + UNITA.join(', ') + '. Da Excel: scegli Salva con nome e poi il formato CSV.'),
    el('div', { class: 'fr' }, el('span', { class: 'etichetta' }, 'File CSV'), file, el('div', { class: 'riga-add' }, el('label', { class: 'btn sec', for: 'csv' }, 'Scegli il file CSV'), nomeFile)),
    esito, el('div', { class: 'azioni' }, importa));
}
