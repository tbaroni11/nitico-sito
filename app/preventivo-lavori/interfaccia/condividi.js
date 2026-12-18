// Condivisione dal dispositivo del consulente (COLLEGAMENTI 2): nessun server, nessun costo.
// Il browser ("nav") si passa come parametro per poterlo simulare nelle prove.
const eTelefonoCellulare = (nav) => /Android|iPhone|iPad|iPod/i.test(String(nav?.userAgent || ''));

// Foglio di condivisione con il PDF allegato: solo su telefono e solo se il browser accetta file.
export function puoCondividereFile(nav, file) {
  try {
    return eTelefonoCellulare(nav) && typeof nav.share === 'function' && typeof nav.canShare === 'function' && nav.canShare({ files: [file] }) === true;
  } catch { return false; }
}

// 'condiviso' | 'annullato' (l'utente ha chiuso il foglio: non e' un errore) | 'non-supportato' (si passa a scarica + link)
export async function condividiFile(nav, dati) {
  const { file, titolo, testo } = dati && typeof dati === 'object' ? dati : {};
  if (!puoCondividereFile(nav, file)) return 'non-supportato';
  try {
    await nav.share({ files: [file], title: titolo, text: testo });
    return 'condiviso';
  } catch (e) {
    return e?.name === 'AbortError' ? 'annullato' : 'non-supportato';
  }
}
