// Invio all'impresa (passo 3): scelta impresa, condivisione o link, conferma "Ho inviato" (R2, R6).
// L'app non sa se l'invio e' andato a buon fine: lo stato Inviato lo decide solo il consulente.
import { el, riempi, scelta } from '../dom.js';
import { puoInviare, eEmail } from '../../moduli/validazione.js';
import { prossimiStati } from '../../moduli/stati.js';
import { componiEmail, componiWhatsApp, urlMailto, urlWhatsApp } from '../../moduli/messaggi.js';
import { costruisciModelloPdf } from '../../moduli/modelloPdf.js';
import { creaPdf, scaricaPdf, immagineDaLink, MSG_ERRORE_PDF } from '../pdf.js';
import { fotoDi } from './foto-casa.js';
import { condividiFile, puoCondividereFile } from '../condividi.js';

const msgFotoPdf = (n) => `Non riesco a leggere la foto ${n}. Riprova. Oppure crea il PDF senza quella foto.`;
// Errore del PDF in un contenitore di messaggi; se la causa e' una foto offre di crearlo senza.
export function mostraErrorePdf(contenitore, r, riprova) {
  riempi(contenitore, ['Attenzione: ' + r.messaggio, r.fotoKo ? el('button', { type: 'button', class: 'btn sec', onclick: () => riprova(true) }, 'Crea il PDF senza quella foto') : null]);
}

// PDF del preventivo (usato anche da "Crea PDF"). Mai PDF a meta': { ok:true, blob, profilo } o { ok:false, messaggio }.
export async function creaPdfPreventivo(ctx, { casa, voci, numero, creatoIl, senzaFoto = false }) {
  const letto = await ctx.dati.profilo.leggi();
  if (!letto.ok) return { ok: false, messaggio: letto.errore.messaggio };
  if (!letto.dati) return { ok: false, messaggio: 'Prima compila il tuo profilo: vai alla pagina Profilo. Nome, agenzia e contatti compaiono sul PDF.' };
  const p = letto.dati;
  let logo = null; // senza logo o con logo illeggibile il PDF esce lo stesso
  if (typeof p.logo_percorso === 'string') { const l = await ctx.dati.foto.linkTemporaneo(p.logo_percorso); if (l.ok && l.dati) logo = await immagineDaLink(l.dati); }
  // Foto: dal link temporaneo ai dati per jsPDF. Se una non si carica il PDF non esce a meta': errore chiaro.
  const foto = [];
  const fotoCasa = fotoDi(casa);
  for (const [i, f] of fotoCasa.entries()) {
    const l = await ctx.dati.foto.linkTemporaneo(f.percorso);
    const d = l.ok && l.dati ? await immagineDaLink(l.dati) : null;
    if (d) foto.push({ dati: d });
    else if (!senzaFoto) return { ok: false, messaggio: msgFotoPdf(i + 1), fotoKo: i + 1 }; // mai PDF senza foto in silenzio
  }
  try {
    const modello = costruisciModelloPdf({ consulente: { nome: p.nome, agenzia: p.agenzia, telefono: p.telefono, email: p.email, logo }, casa: { ...casa, foto }, voci, numero, creatoIl });
    const r = await creaPdf(modello);
    return r.ok ? { ok: true, blob: r.blob, profilo: p } : { ok: false, messaggio: r.errore.messaggio };
  } catch { return { ok: false, messaggio: MSG_ERRORE_PDF }; }
}

