// Unico file che tocca i dati salvati (deposito: IndexedDB nel browser, Map in memoria nei test). Nessun calcolo.
// Ogni funzione risponde { ok, dati } oppure { ok:false, errore:{codice, messaggio} }: mai eccezioni, mai perdite silenziose (R34).
import { costruisciCopia, validaCopia, fotoUsate, fondiContatori } from '../moduli/copia.js';

export const MSG = {
  spazio: 'Non c\'è più spazio su questo dispositivo: non ho salvato nulla. Se puoi, salva una copia. Poi togli qualche foto o qualche preventivo che non ti serve, e riprova.',
  salvataggio: 'Non sono riuscito a salvare. Quello che hai scritto è ancora sullo schermo. Premi di nuovo il pulsante per salvare.',
  nonDisponibile: 'Questo browser non permette di salvare i dati (forse navigazione privata). Apri l\'app in una finestra normale.',
  nonTrovato: 'Non trovo più questo elemento. Forse è stato eliminato. Ricarica la pagina e riprova.',
  nonValido: 'Controlla i dati scritti e riprova.',
  copiaGrande: 'La copia è troppo grande da salvare. Togli qualche foto o qualche preventivo vecchio, poi riprova.',
  copiaNonValida: 'Questo file non è una copia di Preventivo lavori. Scegli il file salvato con "Salva una copia". Non ho cambiato nulla.',
  prezziBase: 'Non riesco a leggere i prezzi di partenza. Ricarica la pagina.',
  generico: 'Qualcosa non ha funzionato. Riprova. Se succede ancora, ricarica la pagina.',
};

const oggetto = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
const eSpazio = (e) => [e, e?.target?.error, e?.error].some((x) => x?.name === 'QuotaExceededError');
function errore(e, predefinito = 'generico') {
  let codice = predefinito;
  if (e?.codice) codice = e.codice;
  else if (eSpazio(e)) codice = 'spazio';
  return { ok: false, errore: { codice, messaggio: e?.messaggio || MSG[codice] || MSG.generico } };
}

const aBase64 = async (blob) => {
  const b = new Uint8Array(await blob.arrayBuffer());
  let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(s);
};
const daBase64 = (testo, tipo) => { const s = atob(testo); const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return new Blob([b], { type: tipo || '' }); };
const percorsiDi = (casa) => (Array.isArray(casa?.foto) ? casa.foto : []).map((x) => (typeof x === 'string' ? x : x?.percorso)).filter((x) => typeof x === 'string');

