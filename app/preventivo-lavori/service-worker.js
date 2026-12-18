// Service worker semplice. Mette in cache SOLO i file statici dell'app (stesso sito).
// Niente dati dell'utente: stanno in IndexedDB e non passano di qui. Dopo il primo caricamento l'app funziona senza internet (R27).
// BUILD serve solo a ripulire le cache vecchie: la versione nuova arriva comunque dalla rete.
const BUILD = 12;
const CACHE = 'preventivo-lavori-v' + BUILD;
const FILE = [
  './',
  'caratteri/bricolage-grotesque-latin-700-normal.ttf',
  'caratteri/bricolage-grotesque-latin-700-normal.woff2',
  'caratteri/bricolage-grotesque-latin-800-normal.ttf',
  'caratteri/bricolage-grotesque-latin-800-normal.woff2',
  'caratteri/instrument-sans-latin-400-normal.woff2',
  'caratteri/instrument-sans-latin-400-tnum.ttf',
  'caratteri/instrument-sans-latin-500-normal.woff2',
  'caratteri/instrument-sans-latin-600-normal.woff2',
  'caratteri/instrument-sans-latin-600-tnum.ttf',
  'icone/apple-touch-icon-180.png',
  'icone/favicon.svg',
  'icone/icon-192.png',
  'icone/icon-512.png',
  'icone/icon-maskable-512.png',
  'img/nitico-logo.svg',
  'index.html',
  'dati/prezzi-base.json',
  'interfaccia/app.js',
  'interfaccia/condividi.js',
  'interfaccia/dati.js',
  'interfaccia/dom.js',
  'interfaccia/deposito.js',
  'interfaccia/immagini.js',
  'interfaccia/logica.js',
  'interfaccia/pdf.js',
  'interfaccia/pwa.js',
  'interfaccia/schermate/foto-casa.js',
  'interfaccia/schermate/imprese.js',
  'interfaccia/schermate/invio.js',
  'interfaccia/schermate/preventivi.js',
  'interfaccia/schermate/preventivo.js',
  'interfaccia/schermate/copia.js',
  'interfaccia/schermate/prezzario.js',
  'interfaccia/schermate/profilo.js',
  'interfaccia/stile.css',
  'legale/informativa-privacy.html',
  'legale/termini-uso.html',
  'librerie/jspdf.umd.min.js',
  'moduli/calcolo.js',
  'moduli/copia.js',
  'moduli/catalogo.js',
  'moduli/messaggi.js',
  'moduli/numeroStima.js',
  'moduli/modelloPdf.js',
  'moduli/prezzi.js',
  'moduli/serializzazione.js',
  'moduli/stati.js',
  'moduli/validazione.js',
  'testi/avvertenza.js',
  'testi/legale.js',
  'testi/schermate.js',

  'manifest.webmanifest',
];

self.addEventListener('install', (e) => {
  // cache:'reload' scavalca la cache del browser: la copia iniziale è sempre fresca
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(FILE.map((f) => c.add(new Request(f, { cache: 'reload' }))))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n !== CACHE).map((n) => caches.delete(n)))).then(() => self.clients.claim()));
});

// Prima la rete, poi la cache: online prende sempre la versione nuova e aggiorna la copia; offline usa la copia.
// Solo i file dell'elenco.
const PERCORSI = new Set(FILE.map((f) => new URL(f, self.registration.scope).pathname));
self.addEventListener('fetch', (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== self.location.origin || !PERCORSI.has(u.pathname)) return;
  e.respondWith(fetch(r.url, { cache: 'no-cache' }).then((x) => {
    if (x.ok) { const c = x.clone(); caches.open(CACHE).then((k) => k.put(r, c)); }
    return x;
  }).catch(() => caches.match(r, { ignoreSearch: true })));
});
