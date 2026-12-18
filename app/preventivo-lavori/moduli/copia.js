// File di copia (R30-R33). Modulo puro: nessuna eccezione. Nessun campo cliente (R18).
// shortcut: nessuna firma, aggiungere SHA-256 se il file viaggia per canali poco affidabili.
export const FORMATO = 1;
const lista = (x) => (Array.isArray(x) ? x : []);
const oggetto = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);

export const nomeCopia = (data = new Date()) => `preventivo-lavori-copia-${data.toISOString().slice(0, 10)}.json`;

const idFoto = (casa) => lista(casa?.foto).map((f) => (typeof f === 'string' ? f : f?.percorso)).filter((x) => typeof x === 'string');

// Id delle foto davvero usate (logo e foto dei preventivi): le altre non si copiano.
export function fotoUsate(profilo, preventivi) {
  const s = new Set();
  try {
    if (typeof profilo?.logo_percorso === 'string') s.add(profilo.logo_percorso);
    for (const p of lista(preventivi)) idFoto(p?.casa).forEach((x) => s.add(x));
  } catch { /* nessuna foto */ }
  return [...s];
}

// {anno: n} con solo anni a 4 cifre e n intero positivo. Copie vecchie senza contatori: {}.
export function contatoriPuliti(x) {
  const r = {};
  try { if (oggetto(x)) for (const [a, n] of Object.entries(x)) if (/^\d{4}$/.test(a) && Number.isInteger(n) && n > 0) r[a] = n; } catch { /* nessun contatore */ }
  return r;
}

// foto: [{id, nome, tipo, base64}] gia' filtrate o no; qui si tengono solo quelle usate.
export function costruisciCopia(entrata) {
  const { profilo, imprese, preventivi, lavori, prezzi, foto, adesso, contatori } = entrata && typeof entrata === 'object' ? entrata : {};
  const pr = oggetto(profilo) ? profilo : null;
  const pv = lista(preventivi), im = lista(imprese), lv = lista(lavori), pz = lista(prezzi);
  const usate = new Set(fotoUsate(pr, pv));
  const fo = lista(foto).filter((f) => oggetto(f) && usate.has(f.id)).map((f) => ({ id: f.id, nome: f.nome ?? '', tipo: f.tipo ?? '', base64: f.base64 }));
  let iso;
  try { iso = new Date(adesso ?? Date.now()).toISOString(); } catch { iso = new Date().toISOString(); }
  return {
    app: 'preventivo-lavori', formato: FORMATO, creato_il: iso,
    contatori: contatoriPuliti(contatori), // numero preventivo: un numero eliminato non torna mai
    conteggi: { preventivi: pv.length, imprese: im.length, lavori: lv.length, prezzi: pz.length, foto: fo.length },
    dati: { profilo: pr, imprese: im, preventivi: pv, lavori_consulente: lv, prezzi_consulente: pz },
    foto: fo,
  };
}

const NO = (motivo) => ({ ok: false, motivo });
export function validaCopia(c) {
  try {
    if (!oggetto(c)) return NO('Il file non è una copia di Preventivo lavori. Prova con un\'altra copia.');
    if (c.app !== 'preventivo-lavori') return NO('Il file non è una copia di Preventivo lavori. Prova con un\'altra copia.');
    if (!Number.isInteger(c.formato) || c.formato < 1) return NO('Il file non è una copia valida: manca la versione. Prova con un\'altra copia.');
    if (c.formato > FORMATO) return NO('Questa copia è stata fatta con una versione più nuova dell\'app. Ricarica la pagina e riprova.');
    const d = c.dati;
    if (!oggetto(d) || !Array.isArray(c.foto) || !oggetto(c.conteggi)) return NO('Il file è incompleto o rovinato. Prova con un\'altra copia.');
    const righe = { preventivi: d.preventivi, imprese: d.imprese, lavori: d.lavori_consulente, prezzi: d.prezzi_consulente };
    if (!Object.values(righe).every(Array.isArray) || (d.profilo != null && !oggetto(d.profilo))) return NO('Il file è incompleto o rovinato. Prova con un\'altra copia.');
    for (const [k, v] of Object.entries(righe)) if (c.conteggi[k] !== v.length) return NO('Il file sembra incompleto o modificato a mano. Prova con un\'altra copia.');
    if (c.conteggi.foto !== c.foto.length) return NO('Il file sembra incompleto o modificato a mano. Prova con un\'altra copia.');
    for (const gruppo of [...Object.values(righe), c.foto]) {
      const visti = new Set();
      for (const r of gruppo) {
        if (!oggetto(r) || typeof r.id !== 'string' || r.id === '' || visti.has(r.id)) return NO('Il file è rovinato. Prova con un\'altra copia.');
        visti.add(r.id);
      }
    }
    for (const p of d.preventivi) if (!oggetto(p.casa) || !Array.isArray(p.voci)) return NO('Il file è rovinato: un preventivo non si legge. Prova con un\'altra copia.');
    for (const f of c.foto) if (typeof f.base64 !== 'string' || f.base64 === '') return NO('Il file è rovinato: una foto non si legge. Prova con un\'altra copia.');
    const presenti = new Set(c.foto.map((f) => f.id));
    const fotoMancanti = fotoUsate(d.profilo, d.preventivi).filter((x) => !presenti.has(x)).length;
    return { ok: true, conteggi: { preventivi: d.preventivi.length, imprese: d.imprese.length, lavori: d.lavori_consulente.length, prezzi: d.prezzi_consulente.length, foto: c.foto.length }, fotoMancanti, contatori: contatoriPuliti(c.contatori) };
  } catch { return NO('Il file non è una copia valida. Prova con un\'altra copia.'); }
}

// Per ogni anno il piu' alto tra i due contatori: un numero gia' usato su questo dispositivo non torna.
export function fondiContatori(a, b) {
  const x = contatoriPuliti(a), y = contatoriPuliti(b);
  for (const [anno, n] of Object.entries(y)) x[anno] = Math.max(x[anno] ?? 0, n);
  return x;
}
