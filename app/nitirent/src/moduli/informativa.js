// MODULO CRITICO (R31, R50). BOZZA da far rivedere a un avvocato: segue docs/legale/informativa-candidati.md.
// La parola "consenso" non compare mai: la spunta e "Ho letto l'informativa". I numeri vengono da config.js.
// I dati del titolare vengono dalle impostazioni del consulente. Quello che non c'e (intestatario NiTico, regione dell'archivio) resta tra [QUADRE]: il legale lo compila.
import { INFORMATIVA_BOZZA, LIMITI } from "./config.js";
import { pulisci } from "./testo.js";

export const RIGA_BOZZA = "BOZZA da far rivedere a un professionista prima dell'uso.";

export function informativaCompleta(dati) {
  const errore = { ok: false, errore: "Completa i dati del titolare nelle impostazioni" };
  let titolare, versione, casa, nitico, regione;
  try { ({ titolare, versione, casa, nitico, regione } = dati); } catch { return errore; }
  const leggi = (k) => { try { return pulisci(titolare?.[k]); } catch { return ""; } };
  const ragione = leggi("ragione");
  const indirizzo = leggi("indirizzo");
  const email = leggi("email");
  const telefono = leggi("telefono");
  const ver = pulisci(versione);
  if (!ragione || !indirizzo || !email) return errore;
  if (!ver) return { ok: false, errore: "Manca la versione dell'informativa" };
  const nomeCasa = pulisci(casa);
  // Segnaposto [QUADRE] solo se il dato non c'e.
  const intestatarioNitico = pulisci(nitico) || "[INTESTATARIO DEL MARCHIO NITICO: ragione sociale e indirizzo]";
  const regioneArchivio = pulisci(regione) || "[REGIONE DEL PROGETTO SUPABASE: da verificare nel pannello; se fuori UE indicare le garanzie, per esempio clausole contrattuali standard]";

  const sezioni = [
    { titolo: "Chi tratta i tuoi dati (titolare)", testo: [
      `Il titolare del trattamento è ${ragione}, ${indirizzo}, email ${email}${telefono ? `, telefono ${telefono}` : ""}.`,
      `Il consulente usa l'app NitiRent. NiTico (${intestatarioNitico}) gestisce lo strumento per conto del consulente ed è «responsabile del trattamento».`] },
    { titolo: "Perché usiamo i tuoi dati", testo: [
      `Per valutare la tua richiesta di affitto e metterti in contatto per ${nomeCasa ? `la casa «${nomeCasa}»` : "la casa per cui ti candidi"}.`,
      "Base giuridica: misure precontrattuali richieste da te (art. 6, par. 1, lett. b, Regolamento UE 2016/679).",
      "Non serve un permesso separato: la richiesta la fai tu. La spunta «Ho letto l'informativa» conferma solo che hai potuto leggere questo testo."] },
    { titolo: "Quali dati", testo: [
      "Nome, telefono, numero di persone e di persone con reddito dimostrabile.",
      "Le risposte alle 6 domande (lavoro, reddito sufficiente, documenti, residenza, animali, fumo).",
      "Se vuoi: «da quando», lavoro di chi firma, testo libero «Raccontami di più».",
      "Nome, telefono, numero di persone e risposte sono necessari per valutare la richiesta. Senza, non possiamo procedere. Il resto è facoltativo.",
      "Non scrivere nel testo libero dati su salute, religione, origini o altre informazioni molto personali.",
      "Non indichiamo mai il tuo reddito in euro: chiediamo solo Sì o No."] },
    { titolo: "Documenti (buste paga, dichiarazioni dei redditi)", testo: [
      "L'app non raccoglie, non riceve e non conserva documenti: né buste paga, né dichiarazioni dei redditi, né documenti d'identità.",
      "Se la tua richiesta prosegue, il consulente può chiederti, fuori dall'app (di solito su WhatsApp o di persona), solo l'ultima dichiarazione dei redditi e l'ultima busta paga o cedolino pensione di chi contribuisce al canone.",
      `Quei documenti li tratta il consulente, in qualità di titolare, solo per questa richiesta. Come e per quanto tempo li conserva dipende da lui: chiedilo a ${email}. L'app non li cancella perché non li ha.`] },
    { titolo: "WhatsApp", testo: [
      "Il pulsante «Invia al consulente su WhatsApp» prepara un messaggio per il consulente con il tuo nome, il tuo telefono e le risposte Sì o No. Non contiene importi di reddito.",
      "Se lo invii, il messaggio passa da WhatsApp (Meta), un servizio di terzi con una sua informativa. Se poi scrivi o mandi documenti sulla chat, passano da WhatsApp e restano anche sul telefono del consulente.",
      "La stessa richiesta arriva anche nell'archivio del consulente, anche se non invii il messaggio WhatsApp: ma solo se premi il pulsante di invio."] },
    { titolo: "A chi li comunichiamo", testo: [
      "Il proprietario della casa: riceve un PDF con il tuo nome, le tue risposte e il testo libero che hai scritto, senza il tuo numero di telefono. Lo usa per scegliere l'inquilino. Il PDF contiene solo i candidati scelti dal consulente.",
      `Il fornitore di archivio e hosting, Supabase (sub-responsabile). Archivio in ${regioneArchivio}.`,
      "Il sito è pubblicato su GitHub Pages [DA VERIFICARE: il sito non riceve i tuoi dati, che vanno direttamente all'archivio].",
      "WhatsApp (Meta), se lo scegli tu.",
      "Non vendiamo i tuoi dati e non li usiamo per pubblicità."] },
    { titolo: "Per quanto tempo li conserviamo", testo: [
      "Se non vieni scelto: i tuoi dati sono cancellati subito, nel momento in cui il consulente sceglie l'inquilino.",
      `Se vieni scelto: sono cancellati ${LIMITI.giorniScelto} giorni dopo la scelta, salvo che il consulente li cancelli prima.`,
      `Se la casa non viene assegnata: sono cancellati ${LIMITI.giorniCasa} giorni dopo l'ultima candidatura per quella casa. Il consulente può prorogare con un motivo scritto, in tutto non oltre ${LIMITI.maxMesiProroga} mesi dalla candidatura di ciascun candidato.`, // R19c
      "Puoi chiedere in ogni momento di cancellarli prima.",
      "Il PDF già consegnato al proprietario resta al proprietario e al consulente: se chiedi la cancellazione, chiedila anche a loro. [DA DEFINIRE con il legale: chi risponde per il PDF già scaricato.]"] },
    { titolo: "Copie di sicurezza", testo: [
      "Non facciamo copie di sicurezza dei tuoi dati: quando un dato è cancellato, è cancellato in modo definitivo.", // R50
      "[DA CONFERMARE col legale e con la verifica del piano Supabase: possibili copie tecniche del fornitore e tempo di cancellazione da esse. Se esistono, scrivere qui il tempo massimo.]"] },
    { titolo: "I tuoi diritti", testo: [
      "Puoi chiedere accesso, rettifica, cancellazione, limitazione e portabilità dei tuoi dati, e opporti al trattamento (artt. 15-18, 20, 21 del Regolamento).",
      `Scrivi a ${email}. Rispondiamo entro un mese.`] },
    { titolo: "Reclamo", testo: [
      "Puoi presentare reclamo al Garante per la protezione dei dati personali (garanteprivacy.it)."] },
    { titolo: "Decisioni automatiche", testo: [
      "Nessuna. Le risposte danno solo un segnale (in linea / da approfondire) e decide sempre una persona."] },
    { titolo: "Cookie", testo: [
      "La pagina usa solo strumenti tecnici necessari al funzionamento, senza tracciamento e senza pubblicità. [DA VERIFICARE dal tester: nessun cookie di terzi.]"] },
  ].map((s) => ({ titolo: s.titolo, testo: s.testo.join("\n") }));

  const bozza = INFORMATIVA_BOZZA === true;
  const corpo = sezioni.map((s) => `${s.titolo}\n${s.testo}`).join("\n\n");
  return { ok: true, versione: ver, bozza, sezioni, testo: bozza ? `${RIGA_BOZZA}\n\n${corpo}` : corpo };
}
