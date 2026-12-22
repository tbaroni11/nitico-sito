// Service worker: mette in cache SOLO i file statici dell'app, cosi si apre anche senza rete.
// Mai Supabase, mai altri domini, mai richieste che non siano GET: dati dei candidati e risposte dell'archivio non passano da qui.
// Alza BUILD a ogni modifica dei file (la prova test/pwa.prova.mjs controlla che il nome della cache lo contenga).
const BUILD = 31;
const CACHE = `affitti-${BUILD}`;
const FILE = [
  "index.html", "manifest.webmanifest", // niente "./" (la pagina iniziale entra in cache alla prima apertura); niente src/dati/prova.js (dati finti, solo per le prove)
  "src/interfaccia/stile.css", "src/interfaccia/fascicolo.css",
  "src/interfaccia/accesso.js", "src/interfaccia/app.js", "src/interfaccia/candidati.js", "src/interfaccia/casa-link.js", "src/interfaccia/casa-scheda.js",
  "src/interfaccia/case-elenco.js", "src/interfaccia/componenti.js", "src/interfaccia/fascicolo-stampa.js", "src/interfaccia/forma.js", "src/interfaccia/impostazioni.js",
  "src/interfaccia/pubblica-nondisponibile.js", "src/interfaccia/pubblica-qualifica.js", "src/interfaccia/servizi.js", "src/interfaccia/testi.js",
  "src/dati/candidati.js", "src/dati/case.js", "src/dati/client.js", "src/dati/configurazione.js", "src/dati/consulente.js", "src/dati/pubblico.js",
  "src/moduli/abbonamento.js", "src/moduli/calcoli.js", "src/moduli/casa.js", "src/moduli/config.js", "src/moduli/conservazione.js", "src/moduli/esiti.js",
  "src/moduli/fascicolo.js", "src/moduli/formattazione.js", "src/moduli/informativa.js", "src/moduli/messaggi.js", "src/moduli/modulo-qualifica.js",
  "src/moduli/stati.js", "src/moduli/testo.js", "src/moduli/validazione.js",
  "src/vendor/qrcode.js", "src/vendor/supabase.umd.js",
  "src/fonts/Bricolage.woff2", "src/fonts/Cormorant-italic.woff2",
  "src/img/affitti-logo.svg", "src/img/favicon.svg", "src/img/foto-mancante.svg", "src/img/nitico-logo.svg",
  "src/img/icone/icona-192.png", "src/img/icone/icona-512.png", "src/img/icone/icona-maskable-512.png", "src/img/icone/apple-touch-icon.png", "src/img/icone/icona-any.svg",
  "pagine/pagine.css", "pagine/guida.html", "pagine/informativa-candidati.html", "pagine/condizioni-uso.html", "pagine/privacy-consulenti.html", "pagine/accordo-art28.html",
];
const STATICO = /\.(html|css|js|woff2|svg|png|webmanifest)$/i;

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((nomi) => Promise.all(nomi.filter((n) => n.startsWith("affitti-") && n !== CACHE).map((n) => caches.delete(n)))).then(() => self.clients.claim()));
});
// Prima la rete (sempre l'ultima versione), la cache solo se la rete non c'e.
self.addEventListener("fetch", (e) => {
  const r = e.request;
  if (r.method !== "GET") return; // POST e simili: mai toccati
  const url = new URL(r.url);
  if (url.origin !== self.location.origin) return; // Supabase e ogni altro dominio: mai toccati
  if (!(r.mode === "navigate" || STATICO.test(url.pathname) || url.pathname.endsWith("/"))) return;
  e.respondWith(
    fetch(r).then((risposta) => {
      if (risposta.ok) { const copia = risposta.clone(); caches.open(CACHE).then((c) => c.put(r, copia)); }
      return risposta;
    }).catch(() => caches.match(r).then((c) => c || (r.mode === "navigate" ? caches.match("index.html") : Response.error()))),
  );
});
