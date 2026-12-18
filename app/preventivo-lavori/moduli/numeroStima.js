// Numero di stima PL-AAAA-NNNN. Modulo puro: nessuna eccezione, mai un numero riusato.
// Limite noto: due dispositivi diversi possono dare lo stesso numero; il numero e' solo un riferimento.
export function prossimoNumero(entrata) {
  let a = 0, c = 0, max = 0;
  try {
    const { anno, contatore, esistenti } = entrata && typeof entrata === 'object' ? entrata : {};
    a = Number.isInteger(anno) && anno >= 1000 && anno <= 9999 ? anno : new Date().getFullYear();
    c = Number.isInteger(contatore) && contatore > 0 ? contatore : 0;
    for (const x of Array.isArray(esistenti) ? esistenti : []) {
      const m = /^PL-(\d{4})-(\d{4,})$/.exec(typeof x === 'string' ? x : '');
      if (m && Number(m[1]) === a) max = Math.max(max, Number(m[2]));
    }
  } catch { /* si usano i valori di partenza */ }
  const n = Math.max(c, max) + 1;
  return { numero: `PL-${a}-${String(n).padStart(4, '0')}`, contatore: n };
}
