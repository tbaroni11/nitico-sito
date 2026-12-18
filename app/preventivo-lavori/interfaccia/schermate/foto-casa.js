// Foto della casa (facoltative) nel passo 1. Ogni foto viene ridotta nel browser (immagini.js) e caricata subito nella cartella dell'utente.
// st.foto = [{percorso}], st.nuove = file caricati in questa sessione e non ancora salvati, st.daTogliere = file di foto salvate che si cancellano al salvataggio.
import { el, riempi } from '../dom.js';
import { preparaImmagine, FOTO, MSG_IMG } from '../immagini.js';

export const fotoDi = (casa) => (Array.isArray(casa?.foto) ? casa.foto : []).map((x) => (typeof x === 'string' ? { percorso: x } : x)).filter((x) => typeof x?.percorso === 'string');

export function sezioneFoto(ctx, st) {
  const lista = el('div', { class: 'foto-griglia' });
  const msg = el('p', { class: 'errore-campo', role: 'alert' });
  const scelta = el('input', { id: 'foto-casa', type: 'file', accept: 'image/png,image/jpeg,image/webp', multiple: true, class: 'solo-sr' }); // nascosto in modo accessibile: al suo posto il bottone-etichetta
  const conteggio = el('span', { class: 'aiuto' });
  const aggiungiBtn = el('div', { class: 'riga-add' }, el('label', { class: 'btn sec', for: 'foto-casa' }, 'Aggiungi foto'), conteggio);  let occupato = false;

  async function togli(f) {
    if (st.nuove.has(f.percorso)) { // mai salvata: si toglie subito anche dall'archivio
      const r = await ctx.dati.foto.elimina(f.percorso);
      if (!r.ok) return riempi(msg, 'Attenzione: ' + r.errore.messaggio);
      st.nuove.delete(f.percorso);
    } else st.daTogliere.push(f.percorso); // gia' nel preventivo salvato: si toglie dall'archivio solo quando salvi
    st.foto = st.foto.filter((x) => x !== f);
    riempi(msg, []); disegna();
  }

  // st.attesa: promessa del caricamento in corso; Annulla e Avanti la aspettano (niente file orfani).
  function aggiungi() {
    if (occupato) return;
    const files = [...scelta.files]; scelta.value = '';
    if (!files.length) return; // evento doppio: il messaggio in corso resta
    st.attesa = lavora(files);
  }
  async function lavora(files) {
    riempi(msg, []);
    occupato = true; scelta.disabled = true;
    const errori = [];
    for (const file of files) {
      if (st.foto.length >= FOTO.maxPerPreventivo) { errori.push(MSG_IMG.troppe(FOTO.maxPerPreventivo)); break; }
      const r = await preparaImmagine(file, 'foto');
      if (!r.ok) { errori.push(`${file.name}: ${r.messaggio}`); continue; }
      const c = await ctx.dati.foto.carica(r.nome, r.blob);
      if (!c.ok) { errori.push(`${file.name}: ${c.errore.messaggio}`); continue; }
      st.foto.push({ percorso: c.dati.percorso }); st.nuove.add(c.dati.percorso);
    }
    occupato = false; scelta.disabled = false;
    disegna();
    if (errori.length) riempi(msg, errori.map((t) => el('span', { class: 'riga-errore' }, 'Attenzione: ' + t)));
  }
  scelta.addEventListener('change', aggiungi);

  function disegna() {
    riempi(lista, st.foto.map((f, i) => {
      const img = el('img', { alt: `Foto ${i + 1} della casa` });
      ctx.dati.foto.linkTemporaneo(f.percorso).then((l) => { if (l.ok && l.dati) img.src = l.dati; else img.alt = `Foto ${i + 1}: anteprima non disponibile.`; });
      return el('div', { class: 'foto-card' }, img, el('button', { type: 'button', class: 'btn sec', 'aria-label': `Togli la foto ${i + 1}`, onclick: () => togli(f) }, 'Togli'));
    }));
    const pieno = st.foto.length >= FOTO.maxPerPreventivo;
    scelta.hidden = pieno; aggiungiBtn.hidden = pieno;
    riempi(conteggio, `${st.foto.length} di ${FOTO.maxPerPreventivo}`);
  }
  disegna();

  return el('div', { class: 'fr' },
    el('span', { class: 'etichetta' }, 'Foto della casa (facoltative)'),
    el('span', { class: 'aiuto' }, `Fino a ${FOTO.maxPerPreventivo} foto JPG, PNG o WebP. Le riduciamo noi e togliamo la posizione GPS. Nel PDF sono ritagliate in formato 4:3.`),
    el('span', { class: 'aiuto' }, 'Evita foto con persone riconoscibili o targhe: se ci sono, nascondile prima di caricarle. Le foto finiscono nel PDF che mandi al cliente.'),
    lista, scelta, aggiungiBtn, msg);
}
