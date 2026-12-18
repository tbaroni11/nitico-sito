// Avvio e navigazione. Le schermate ricevono un "ctx" e riempiono ctx.main. Nessun account: l'app parte direttamente (R24).
import { creaDati, caricaBaseDalSito, MSG } from './dati.js';
import { apriDeposito } from './deposito.js';
import { el, riempi } from './dom.js';
import { validaProfilo } from './logica.js';
import { mostraProfilo } from './schermate/profilo.js';
import { mostraImprese } from './schermate/imprese.js';
import { mostraPrezzario } from './schermate/prezzario.js';
import { mostraPreventivi } from './schermate/preventivi.js';
import { mostraPreventivo } from './schermate/preventivo.js';
import { avviaPwa } from './pwa.js';

const main = document.getElementById('main');
const nav = document.getElementById('nav');
const banda = document.getElementById('banda');

const ctx = { dati: null, main, profilo: null };

// Banda sotto la testata: resta finche non chiusa (STILE 5).
ctx.avvisa = (tipo, testo) => {
  if (!testo) { riempi(banda, []); banda.hidden = true; return; }
  banda.hidden = false; banda.className = 'banda ' + tipo;
  riempi(banda, [el('span', { class: 'icona', 'aria-hidden': 'true' }, tipo === 'ok' ? '✓' : '!'), el('span', {}, (tipo === 'ok' ? 'Fatto: ' : 'Attenzione: ') + testo),
    el('button', { type: 'button', class: 'chiudi', 'aria-label': 'Chiudi il messaggio', onclick: () => ctx.avvisa() }, '×')]);
};

const SCHERMATE = {
  profilo: mostraProfilo, imprese: mostraImprese, prezzi: mostraPrezzario,
  preventivi: (c) => mostraPreventivi(c), preventivo: mostraPreventivo,
};
const VOCI_MENU = [['preventivi', 'Preventivi'], ['imprese', 'Imprese'], ['prezzi', 'Prezzi'], ['profilo', 'Profilo']];

// Se l'indirizzo è già quello, il browser non avvisa: si ridisegna a mano (es. dopo un ripristino al primo avvio).
ctx.vai = (nome) => { const h = '#/' + nome; if (location.hash === h) mostra(); else location.hash = h; };

function disegnaMenu(attiva, visibile) {
  nav.hidden = !visibile;
  riempi(nav, VOCI_MENU.map(([n, t]) => el('a', { href: '#/' + n, 'aria-current': n === attiva ? 'page' : null }, t)));
}

async function mostra() {
  let [nome, arg] = location.hash.replace(/^#\//, '').split('/'); // es. #/preventivo/<id>
  ctx.arg = arg || null;
  if (!SCHERMATE[nome]) nome = 'preventivi'; // schermata di partenza
  ctx.avvisa();
  if (ctx.dopo) { ctx.avvisa(...ctx.dopo); ctx.dopo = null; } // messaggio da mostrare dopo il cambio di schermata
  // Primo avvio: senza un profilo valido si va al profilo (sostituisce il vecchio controllo di sessione).
  const p = await ctx.dati.profilo.leggi();
  if (!p.ok) { disegnaMenu(nome, false); ctx.avvisa('ko', p.errore.messaggio); return riempi(main, el('h1', {}, 'Preventivo lavori')); }
  ctx.profilo = p.dati;
  const haProfilo = !!p.dati && validaProfilo(p.dati).ok;
  if (!haProfilo) nome = 'profilo';
  disegnaMenu(nome === 'preventivo' ? 'preventivi' : nome, haProfilo);
  main.focus({ preventScroll: true });
  await SCHERMATE[nome](ctx);
}

async function avvia() {
  let deposito;
  try { deposito = await apriDeposito(); } catch {
    riempi(main, [el('h1', {}, 'L\'app non può salvare i dati'), el('p', { class: 'vuoto' }, MSG.nonDisponibile)]);
    return;
  }
  try { navigator.storage?.persist?.()?.catch?.(() => {}); } catch { /* risposta ignorata: R28 avvisa gia' */ }
  ctx.dati = creaDati(deposito, { caricaBase: caricaBaseDalSito });
  window.addEventListener('hashchange', mostra);
  mostra();
  avviaPwa(ctx);
}
avvia().catch((e) => { console.error(e); ctx.avvisa('ko', 'L\'app non si è avviata. Ricarica la pagina.'); });
