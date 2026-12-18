// Deposito dei dati nel browser (IndexedDB). Solo browser. Nessun calcolo.
// Il successo si dichiara SOLO alla chiusura della transazione (oncomplete), mai a request.onsuccess (R34).
import { prossimoNumero } from '../moduli/numeroStima.js';

export const STORE = ['profilo', 'imprese', 'preventivi', 'lavori_consulente', 'prezzi_consulente', 'foto', 'meta'];
const NOME_DB = 'preventivo-lavori';

export function apriDeposito(idb = globalThis.indexedDB) {
  return new Promise((risolvi, rifiuta) => {
    if (!idb) return rifiuta(Object.assign(new Error('nessun IndexedDB'), { codice: 'nonDisponibile' }));
    let r;
    try { r = idb.open(NOME_DB, 1); } catch (e) { return rifiuta(Object.assign(e, { codice: 'nonDisponibile' })); }
    r.onupgradeneeded = () => { for (const s of STORE) if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s, { keyPath: 'id' }); };
    r.onerror = () => rifiuta(Object.assign(r.error || new Error('apertura'), { codice: 'nonDisponibile' }));
    r.onblocked = r.onerror;
    r.onsuccess = () => risolvi(creaDeposito(r.result));
  });
}

export function creaDeposito(db) {
  // Esegue fn(stores) dentro una transazione; risolve con il valore di fn a transazione chiusa.
  const tx = (nomi, modo, fn) => new Promise((risolvi, rifiuta) => {
    let t, valore;
    try {
      t = db.transaction(nomi, modo);
      t.oncomplete = () => risolvi(valore);
      t.onerror = () => rifiuta(t.error || new Error('errore di scrittura'));
      t.onabort = () => rifiuta(t.error || new Error('scrittura annullata'));
      valore = fn(Object.fromEntries(nomi.map((n) => [n, t.objectStore(n)])), t);
    } catch (e) { try { t?.abort(); } catch { /* gia' chiusa */ } rifiuta(e); }
  });
  const chiedi = (richiesta) => new Promise((ok, no) => { richiesta.onsuccess = () => ok(richiesta.result); richiesta.onerror = () => no(richiesta.error); });
  const leggiDa = (store, f) => tx([store], 'readonly', (s) => { const r = f(s[store]); return new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); });

  return {
    leggi: (store, chiave) => leggiDa(store, (s) => s.get(chiave)).then((x) => x ?? null),
    tutti: (store) => leggiDa(store, (s) => s.getAll()),
    scrivi: (store, record) => tx([store], 'readwrite', (s) => { s[store].put(record); }).then(() => record),
    togli: (store, chiave) => tx([store], 'readwrite', (s) => { s[store].delete(chiave); }),
    // Una sola transazione: svuota e riscrive. Se qualcosa fallisce la transazione si annulla e i dati di prima restano. Non tocca meta.
    sostituisci: (contenuti) => tx(Object.keys(contenuti), 'readwrite', (s) => {
      for (const [n, righe] of Object.entries(contenuti)) { s[n].clear(); for (const r of righe) s[n].put(r); }
    }),
    // Una transazione su preventivi+meta: numero nuovo mai riusato.
    riservaNumero: (anno) => tx(['preventivi', 'meta'], 'readwrite', (s) => new Promise((ok, no) => {
      const a = s.meta.get('contatori');
      a.onerror = () => no(a.error);
      a.onsuccess = () => {
        const p = s.preventivi.getAll();
        p.onerror = () => no(p.error);
        p.onsuccess = () => {
          const meta = a.result || { id: 'contatori', valori: {} };
          const r = prossimoNumero({ anno, contatore: meta.valori[anno], esistenti: p.result.map((x) => x?.numero) });
          meta.valori[anno] = r.contatore; s.meta.put(meta); ok(r.numero);
        };
      };
    })),
    svuotaTutto: () => tx(STORE, 'readwrite', (s) => { for (const n of STORE) s[n].clear(); }),
  };
}
