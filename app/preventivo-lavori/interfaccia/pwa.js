// App installabile: registra il service worker (offline e' normale, R27: nessun avviso).
import { eLocale } from './logica.js';

export function avviaPwa() {
  // In prova locale (localhost) il service worker resta spento per non falsare le prove; si accende con ?sw
  if (!('serviceWorker' in navigator) || (eLocale(location.hostname) && !location.search.includes('sw'))) return;
  navigator.serviceWorker.register('service-worker.js').catch((e) => console.error(e));
}
