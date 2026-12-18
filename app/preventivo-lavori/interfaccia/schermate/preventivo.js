// Nuovo / modifica preventivo: passo 1 casa, passo 2 lavori con riepilogo. Nessun calcolo qui: calcolano i moduli.
import { el, riempi, campo, conferma } from '../dom.js';
import { trovaLavoro } from '../../moduli/catalogo.js';
import { calcolaPreventivo } from '../../moduli/calcolo.js';
import { calcolaDaScelte, ricalcolaDaBozza, scelteDaVoci } from '../../moduli/serializzazione.js';
import { scaricaPdf } from '../pdf.js';
import { creaPdfPreventivo, mostraErrorePdf, mostraInvio } from './invio.js';
import { sezioneFoto, fotoDi } from './foto-casa.js';
import { AVVERTENZA_TITOLO, AVVERTENZA_TESTO, NOTA_IVA } from '../../testi/avvertenza.js';
import { elencoLavori, prezzoDaRiga, casaDaModulo, controllaPasso1, controllaParametro, valorePredefinito, righeRiepilogo, rigaPreventivo, ETICHETTA_UNITA } from '../logica.js';

const CAMPI = [['indirizzo', 'Indirizzo', 'text', ''], ['mq', 'Metri quadri', 'text', 'mq'], ['piano', 'Piano', 'text', ''], ['bagni', 'Numero di bagni', 'text', ''], ['locali', 'Numero di locali', 'text', ''], ['anno', 'Anno di costruzione', 'text', '']];
const NUMERICI = ['mq', 'bagni', 'locali', 'anno'];
const testoDi = (v) => (v === undefined || v === null ? '' : String(v).replace('.', ','));

