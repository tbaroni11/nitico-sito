// Testi a schermo di "I miei dati" e del primo avvio (bozza dello sviluppatore, da rivedere dal redattore: vedi DECISIONI.md).
export const AVVISO_TITOLO = 'Importante';
export const AVVISO_R28 = 'I dati sono solo su questo dispositivo: senza una copia si perdono se cambi dispositivo o cancelli i dati del browser. Telefono e PC non si sincronizzano.'; // R28: testo di Tiziano, non cambiare

export const DATI = {
  titolo: 'I miei dati',
  salva: 'Salva una copia',
  salvaAiuto: 'Scarica un file con tutti i tuoi dati: profilo, logo, prezzi, imprese, preventivi e foto.',
  ripristina: 'Ripristina da una copia',
  ripristinaAiuto: 'Passo 1: scegli il file che hai salvato con "Salva una copia". Serve anche per portare i dati su un altro dispositivo.',
  nessunFile: 'Non hai scelto nessun file. Premi "Ripristina da una copia" e scegli il file che hai salvato.',
  cancella: 'Cancella tutti i dati da questo dispositivo',
  salvaPrima: 'Salva prima una copia',
  copiaSalvata: 'Copia salvata.',
  copiaFatta: (nome, p, i) => `ho salvato la copia "${nome}" con ${p} e ${i}. Lo trovi nella cartella Download (File scaricati) del tuo telefono o PC. Tienila in un posto sicuro.`,
  ripristinoTitolo: 'Ripristinare la copia?',
  ripristinoSenzaDati: (p, i) => `Nella copia ci sono ${p} e ${i}. Premi "Sì, sostituisci i miei dati" per caricarli.`,
  ripristinoConDati: (a, c) => `Su questo dispositivo ci sono già ${a.p} e ${a.i}. Verranno sostituiti da quelli della copia: ${c.p} e ${c.i}. Cambiano anche il profilo, i prezzi e le foto. Non si può annullare.`,
  ripristinaAzione: 'Sì, sostituisci i miei dati',
  ripristinato: (p, i) => `ho ripristinato ${p} e ${i}.`,
  fotoMancanti: (n) => (n === 1 ? ' Una foto non c\'era nella copia: non la vedrai. Puoi aggiungerla di nuovo dal preventivo.' : ` ${n} foto non c'erano nella copia: non le vedrai. Puoi aggiungerle di nuovo dal preventivo.`),
  cancellaTitolo: 'Cancellare tutti i dati da questo dispositivo?',
  cancellaTesto: 'Perdi per sempre: il tuo profilo e il logo, le imprese, i preventivi, i tuoi prezzi e lavori, le foto. Non si può annullare. Se vuoi tenerli, premi prima Salva una copia.',
  cancellaEtichetta: 'Per attivare il pulsante "Cancella tutto" scrivi qui la parola CANCELLA',
  cancellaAzione: 'Cancella tutto',
  cancellato: 'ho cancellato tutti i dati da questo dispositivo.',
};
export const plurale = (n, uno, molti) => `${n} ${n === 1 ? uno : molti}`;