export function creaDati(deposito, { caricaBase, adesso = () => new Date() } = {}) {
  const esegui = async (fn, predefinito) => { try { return { ok: true, dati: await fn() }; } catch (e) { return errore(e, predefinito); } };
  const nuovoId = () => crypto.randomUUID();
  const url = new Map(); // id foto -> URL locale, liberati in foto.elimina

  // Stesse 4 operazioni per ogni tabella. Il successo vale solo a scrittura chiusa (lo garantisce il deposito).
  const tabella = (store, ordine = 'creato_il') => ({
    elenca: () => esegui(async () => (await deposito.tutti(store)).sort((a, b) => String(b?.[ordine] ?? '').localeCompare(String(a?.[ordine] ?? '')))),
    leggi: (id) => esegui(() => deposito.leggi(store, id)),
    salva: async (riga) => {
      if (!oggetto(riga)) return errore({ codice: 'nonValido' });
      return esegui(async () => {
        const { utente_id, ...resto } = riga;
        let prima = null;
        if (resto.id) { prima = await deposito.leggi(store, resto.id); if (!prima) throw { codice: 'nonTrovato' }; }
        const nuova = { ...prima, ...resto, id: resto.id || nuovoId() };
        if (!prima) nuova.creato_il = adesso().toISOString();
        return deposito.scrivi(store, nuova);
      }, 'salvataggio');
    },
    elimina: (id) => esegui(async () => { // solo su richiesta esplicita (R5)
      const r = await deposito.leggi(store, id);
      if (!r) throw { codice: 'nonTrovato' };
      await deposito.togli(store, id);
      return r;
    }, 'salvataggio'),
  });

  const togliFoto = async (id) => {
    await deposito.togli('foto', id);
    if (url.has(id)) { URL.revokeObjectURL(url.get(id)); url.delete(id); }
  };

  const preventivi = tabella('preventivi');
  const salvaPreventivo = async (p) => {
    if (!oggetto(p)) return errore({ codice: 'nonValido' });
    return esegui(async () => {
      let riga = { ...p, aggiornato_il: adesso().toISOString() };
      if (!riga.numero) riga.numero = await deposito.riservaNumero(adesso().getFullYear()); // al primo salvataggio
      const r = await preventivi.salva(riga);
      if (!r.ok) throw r.errore;
      return r.dati;
    }, 'salvataggio');
  };
  // Elimina il preventivo e poi le sue foto. Solo su richiesta del consulente (R5).
  const eliminaPreventivo = async (id) => {
    const r = await preventivi.elimina(id);
    if (!r.ok) return r;
    return esegui(async () => { for (const f of percorsiDi(r.dati?.casa)) await togliFoto(f); return r.dati; }, 'salvataggio');
  };

  const foto = {
    carica: (nome, blob) => esegui(async () => {
      const id = nuovoId();
      await deposito.scrivi('foto', { id, blob, nome: String(nome ?? ''), tipo: blob?.type || '' });
      return { percorso: id };
    }, 'salvataggio'),
    // Nome tenuto per non toccare i chiamanti: non è più temporaneo, è un URL locale che vale finché la pagina resta aperta.
    linkTemporaneo: (id) => esegui(async () => {
      if (url.has(id)) return url.get(id);
      const f = await deposito.leggi('foto', id);
      if (!f) throw { codice: 'nonTrovato' };
      const u = URL.createObjectURL(f.blob); url.set(id, u); return u;
    }),
    elimina: (id) => esegui(() => togliFoto(id), 'salvataggio'),
  };

  const riepilogo = () => esegui(async () => {
    const n = {};
    for (const s of ['profilo', 'imprese', 'preventivi', 'lavori_consulente', 'prezzi_consulente']) n[s] = (await deposito.tutti(s)).length;
    return { preventivi: n.preventivi, imprese: n.imprese, haDati: Object.values(n).some((x) => x > 0) };
  });

  const copia = {
    esporta: () => esegui(async () => {
      const [pr, imprese, prev, lavori, prezzi] = await Promise.all(['profilo', 'imprese', 'preventivi', 'lavori_consulente', 'prezzi_consulente'].map((s) => deposito.tutti(s)));
      const fotoOut = [];
      for (const id of fotoUsate(pr[0], prev)) {
        const f = await deposito.leggi('foto', id);
        if (f?.blob) fotoOut.push({ id, nome: f.nome, tipo: f.tipo, base64: await aBase64(f.blob) }); // foto citata ma assente: la dice validaCopia in lettura (R33)
      }
      const meta = await deposito.leggi('meta', 'contatori');
      const c = costruisciCopia({ profilo: pr[0] ?? null, imprese, preventivi: prev, lavori, prezzi, foto: fotoOut, adesso: adesso(), contatori: meta?.valori });
      try { return new Blob([JSON.stringify(c)], { type: 'application/json' }); } catch { throw { codice: 'copiaGrande' }; }
    }, 'generico'),
    // Legge e controlla il file, non scrive nulla (R31).
    leggi: (file) => esegui(async () => {
      let c;
      try { c = JSON.parse((await file.text()).replace(/^﻿/, '')); } catch { throw { codice: 'copiaNonValida' }; }
      const v = validaCopia(c);
      if (!v.ok) throw { codice: 'copiaNonValida', messaggio: v.motivo + ' Non ho cambiato nulla.' };
      const r = await riepilogo(); if (!r.ok) throw r.errore;
      return { copia: c, conteggi: v.conteggi, fotoMancanti: v.fotoMancanti, attuali: { preventivi: r.dati.preventivi, imprese: r.dati.imprese } };
    }, 'copiaNonValida'),
    // Una sola operazione: se fallisce, i dati di prima restano (R31, R34).
    ripristina: (c) => esegui(async () => {
      const v = validaCopia(c);
      if (!v.ok) throw { codice: 'copiaNonValida', messaggio: v.motivo + ' Non ho cambiato nulla.' };
      let fotoRighe;
      try { fotoRighe = c.foto.map((f) => ({ id: f.id, nome: f.nome ?? '', tipo: f.tipo ?? '', blob: daBase64(f.base64, f.tipo) })); } catch { throw { codice: 'copiaNonValida' }; }
      const attuale = await deposito.leggi('meta', 'contatori');
      await deposito.sostituisci({
        profilo: c.dati.profilo ? [{ ...c.dati.profilo, id: 'unico' }] : [],
        imprese: c.dati.imprese, preventivi: c.dati.preventivi, lavori_consulente: c.dati.lavori_consulente, prezzi_consulente: c.dati.prezzi_consulente,
        foto: fotoRighe,
        // contatore fuso: max(dispositivo, copia); il massimo dei numeri presenti lo aggiunge prossimoNumero
        meta: [{ id: 'contatori', valori: fondiContatori(attuale?.valori, v.contatori) }],
      });
      for (const u of url.values()) URL.revokeObjectURL(u); url.clear();
      return { preventivi: v.conteggi.preventivi, imprese: v.conteggi.imprese, fotoMancanti: v.fotoMancanti };
    }, 'salvataggio'),
  };

  return {
    profilo: {
      leggi: () => esegui(() => deposito.leggi('profilo', 'unico')),
      salva: (p) => oggetto(p) ? esegui(async () => {
        const prima = await deposito.leggi('profilo', 'unico');
        const { utente_id, ...resto } = p;
        return deposito.scrivi('profilo', { ...prima, ...resto, id: 'unico', ...(prima ? {} : { creato_il: adesso().toISOString() }) });
      }, 'salvataggio') : errore({ codice: 'nonValido' }),
      // Toglie il profilo e il logo.
      elimina: () => esegui(async () => {
        const p = await deposito.leggi('profilo', 'unico');
        if (!p) throw { codice: 'nonTrovato' };
        await deposito.togli('profilo', 'unico');
        if (typeof p.logo_percorso === 'string') await togliFoto(p.logo_percorso);
        return p;
      }, 'salvataggio'),
    },
    imprese: tabella('imprese'),
    preventivi: { ...preventivi, salva: salvaPreventivo, elimina: eliminaPreventivo },
    lavoriConsulente: tabella('lavori_consulente'),
    prezziConsulente: tabella('prezzi_consulente', 'lavoro_id'),
    prezziBase: () => esegui(async () => (await caricaBase()).map(({ lavoroId, ...r }) => ({ lavoro_id: lavoroId, ...r })), 'prezziBase'),
    foto, copia, riepilogo,
    // "Cancella tutti i dati": anche i contatori dei numeri. Solo su richiesta esplicita (R5, R29).
    cancellaTutto: () => esegui(async () => {
      await deposito.svuotaTutto();
      for (const u of url.values()) URL.revokeObjectURL(u); url.clear();
      return null;
    }, 'salvataggio'),
  };
}

// Nel browser: prezzi di partenza dal file dell'app (sta anche nella cache offline).
export const caricaBaseDalSito = async () => {
  const r = await fetch(new URL('../dati/prezzi-base.json', import.meta.url));
  if (!r.ok) throw new Error('prezzi-base');
  return r.json();
};