export async function mostraPreventivo(ctx) {
  const id = ctx.arg || null;
  const [lc, pc, pb, vecchiaR] = await Promise.all([ctx.dati.lavoriConsulente.elenca(), ctx.dati.prezziConsulente.elenca(), ctx.dati.prezziBase(), id ? ctx.dati.preventivi.leggi(id) : { ok: true, dati: null }]);
  const guasto = [lc, pc, pb, vecchiaR].find((x) => !x.ok);
  if (guasto) { ctx.avvisa('ko', guasto.errore.messaggio); return riempi(ctx.main, el('h1', {}, 'Preventivo')); }
  if (id && !vecchiaR.dati) { ctx.dopo = ['ko', 'preventivo non trovato: potrebbe essere stato eliminato.']; return ctx.vai('preventivi'); }
  let vecchia = vecchiaR.dati; // si aggiorna quando l'invio salva il preventivo (numero, stato)
  const lavori = elencoLavori(lc.dati);
  const prezzi = { lavori, consulente: pc.dati.map(prezzoDaRiga).filter(Boolean), base: pb.dati.map(prezzoDaRiga).filter(Boolean) };

  const st = {
    campi: Object.fromEntries(CAMPI.map(([k]) => [k, testoDi(vecchia?.casa?.[k])])),
    casa: vecchia?.casa || {},
    voci: Array.isArray(vecchia?.voci) ? vecchia.voci : [], // prezzi congelati: si ricalcolano solo su richiesta
    invalidi: new Set(), occupato: false,
    foto: fotoDi(vecchia?.casa), nuove: new Set(), daTogliere: [], attesa: Promise.resolve(), // foto: vedi foto-casa.js
  };
  const calcolaUna = (v) => calcolaDaScelte([{ lavoroId: v.lavoroId, parametri: v.parametri }], st.casa, prezzi).voci[0] || v;

  // ---------- passo 1
  function passo1() {
    const c = Object.fromEntries(CAMPI.map(([k, et, tipo, unita]) => [k, campo({ etichetta: et, aiuto: k === 'locali' ? 'Conta camere, soggiorno e cucina; non contare bagni e corridoi.' : '', // da rivedere redattore
 nome: k, tipo, valore: st.campi[k], unita, inputmode: NUMERICI.includes(k) ? 'decimal' : null, autocomplete: 'off' })]));
    const tutti = c;
    const avanti = async (ev) => {
      ev.preventDefault(); ctx.avvisa();
      await st.attesa; // foto in caricamento: prima si finisce, cosi' entra nel preventivo Object.values(tutti).forEach((x) => x.errore(''));
      const campi = Object.fromEntries(CAMPI.map(([k]) => [k, c[k].input.value]));
      Object.assign(st.campi, campi);
      const casa = casaDaModulo(campi, { foto: st.foto });
      const esito = controllaPasso1(casa);
      if (!esito.ok) { esito.errori.forEach((e) => tutti[e.campo]?.errore(e.messaggio)); return tutti[esito.errori[0].campo]?.input.focus(); }
      const cambiata = ['mq', 'bagni'].some((k) => casa[k] !== st.casa[k]);
      st.casa = casa;
      if (cambiata && st.voci.length) { // la quantità di alcuni lavori dipende dalla casa
        st.voci = st.voci.map(calcolaUna);
        ctx.avvisa('ok', 'Hai cambiato i dati della casa: i costi sono stati ricalcolati con i prezzi di oggi.');
      }
      passo2(); scrollTo(0, 0);
    };
    riempi(ctx.main, [
      el('p', { class: 'passo' }, 'Passo 1 di 3'),
      el('h1', {}, vecchia ? 'Modifica preventivo' : 'Nuovo preventivo'),
      el('p', { class: 'intro' }, 'Scrivi i dati della casa. Servono metri quadri, piano, numero di bagni e anno di costruzione; il resto è facoltativo.'),
      el('form', { class: 'form', novalidate: true, onsubmit: avanti },
        el('h2', {}, 'La casa'), el('p', { class: 'aiuto' }, 'Scrivi i numeri, ad esempio 85 per 85 metri quadri. Se scrivi anche "mq" va bene lo stesso.'), CAMPI.map(([k]) => c[k].riga),
        sezioneFoto(ctx, st),
        el('div', { class: 'azioni' }, el('a', { class: 'btn sec', href: '#/preventivi', onclick: async (ev) => { ev.preventDefault(); await st.attesa; await Promise.all([...st.nuove].map((f) => ctx.dati.foto.elimina(f))); st.nuove.clear(); ctx.vai('preventivi'); } }, 'Annulla'), el('button', { type: 'submit', class: 'btn' }, 'Avanti'))),
    ]);
  }

  // ---------- passo 2
  function passo2() {
    const aside = el('aside', { class: 'riepilogo', 'aria-label': 'Riepilogo dei costi' });
    const elencoCard = el('div', { class: 'cards' });
    const msgSalva = el('p', { class: 'errore-campo', role: 'alert' });
    const pdfBtn = el('button', { type: 'button', class: 'btn sec', disabled: true, 'aria-describedby': 'pdf-nota' }, 'Crea PDF');
    const inviaBtn = el('button', { type: 'button', class: 'btn', disabled: true }, 'Invia all\'impresa');
    const pdfNota =el('p', { id: 'pdf-nota', class: 'aiuto' });

    const disegnaRiepilogo = () => {
      const { righe, totale, daRichiedere } = righeRiepilogo(st.voci);
      pdfBtn.disabled = st.occupato; inviaBtn.disabled = !st.voci.length || st.occupato; // Crea PDF resta attivo: senza lavori dice cosa manca
      riempi(pdfNota, st.voci.length ? 'Crea PDF salva il preventivo (come bozza, se è nuovo) e scarica il PDF sul tuo dispositivo. Invia all\'impresa lo salva e ti guida nell\'invio.'
        : 'Per creare il PDF e inviarlo all\'impresa scegli almeno un lavoro.');
      riempi(aside, [
        el('h2', {}, 'Riepilogo'),
        el('p', { class: 'aiuto' }, 'Minimo e massimo sono il caso più economico e quello più caro. Il medio è la stima più probabile.'),
        totale ? el('div', { class: 'totale' }, el('span', { class: 'et' }, 'Spesa stimata, valore medio'), el('p', { class: 'grande' }, totale.med.replace(' €', ''), el('small', {}, '€')),
          el('p', { class: 'sec' }, `Da ${totale.min} a ${totale.max}. ${NOTA_IVA}`))
          : el('p', { class: 'sec' }, st.voci.length ? 'Nessun lavoro con prezzo: non c\'è ancora un totale.' : 'Aggiungi almeno un lavoro per vedere i costi.'),
        righe.length ? el('ul', { class: 'voci' }, righe.map((x) => el('li', {},
          el('strong', {}, x.nome), el('span', { class: 'sec' }, x.misura),
          x.ok ? el('span', { class: 'mmm' }, `Min ${x.min} · Medio ${x.med} · Max ${x.max}`) : el('span', { class: 'da-richiedere' }, 'Prezzo da richiedere')))) : null,
        daRichiedere.length ? el('p', { class: 'sec' }, `Le voci "da richiedere" non sono nel totale: ${daRichiedere.join(', ')}.`) : null,
        el('div', { class: 'avviso' }, el('strong', {}, AVVERTENZA_TITOLO), el('p', {}, AVVERTENZA_TESTO)),
      ]);
    };

    const card = (v, i) => {
      const lavoro = trovaLavoro(v.lavoroId, lavori);
      const params = v.parametri || {};
      const campi = (lavoro ? lavoro.parametri : []).map((par) => {
        const f = campo({ etichetta: par.etichetta, nome: par.chiave, valore: testoDi(params[par.chiave] ?? valorePredefinito(par, st.casa)), inputmode: 'decimal', autocomplete: 'off',
          aiuto: valorePredefinito(par, st.casa) === undefined ? `Scrivi ${par.etichetta.toLowerCase()} per calcolare il prezzo.` : '' });
        f.input.addEventListener('input', () => {
          const e = controllaParametro(par, f.input.value);
          const chiave = `${i}.${par.chiave}`;
          f.errore(e.ok ? '' : e.messaggio);
          if (!e.ok) return st.invalidi.add(chiave);
          st.invalidi.delete(chiave);
          const nuovi = { ...(st.voci[i].parametri || {}) };
          if (e.valore === undefined) delete nuovi[par.chiave]; else nuovi[par.chiave] = e.valore;
          st.voci[i] = calcolaUna({ ...st.voci[i], parametri: nuovi }); disegnaRiepilogo();
        });
        return f.riga;
      });
      return el('div', { class: 'card' },
        el('div', { class: 'card-testa' }, el('strong', {}, v.nome || 'Lavoro'), el('span', { class: 'sec' }, ETICHETTA_UNITA[v.unita] || ''),
          el('button', { type: 'button', class: 'btn pericolo', 'aria-label': 'Togli ' + (v.nome || 'il lavoro'), onclick: () => { st.voci.splice(i, 1); st.invalidi.clear(); disegnaCards(); disegnaRiepilogo(); } }, 'Togli')),
        lavoro ? campi : el('p', { class: 'sec' }, 'Questo lavoro non è più nel tuo elenco: il costo resta quello salvato.'));
    };

    function disegnaCards() {
      const scelti = new Set(st.voci.map((v) => v.lavoroId));
      const gruppi = [...new Set(lavori.map((l) => l.gruppo || 'Altro'))];
      const sel = el('select', { id: 'nuovo-lavoro', name: 'lavoro' }, el('option', { value: '' }, 'Scegli un lavoro…'),
        gruppi.map((g) => el('optgroup', { label: g }, lavori.filter((l) => (l.gruppo || 'Altro') === g && !scelti.has(l.id)).map((l) => el('option', { value: l.id }, l.nome)))));
      const aggiungi = () => {
        const l = trovaLavoro(sel.value, lavori);
        if (!l) return sel.focus();
        st.voci.push(calcolaUna({ lavoroId: l.id, parametri: {} }));
        disegnaCards(); disegnaRiepilogo();
      };
      riempi(elencoCard, [
        el('div', { class: 'fr' }, el('label', { for: 'nuovo-lavoro' }, 'Lavoro da aggiungere'), el('span', { class: 'cella' }, sel)),
        el('div', { class: 'azioni' }, el('button', { type: 'button', class: 'btn sec', onclick: aggiungi }, 'Aggiungi il lavoro')),
        st.voci.length ? st.voci.map(card) : el('p', { class: 'vuoto' }, 'Nessun lavoro scelto. Scegli il primo dal menu qui sopra.'),
        el('p', { class: 'aiuto' }, 'Manca un lavoro? Aggiungilo come lavoro tuo nella pagina Prezzi, poi torna qui (salva prima la bozza).'),
      ]);
    }

    const aggiorna = async () => {
      if (!await conferma({ titolo: 'Aggiornare i prezzi?', azione: 'Sì, aggiorna', pericolo: false, testo: 'I costi di tutti i lavori verranno ricalcolati con i prezzi di oggi. Un PDF già inviato non cambia.' })) return;
      const nuovo = ricalcolaDaBozza({ casa: st.casa, voci: st.voci }, prezzi);
      st.voci = nuovo.voci; disegnaCards(); disegnaRiepilogo();
      ctx.avvisa('ok', 'prezzi aggiornati. Salva il preventivo per tenerli.');
    };

    const salvaOra = async () => {
      const e = await ctx.dati.preventivi.salva(rigaPreventivo({ casa: st.casa, calcolo: { voci: st.voci, totale: calcolaPreventivo(st.voci).totale }, vecchia }));
      if (!e.ok) return e;
      st.nuove.clear();
      for (const f of st.daTogliere.splice(0)) await ctx.dati.foto.elimina(f); // foto tolte: via anche il file
      return e;
    };
    const salva = el('button', { type: 'button', class: 'btn sec' }, vecchia ? 'Salva le modifiche' : 'Salva come bozza');
    salva.addEventListener('click', async () => {
      if (st.occupato) return;
      if (st.invalidi.size) { riempi(msgSalva, 'Attenzione: correggi i numeri segnati in rosso prima di salvare.'); return; }
      riempi(msgSalva, []); st.occupato = true; salva.disabled = true;
      const e = await salvaOra();
      st.occupato = false; salva.disabled = false;
      if (!e.ok) return ctx.avvisa('ko', e.errore.messaggio); // i dati restano sullo schermo
      ctx.dopo = ['ok', vecchia ? 'modifiche salvate.' : 'preventivo salvato come bozza.']; ctx.vai('preventivi');
    });

    pdfBtn.addEventListener('click', async () => {
      if (st.occupato) return;
      if (!st.voci.length) { riempi(msgSalva, 'Attenzione: scegli almeno un lavoro prima di creare il PDF.'); return; }
      if (st.invalidi.size) { riempi(msgSalva, 'Attenzione: correggi i numeri segnati in rosso prima di creare il PDF.'); return; }
      riempi(msgSalva, []); st.occupato = true; pdfBtn.disabled = true;
      const fine = (tipo, testo) => { st.occupato = false; pdfBtn.disabled = false; ctx.avvisa(tipo, testo); };
      const e = await salvaOra(); // prima si salva (bozza se nuovo): cosi' il numero c'e' e il lavoro non si perde (R34)
      if (!e.ok) return fine('ko', 'Non sono riuscito a salvare il preventivo, quindi il PDF non è stato creato. ' + e.errore.messaggio);
      vecchia = e.dati;
      const crea = async (senzaFoto) => {
        riempi(msgSalva, []); st.occupato = true; pdfBtn.disabled = true;
        const r = await creaPdfPreventivo(ctx, { casa: st.casa, voci: st.voci, numero: vecchia?.numero, creatoIl: vecchia?.creato_il || new Date(), senzaFoto });
        if (!r.ok) { st.occupato = false; pdfBtn.disabled = false; return r.fotoKo ? mostraErrorePdf(msgSalva, r, crea) : ctx.avvisa('ko', r.messaggio); } // mai PDF a metà: niente viene scaricato
        scaricaPdf(r.blob, st.casa.indirizzo);
        fine('ok', 'Preventivo salvato e PDF creato: lo trovi nella cartella Download (File scaricati) del tuo telefono o PC.');
      };
      await crea(false);
    });

    // Invio: prima si salva (serve il numero di stima), poi passo 3.
    inviaBtn.addEventListener('click', async () => {
      if (st.occupato || !st.voci.length) return;
      if (st.invalidi.size) { riempi(msgSalva, 'Attenzione: correggi i numeri segnati in rosso prima di inviare.'); return; }
      riempi(msgSalva, []); st.occupato = true; inviaBtn.disabled = true;
      const e = await salvaOra();
      st.occupato = false; inviaBtn.disabled = false;
      if (!e.ok) return ctx.avvisa('ko', e.errore.messaggio); // i dati restano sullo schermo
      vecchia = e.dati;
      mostraInvio(ctx, { riga: vecchia, torna: () => { passo2(); scrollTo(0, 0); }, salvata: (r) => { vecchia = r; } });
      scrollTo(0, 0);
    });

    disegnaCards(); disegnaRiepilogo();
    riempi(ctx.main, [
      el('p', { class: 'passo' }, 'Passo 2 di 3'),
      el('h1', {}, 'Quali lavori servono?'),
      el('p', { class: 'intro' }, `${st.casa.indirizzo ? st.casa.indirizzo + '. ' : ''}Scegli i lavori dal menu. I costi si aggiornano nel riquadro Riepilogo.`),
      el('div', { class: 'due-col' }, el('div', {}, elencoCard,
        st.voci.length && vecchia ? el('div', { class: 'azioni' }, el('button', { type: 'button', class: 'btn sec', onclick: aggiorna }, 'Aggiorna prezzi')) : null), aside),
      msgSalva,
      el('div', { class: 'azioni basso p2' },
        el('button', { type: 'button', class: 'btn sec', onclick: () => { passo1(); scrollTo(0, 0); } }, 'Indietro'),
        pdfBtn, salva, inviaBtn),
      pdfNota,
    ]);
  }

  passo1();
}
