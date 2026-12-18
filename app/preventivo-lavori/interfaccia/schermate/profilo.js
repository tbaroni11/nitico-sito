// Profilo del consulente: nome, agenzia, telefono, email, logo (facoltativo).
import { el, riempi, campo } from '../dom.js';
import { validaProfilo, controllaLogo } from '../logica.js';
import { sezioneMieiDati, avvisoPerdita } from './copia.js';
import { preparaImmagine } from '../immagini.js';

export async function mostraProfilo(ctx) {
  const letto = await ctx.dati.profilo.leggi();
  if (!letto.ok) return riempi(ctx.main, [el('h1', {}, 'Il mio profilo'), ctx.avvisa('ko', letto.errore.messaggio)]);
  const p = letto.dati || {};
  const primo = !letto.dati;

  const c = {
    nome: campo({ etichetta: 'Nome e cognome', nome: 'nome', valore: p.nome, autocomplete: 'name', required: true }),
    agenzia: campo({ etichetta: 'Agenzia', nome: 'agenzia', valore: p.agenzia, autocomplete: 'organization', required: true }),
    telefono: campo({ etichetta: 'Telefono (facoltativo)', nome: 'telefono', tipo: 'tel', valore: p.telefono, autocomplete: 'tel' }),
    email: campo({ etichetta: 'Email', nome: 'email', tipo: 'email', valore: p.email, autocomplete: 'email', required: true }),
  };
  const fileLogo = el('input', { id: 'logo', type: 'file', accept: 'image/png,image/jpeg,image/webp', class: 'solo-sr' }); // nascosto in modo accessibile: al suo posto il bottone-etichetta
  const errLogo = el('p', { class: 'errore-campo', role: 'alert' });
  const anteprima = el('div', { class: 'logo-prev' });
  let togliLogo = false;
  if (typeof p.logo_percorso === 'string') {
    const l = await ctx.dati.foto.linkTemporaneo(p.logo_percorso);
    riempi(anteprima, l.ok && l.dati ? el('img', { src: l.dati, alt: 'Il tuo logo attuale' }) : el('p', { class: 'aiuto' }, 'Logo salvato. Non riesco a mostrarne l\'anteprima.'));
  }
  let urlScelto = null;
  const riga = el('div', { class: 'riga-add' });
  const scegli = el('label', { class: 'btn sec', for: 'logo' });
  const togli = el('button', { type: 'button', class: 'btn sec', onclick: () => {
    togliLogo = typeof p.logo_percorso === 'string'; fileLogo.value = ''; errLogo.textContent = '';
    riempi(anteprima, togliLogo ? el('p', { class: 'aiuto' }, 'Il logo verrà tolto quando salvi.') : []); aggiornaBottoni();
  } }, 'Togli il logo');
  function aggiornaBottoni() {
    const c = fileLogo.files.length > 0, haLogo = c || (typeof p.logo_percorso === 'string' && !togliLogo);
    riempi(scegli, haLogo ? 'Cambia il logo' : 'Scegli il logo'); riempi(riga, [scegli, haLogo ? togli : null]);
  }
  // anteprima uguale al riquadro del PDF, subito dopo la scelta (anche al primo ingresso)
  fileLogo.addEventListener('change', () => {
    if (urlScelto) { URL.revokeObjectURL(urlScelto); urlScelto = null; }
    const f = fileLogo.files[0];
    if (f) { togliLogo = false; errLogo.textContent = ''; urlScelto = URL.createObjectURL(f); riempi(anteprima, el('img', { src: urlScelto, alt: 'Il logo scelto' })); }
    aggiornaBottoni();
  });
  aggiornaBottoni();
  const salva = el('button', { type: 'submit', class: 'btn' }, primo ? 'Continua' : 'Salva');
  let occupato = false;

  async function invia(ev) {
    ev.preventDefault();
    if (occupato) return;
    ctx.avvisa(); errLogo.textContent = '';
    const dati = Object.fromEntries(Object.entries(c).map(([k, x]) => [k, x.input.value.trim()]));
    const v = validaProfilo(dati);
    Object.entries(c).forEach(([k, x]) => x.errore(v.errori.find((e) => e.campo === k)?.messaggio));
    const file = fileLogo.files[0];
    const lg = controllaLogo(file);
    let ridotto = null; // logo ridimensionato e senza metadati (tipo vero controllato qui dentro)
    if (lg.ok && file) { const r = await preparaImmagine(file, 'logo'); if (r.ok) ridotto = r; else { lg.ok = false; lg.messaggio = r.messaggio; } }
    if (!lg.ok) errLogo.textContent = 'Attenzione: ' + lg.messaggio;
    if (!v.ok || !lg.ok) return (document.querySelector('.ko input') || fileLogo).focus();
    occupato = true; salva.disabled = true;
    const riga = { ...dati, logo_percorso: togliLogo ? null : (p.logo_percorso ?? null) };
    let vecchio = null, nuovo = null;
    if (file) {
      const f = await ctx.dati.foto.carica(ridotto.nome, ridotto.blob);
      if (!f.ok) { occupato = false; salva.disabled = false; return ctx.avvisa('ko', f.errore.messaggio); }
      nuovo = f.dati.percorso;
      vecchio = p.logo_percorso; riga.logo_percorso = f.dati.percorso;
    } else if (togliLogo) vecchio = p.logo_percorso;
    const r = await ctx.dati.profilo.salva(riga);
    occupato = false; salva.disabled = false;
    if (!r.ok) { if (nuovo) await ctx.dati.foto.elimina(nuovo); return ctx.avvisa('ko', r.errore.messaggio); } // il logo appena caricato non resta orfano
    if (typeof vecchio === 'string') await ctx.dati.foto.elimina(vecchio); // niente file orfani; il logo vecchio si toglie solo ora che il nuovo e' salvato
    ctx.profilo = r.dati;
    if (primo) { ctx.dopo = ['ok', 'profilo salvato.']; return ctx.vai('preventivi'); }
    ctx.avvisa('ok', 'profilo salvato.');
    mostraProfilo(ctx);
  }

  riempi(ctx.main, [
    el('h1', {}, primo ? 'Prima di iniziare' : 'Il mio profilo'),
    el('p', { class: 'intro' }, primo ? 'Scrivi i tuoi dati. Compaiono sul PDF e nei messaggi che mandi alle imprese.' : 'Questi dati compaiono sul PDF e nei messaggi che mandi alle imprese.'),
    primo ? avvisoPerdita() : null,
    el('form', { class: 'form', novalidate: true, onsubmit: invia },
      c.nome.riga, c.agenzia.riga, c.telefono.riga, c.email.riga,
      el('div', { class: 'fr' }, el('span', { class: 'etichetta' }, 'Logo dell\'agenzia (facoltativo)'), el('span', { class: 'aiuto' }, 'Il logo è facoltativo. Scegli un\'immagine PNG, JPG o WebP, massimo 1 MB. Se non lo metti, sul PDF non compare.'), anteprima, fileLogo,
        riga, errLogo),
      el('div', { class: 'azioni' }, salva)),
    sezioneMieiDati(ctx, { conAvviso: !primo, soloRipristina: primo }) // primo avvio = dispositivo vuoto,
  ]);
}