// riga = preventivo gia' salvato (ha id e numero). torna() rimostra il passo 2; salvata(riga) avvisa chi chiama che la riga e' cambiata.
export async function mostraInvio(ctx, { riga, torna, salvata }) {
  let corrente = riga;
  const imprese = await ctx.dati.imprese.elenca();
  if (!imprese.ok) { ctx.avvisa('ko', imprese.errore.messaggio); return torna(); }
  const lista = Array.isArray(imprese.dati) ? imprese.dati : [];
  let pronto = null; // { blob, profilo, impresa } dopo "Prepara l'invio"

  const msg = el('p', { class: 'errore-campo', role: 'alert' });
  const pannello = el('div', { class: 'pannello-invio' });
  const statoBox = el('div', { class: 'stato-invio' });
  const cambiaStato = async (nuovo) => {
    const e = await ctx.dati.preventivi.salva({ ...corrente, stato: nuovo }); // riga intera: non si perde nulla
    if (!e.ok) return ctx.avvisa('ko', e.errore.messaggio);
    corrente = e.dati; salvata?.(corrente); ctx.avvisa('ok', `stato cambiato in "${nuovo}".`); disegnaStato();
  };
  const disegnaStato = () => {
    const prossimi = prossimiStati(corrente.stato);
    riempi(statoBox, [
      el('p', {}, 'Stato del preventivo: ', el('strong', {}, corrente.stato || 'Bozza')),
      pronto && corrente.stato === 'Bozza' && prossimi.includes('Inviato') ? el('div', { class: 'azioni' }, el('button', { type: 'button', class: 'btn', onclick: () => cambiaStato('Inviato') }, 'Ho inviato il preventivo')) : null,
      prossimi.includes('Preso in carico') ? el('div', { class: 'azioni' }, el('button', { type: 'button', class: 'btn sec', onclick: () => cambiaStato('Preso in carico') }, 'L\'impresa lo ha preso in carico'), el('p', { class: 'aiuto' }, 'Premilo solo quando l\'impresa ti conferma che ha accettato il preventivo.')) : null,
    ]);
  };

  const disegnaPannello = () => {
    const { blob, profilo, impresa } = pronto;
    const dati = { preventivo: corrente, consulente: profilo, casa: corrente.casa, impresa: { ...impresa, whatsapp: impresa.whatsapp || impresa.telefono } };
    const email = componiEmail(dati), wa = componiWhatsApp(dati);
    if (email.errore || wa.errore) return riempi(pannello, el('p', { class: 'errore-campo', role: 'alert' }, 'Attenzione: non riesco a preparare il messaggio. Controlla i dati dell\'impresa e del preventivo, poi riprova.'));
    const mail = eEmail(email.a) ? urlMailto(email) : null; // senza email il pulsante sparisce
    const whats = urlWhatsApp(wa);                           // senza numero valido sparisce
    const nome = (corrente.numero ? 'preventivo-' + corrente.numero : 'preventivo-lavori') + '.pdf';
    const file = new File([blob], nome, { type: 'application/pdf' });
    const condivisibile = puoCondividereFile(navigator, file);
    const scarica = () => scaricaPdf(blob, corrente.casa?.indirizzo);
    const condividi = async () => {
      const esito = await condividiFile(navigator, { file, titolo: email.oggetto, testo: wa.testo });
      if (esito === 'non-supportato') riempi(msg, 'Attenzione: la condivisione non funziona su questo dispositivo. Usa Scrivi l\'email o Apri WhatsApp, poi allega il PDF scaricato.');
    };
    prepara.className = 'btn sec'; // un solo bottone principale alla volta
    riempi(pannello, [
      el('h2', {}, 'Manda il preventivo a ' + impresa.nome),
      condivisibile ? el('p', { class: 'aiuto' }, 'Tocca Condividi con il PDF. Si apre il menu del telefono: scegli Email o WhatsApp. Il PDF arriva già nel messaggio.')
        : el('div', { class: 'avviso' }, el('strong', {}, 'Allega il PDF a mano'), // da rivedere redattore
          el('p', {}, 'Da questo dispositivo il PDF non si allega da solo. Tocca Scrivi l\'email o Apri WhatsApp: il PDF viene scaricato. Poi allegalo tu al messaggio.')),
      el('div', { class: 'azioni-riga invio-botts' },
        condivisibile ? el('button', { type: 'button', class: 'btn', onclick: condividi }, 'Condividi con il PDF') : null,
        mail ? el('a', { class: 'btn', href: mail, onclick: scarica }, 'Scrivi l\'email') : null,
        whats ? el('a', { class: 'btn', href: whats, target: '_blank', rel: 'noopener', onclick: scarica }, 'Apri WhatsApp') : null,
        el('button', { type: 'button', class: 'btn sec', onclick: scarica }, 'Scarica il PDF')),
      el('p', { class: 'aiuto' }, 'Quando hai mandato il messaggio, premi Ho inviato il preventivo. L\'app non può saperlo da sola.'),
    ]);
    disegnaStato();
  };

  const sel = scelta({ etichetta: 'A quale impresa lo mandi?', nome: 'impresa', valore: '', opzioni: [['', 'Scegli un\'impresa…'], ...lista.map((i) => [i.id, i.nome])] });
  const prepara = el('button', { type: 'button', class: 'btn' }, 'Prepara l\'invio');
  prepara.addEventListener('click', async () => {
    const impresa = lista.find((i) => String(i.id) === sel.input.value);
    if (!impresa) { riempi(msg, 'Attenzione: scegli a quale impresa mandare il preventivo.'); return sel.input.focus(); }
    const esito = puoInviare({ preventivo: corrente, impresa });
    if (!esito.ok) { riempi(msg, 'Attenzione: ' + esito.motivi.join(' ')); return; }
    riempi(msg, []); prepara.disabled = true;
    const fine = (t) => { prepara.disabled = false; riempi(msg, 'Attenzione: ' + t); };
    const crea = (senzaFoto) => creaPdfPreventivo(ctx, { casa: corrente.casa, voci: corrente.voci, numero: corrente.numero, creatoIl: corrente.creato_il || new Date(), senzaFoto });
    // l'impresa scelta si salva insieme al preventivo
    const e = await ctx.dati.preventivi.salva({ ...corrente, impresa_id: impresa.id });
    if (!e.ok) return fine(e.errore.messaggio);
    corrente = e.dati; salvata?.(corrente);
    const ok = (p) => { pronto = { blob: p.blob, profilo: p.profilo, impresa }; prepara.disabled = false; riempi(msg, []); disegnaPannello(); };
    const p = await crea(false);
    if (!p.ok) { prepara.disabled = false; return mostraErrorePdf(msg, p, async (senza) => { const q = await crea(senza); return q.ok ? ok(q) : mostraErrorePdf(msg, q, () => {}); }); }
    pronto = { blob: p.blob, profilo: p.profilo, impresa }; prepara.disabled = false;
    disegnaPannello();
  });
  // se si cambia impresa, il pannello precedente non vale piu'
  const azzera = () => { pronto = null; prepara.className = 'btn'; riempi(pannello, []); disegnaStato(); riempi(msg, []); };
  sel.input.addEventListener('change', azzera);

  disegnaStato();
  riempi(ctx.main, [
    el('p', { class: 'passo' }, 'Passo 3 di 3'),
    el('h1', {}, 'Invia all\'impresa'),
    lista.length === 0
      ? el('p', { class: 'vuoto' }, 'Non hai ancora nessuna impresa. Aggiungine una nella pagina Imprese, poi torna qui (il preventivo è già salvato).')
      : el('div', { class: 'form' }, sel.riga,
        msg, el('div', { class: 'azioni' }, prepara)),
    pannello, statoBox,
    el('div', { class: 'azioni basso' }, el('button', { type: 'button', class: 'btn sec', onclick: torna }, 'Indietro'), el('a', { class: 'btn sec', href: '#/preventivi' }, 'Torna ai preventivi')),
  ]);
}
