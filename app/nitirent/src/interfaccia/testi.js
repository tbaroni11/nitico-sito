// TUTTI i testi a schermo del consulente, in un solo posto. PROVVISORI (scritti dallo sviluppatore): li rifinisce il redattore.
// Le frasi fissate da una regola sono copiate alla lettera e segnate con il numero (R14, R38-R42, R17, R49).
export const T = {
  app: "NitiRent",
  caricamento: "Un attimo, sto caricando…",
  pubblicaNonPronta: "Questa pagina non è ancora disponibile.",
  provaLocale: "Modalità di prova: dati finti, niente è salvato online.",
  // Link nel piede: pagine statiche generate da strumenti/genera-pagine.mjs (cartella pagine/).
  piede: {
    guida: ["Guida", "pagine/guida.html"], informativa: ["Informativa candidati (privacy)", "pagine/informativa-candidati.html"], condizioni: ["Condizioni d'uso", "pagine/condizioni-uso.html"],
    privacy: ["Privacy consulenti", "pagine/privacy-consulenti.html"], accordo: ["Accordo sui dati (art. 28)", "pagine/accordo-art28.html"],
  },
  // Avvertenze di docs/legale/avvertenze-a-schermo.md, copiate alla lettera (numero = voce del file). Sono BOZZA fino alla revisione del professionista.
  avvisi: {
    sottoDomande: "Le risposte non escludono nessuno: decide sempre una persona.", // 6
    whatsapp: "Se invii il messaggio con WhatsApp, nome e telefono passano da WhatsApp (Meta).", // 7
    documenti: "L'app non raccoglie documenti. Eventuali documenti li chiede il consulente fuori dall'app.", // 8
    discriminazioni: "Non fare né scrivere distinzioni su nazionalità, religione, origine, stato civile, figli, salute, orientamento sessuale, opinioni, sindacato, età. Possono essere discriminazioni vietate dalla legge.", // 14
    anteprimaSocial: "Nome, descrizione e foto si vedono nell'anteprima quando condividi il link, anche sui social: non mettere dati personali (nomi, telefoni, indirizzi esatti, persone nelle foto).", // proposta del legale 2026-12-22
    scarto: "Il messaggio resta neutro: non indicare motivi.", // 16
    compenso: "Il patto sul compenso a carico di entrambe le parti va scritto nella proposta o nell'incarico.", // 17
    iva: "Regime e aliquota vanno confermati con il tuo commercialista.", // 18
    pdf: "Il PDF che scarichi è sotto la tua responsabilità: conservalo e cancellalo quando non serve.", // 19
    importi: "Gli importi sono un aiuto di calcolo, non una consulenza fiscale o legale.", // 20
  },
  menu: { impostazioni: "Impostazioni", esci: "Esci", case: "Le tue case" },

  // Errori dai dati: dicono cosa fare. Mai testi del server.
  errori: {
    credenziali_errate: "Email o password non corrette. Controlla e riprova.",
    email_gia_registrata: "Questa email ha già un accesso NiTico. Premi «Accedi» con la stessa password.",
    password_debole: "La password è troppo corta o troppo facile. Usane una di almeno 8 caratteri.",
    troppe_richieste: "Hai provato troppe volte. Aspetta un minuto e riprova.",
    conferma_email: "Ti abbiamo mandato un'email di conferma. Aprila, poi torna qui e premi «Accedi».",
    email_non_confermata: "Devi prima confermare l'email. Apri il messaggio che ti abbiamo mandato, poi premi «Accedi».",
    non_autenticato: "La sessione è scaduta. Accedi di nuovo.",
    profilo_mancante: "Hai già un accesso NiTico, ma non il profilo di NitiRent. Compila i dati qui sotto per completarlo.",
    account_cancellato:"Il tuo account NitiRent è stato cancellato, con tutti i dati. Il tuo accesso NiTico resta per le altre app. Se vuoi tornare su NitiRent, accedi di nuovo e completa il profilo.",
    non_permesso: "Non puoi fare questa operazione.",
    dati_non_validi: "Alcuni dati non sono giusti. Controlla i campi segnati e riprova.",
    non_trovata: "Non trovo questa casa. Torna all'elenco delle case.",
    foto_non_valida: "Questa foto non si può usare. Scegli un'immagine JPG o PNG.",
    foto_non_caricata: "La foto non è partita. Riprova tra poco.",
    rete: "Non riesco a collegarmi. Controlla la connessione e riprova.",
    non_configurato: "NitiRent non è ancora pronto su questo computer. Chiedi a chi l'ha installato di finire il collegamento.",
    generico: "Qualcosa non ha funzionato. Riprova tra poco. Se succede ancora, ricarica la pagina.",
  },

  accesso: {
    titolo: "Accedi a", entra: "Accedi", iscriviti: "Iscriviti", invio: "Accedi", invioIscrizione: "Crea il tuo accesso",
    email: "Email", password: "Password", nome: "Nome e cognome", agenzia: "Agenzia (facoltativa)", telefono: "Telefono WhatsApp",
    aiutoPassword: "Almeno 8 caratteri.", linkPrivacy: "Informativa privacy", linkGuida: "Guida",
    abilitazione: "Dichiaro di essere abilitato/a all'attività di agente immobiliare.", // R49
    condizioni: "Ho letto e accetto le condizioni d'uso.",
    completaTitolo: "Completa il profilo", completaInvio: "Completa il profilo", altraEmail: "Usa un'altra email",
    completaIntro: "Hai già un accesso NiTico, ma non il profilo di NitiRent. Scrivi i tuoi dati qui sotto. Email e password restano quelle di prima.",
    leggiCondizioni: "Leggi le condizioni d'uso",
    testoCondizioni: "Per usare NitiRent serve l'abilitazione all'attività di agente immobiliare. L'app ti aiuta a raccogliere e confrontare le richieste; la scelta dell'inquilino e ogni obbligo di legge restano a tuo carico. Bozza da rivedere.", // R49
    manca: { email: "Scrivi la tua email", password: "Scrivi la password", nome: "Scrivi il tuo nome", telefono: "Scrivi un numero di telefono di almeno 6 cifre",
      abilitazione: "Per iscriverti spunta la prima casella: sei abilitato all'attività di agente immobiliare", condizioni: "Per iscriverti spunta la casella delle condizioni d'uso" },
  },

  impostazioni: {
    occhiello: "Impostazioni", titolo: "Le tue", titoloEm: "impostazioni",
    s1: ["I dati del", "titolare"], s1Aiuto: "Il candidato li vede nell'informativa prima di scrivere. Servono ragione sociale, indirizzo ed email.",
    nome: "Nome e cognome", agenzia: "Agenzia", telefono: "Telefono WhatsApp", ragione: "Nome legale dell'attività (ragione sociale)", indirizzo: "Indirizzo", email: "Email per le richieste dei candidati sui loro dati",
    s2: ["L'IVA", "predefinita"], iva: "IVA sul compenso", iva22: "22%", iva0: "0% (senza IVA)", ivaAiuto: "È il valore di partenza per le nuove case. Ogni casa può cambiarlo.",
    s3: ["L'", "abbonamento"], abbProva: "Prova gratuita, nessun pagamento attivo: puoi creare case e fascicoli senza limiti.", abbAltro: "Abbonamento non attivo: puoi leggere e cancellare, ma non creare nuove case o fascicoli.",
    s4: ["Il testo", "sulla privacy"], informativaAiuto: "È il testo che il candidato legge prima di inviare la sua risposta.", mostra: "Mostra il testo", nascondi: "Nascondi il testo",
    s5: ["Il tuo", "account"], accountAiuto: "Puoi cancellare tutti i tuoi dati di NitiRent: profilo, case, candidati e foto. Il tuo accesso NiTico resta, perché serve anche alle altre app.",
    cancellaAccount: "Cancella il mio account NitiRent",
    confCancellaAccount: { titolo: "Cancellare il tuo account NitiRent?", frase: "Verranno cancellati subito tutti i tuoi dati di NitiRent: profilo, case, candidati e foto. Non si può annullare. Il tuo accesso NiTico resta per le altre app.", si: "Cancella tutto" },
    salva: "Salva", salvato: "Salvato.", emailNonValida: "Controlla l'email: manca la @ o il dominio (per esempio .it).",
  },

  elenco: {
    // D5: numero e parola non si separano (spazio non divisibile)
    occhiello: (nCase, nNuovi) => [nCase === 1 ? "1\u00a0casa" : `${nCase}\u00a0case`, nNuovi ? (nNuovi === 1 ? "1\u00a0candidato\u00a0nuovo" : `${nNuovi}\u00a0candidati\u00a0nuovi`) : null].filter(Boolean).join(" · "), occhielloVuoto: "Nessuna casa", titolo: "Le tue", titoloEm: "case", nuova: "Nuova casa",
    vuoto: "Non hai ancora nessuna casa. Premi «Nuova casa» e scrivi il nome e il canone.",
    proroga: "Allunga il tempo", nessunCandidato: "Nessun candidato per ora", linkSpento: "Link spento",
    nuovi: (n) => (n === 1 ? "1 candidato nuovo" : `${n} candidati nuovi`),
    candidati: (n) => (n === 1 ? "1 candidato" : `${n} candidati`),
    scelto: "Inquilino scelto",
    pillNuovi: (n) => (n === 1 ? "1 nuovo" : `${n} nuovi`), pillAssegnata: "Assegnata",
    abbonamentoScaduto: "Con l'abbonamento non attivo non puoi creare nuove case.",
    fotoAlt: (nome) => `Foto di ${nome}`, fotoDaAggiungere: "Foto da aggiungere",
  },

  casa: {
    occhiello: "Scheda casa", nuovaOcchiello: "Nuova casa", nuovaTitolo: "Una nuova", nuovaTitoloEm: "casa", pillAttiva: "Link attivo", pillAssegnata: "Assegnata", pillSpenta: "Link spento",
    s1: ["I", "dati"], nome: "Nome della casa (per esempio: Bilocale in corte)", descrizione: "Descrizione (facoltativa)", classe: "Classe energetica (APE), facoltativa", classeNonIndicata: "Non indicata", foto: "Foto, fino a 4", aggiungiFoto: "Aggiungi una foto", togli: "Togli", fotoMax: "Hai già 4 foto. Togline una per aggiungerne un'altra.", fotoCarico: "Sto caricando la foto…",
    s2: ["Le", "condizioni"], canone: "Canone mensile, in euro", utenze: "Anticipo utenze al mese, in euro (facoltativo)", conguaglio: "Ogni quanti mesi fare il conto delle utenze con i consumi veri (facoltativo)",
    cauzione: "Mesi di cauzione", cauzioneAiuto: "Scrivi 0, 1, 2 o 3 mensilità intere: la legge ammette al massimo 3.", contratto: "Tipo di contratto", c44: "4+4 libero", c32: "3+2 concordato",
    commissione: "Commissione, in % del canone di un anno", iva: "IVA sul compenso", iva22: "22%", iva0: "0% (senza IVA)",
    redditoMultiplo: "Reddito minimo: quante volte il canone", maxPersone: "Persone con reddito che vanno bene senza domande in più", animali: "Animali: da approfondire (non è un no)", fumo: "Fumo in casa: da approfondire (non è un no)",
    avvisoRacconto: "Mostra al candidato l'avviso nel campo «Raccontami di più» (consigliato)", condizioniLibere: "Altre condizioni per il candidato (facoltative)",
    cauzioneIntera: "La cauzione si scrive in mensilità intere: 0, 1, 2 o 3.",
    numeroNonValido: "Scrivi un numero intero, da 1 in su.",
    predefiniti: "NitiRent ha già messo i valori di partenza: cauzione 2 mensilità, commissione 10%, reddito minimo 3 volte il canone, 2 persone con reddito. Puoi cambiarli se serve per questa casa.",
    s3: ["Il", "link"], s4: ["La", "conservazione"],
    costiOcchiello: "Quanto costa", costiTitolo: ["Quanto", "costa"],
    salva: "Salva la casa", salvata: "Casa salvata.", salvaErrori: "Controlla i campi segnati in rosso: qualcosa non va.",
    quota: "Quota del proprietario (stessa percentuale)", quotaAiuto: "La vedi solo tu: non compare nella pagina del candidato né nel fascicolo.",
    anteprimaAssente: "Scrivi il canone per vedere i costi indicativi.",
  },

  // R14, R38-R42: frasi fisse
  costi: {
    titolo: "Costi indicativi alla firma del contratto", // R14 (mai "totale per prenotare")
    cauzione: (mesi) => `Cauzione, ${mesi} mensilità`, cauzioneNota: "frutta interessi legali a favore dell'inquilino", // R41
    cauzioneSpiegazione: "La cauzione è la garanzia che l'inquilino versa. Su questa somma maturano interessi legali, che vanno all'inquilino.", // DA VERIFICARE esperto-settore
    utenzeSpiegazione: "Sono somme anticipate per le spese della casa (per esempio acqua, riscaldamento, condominio). A scadenze fisse si fa il conto con le spese reali.",
    compensoSpiegazione: "È il compenso di chi ti ha messo in contatto con la casa (il mediatore). Si paga solo se il contratto viene firmato.",
    primoMese: "Primo mese di canone",
    utenze: "acconto spese/utenze, con conguaglio su consumi reali", // R40
    compenso: "Compenso di mediazione (dovuto solo se il contratto si conclude)", // R39
    compensoDettaglio: (perc, iva) => (iva === 0 ? `${perc}% del canone di un anno, senza IVA` : `${perc}% del canone di un anno, più IVA ${iva}%`),
    totale: "Totale indicativo",
    nota: "Importi indicativi, non è una richiesta di pagamento. Il compenso è dovuto solo alla conclusione dell'affare.", // R38
    altri: "possibili altri costi (registro, bollo)", // R42
  },

  // Pagina del candidato (senza login). Provvisori, li rifinisce il redattore. Le frasi di regola (R14, R38-R42, R44, R46, R15) vengono da costi/moduli.
  pubblica: {
    occhiello: "In affitto", canone: "Canone", contratto: "Contratto",
    s1: ["Le", "condizioni"], cauzione: "Cauzione", mensilita: (m) => `${m} mensilità`, tipoContratto: "Tipo di contratto", altre: "Altre condizioni",
    s3: ["Sei domande,", "un minuto"], domanda: (n) => `Domanda ${n} di 6`, data: (n, r) => `Domanda ${n} di 6 · hai risposto: ${r}`,
    si: "Sì", no: "No", assistenza: "Ho un animale di assistenza", aiutoAnimali: "Gli animali di assistenza, come i cani guida, non contano.",
    s4: ["I tuoi", "dati"], obbligatori: "I campi con * sono obbligatori.", nome: "Nome e cognome", telefono: "Telefono", persone: "Quante persone siete", personeReddito: "Quante hanno un reddito che si può dimostrare",
    daQuando: "Da quando ti serve la casa (facoltativo)", daQuandoAiuto: "Per esempio: febbraio.", lavoro: "Lavoro di chi firma (facoltativo)", racconto: "Raccontami di più (facoltativo)",
    informativaLeggi: "Leggi l'informativa sulla privacy",
    mancano: (lista) => `Per inviare mancano: ${lista}.`, tutto: "Hai risposto a tutto: puoi inviare.",
    mancaRisposte: (n) => (n === 1 ? "1 risposta" : `${n} risposte`),
    mancaCampi: { nome: "il tuo nome", telefono: "il telefono", persone: "quante persone siete", personeReddito: "quante hanno un reddito", informativaLetta: "la spunta «Ho letto l'informativa»", altro: "qualche campo da controllare" },
    mancanoRisposte: (n) => (n === 1 ? "Manca 1 risposta" : `Mancano ${n} risposte`), mancanoDati: "Mancano i tuoi dati", mancaDati: (n) => (n === 1 ? "1 dato" : `${n} dati`), // pulsante inattivo e riga "manca" (provvisori)
    invia: "Invia al consulente su WhatsApp", inviaSenzaWa: "Invia la richiesta", scriviWa: "Scrivi al consulente su WhatsApp",
    redditoOltre: "Le persone con reddito non possono essere più delle persone in tutto.",
    reteGiu: "Non riesco a inviare la richiesta. Riprova tra poco, oppure scrivi direttamente al consulente su WhatsApp: il messaggio è già pronto.",
    reteGiuSenzaWa: "Non riesco a inviare la richiesta online. Controlla la connessione e riprova tra poco.",
    inviata: ["Richiesta", "inviata"], inviataWaTitolo: ["Ultimo", "passo"], inviataTesto: "La tua richiesta è già arrivata al consulente. Per essere ricontattato più in fretta, mandagli anche il messaggio su WhatsApp: è già scritto, devi solo premere Invia.", inviataWaFine: "Dopo l'invio su WhatsApp puoi chiudere questa pagina.",
    inviataSenzaWa: "Il consulente ha ricevuto la tua richiesta e ti contatterà.", inviataFine: "Hai finito: non devi fare altro. Puoi chiudere questa pagina.", apriWa: "Invia il messaggio su WhatsApp",
    nonDisponibile: { titolo: ["Questa casa non è più", "disponibile"], testo: "Questa casa non riceve più richieste. Se hai ricevuto il link da poco, scrivi al consulente per chiedere informazioni." },
    nonTrovata: { titolo: ["Non trovo", "questa casa"], testo: "Chiedi al consulente il link nuovo." },
    nonPronta: { titolo: ["Questa casa non può ancora", "ricevere richieste"], testo: "Il consulente deve ancora completare i dati della casa. Riprova tra qualche giorno o scrivigli direttamente." },
    nonCaricata: { titolo: ["Non riesco ad", "aprire la pagina"], riprova: "Riprova" },
    fotoAlt: (nome) => `Foto di ${nome}`, fotoAltN: (nome, n) => `Foto ${n} di ${nome}`,
  },

  link: {
    etichetta: "Link per i candidati. Mandalo a chi cerca casa.", copia: "Copia il link", copiato: "Copiato.", nonCopiato: "Non riesco a copiare. Seleziona il testo e copialo a mano.",
    qrAlt: "Codice QR con il link per i candidati", testiTitolo: "Testi pronti da copiare",
    primaRisposta: "Prima risposta a chi chiede informazioni", social: "Testo per i social", copiaTesto: "Copia il testo",
    condividi: "Condividi", whatsapp: "Condividi su WhatsApp", facebook: "Condividi su Facebook", altro: "Condividi con un'altra app", copiaCondivisione: "Copia il link",
    aiutoSocial: "Instagram non accetta link nei post. Dal telefono premi «Condividi con un'altra app» e scegli Instagram per una storia. Oppure metti il link nel tuo profilo.",
    spento: "Il link è spento: la casa non riceve più richieste.",
    manca: "Scrivi la classe energetica (la lettera del certificato APE): negli annunci è obbligatoria.", // D.Lgs. 192/2005 art. 6 c. 8
  },

  conservazione: {
    casa: (data) => `I dati dei candidati si cancellano da soli il ${data}.`,
    scelto: (data) => `Hai scelto l'inquilino: i suoi dati si cancellano da soli il ${data}.`,
    aiuto: "Se ti servono più a lungo, puoi allungare il tempo. Scrivi il motivo. La nuova data può arrivare a 12 mesi dopo la prima candidatura ricevuta. Ogni candidato si cancella comunque al massimo 12 mesi dopo la sua candidatura.",
    nuovaData: "Nuova data di cancellazione", motivo: "Motivo della proroga", proroga: "Allunga il tempo", prorogata: (data) => `Tempo allungato: i dati si cancellano il ${data}.`,
    scriviData: "Scegli la nuova data",
  },

  candidati: {
    occhiello: (nome, n) => `${nome} · ${n === 1 ? "1\u00a0candidato" : `${n}\u00a0candidati`}`, titolo: "I tuoi", titoloEm: "candidati", fascicolo: "Crea fascicolo per il proprietario",
    vuoto: "Nessun candidato per ora. Quando qualcuno compila la pagina della casa, lo trovi qui.",
    seleziona: (nome) => `Seleziona ${nome}`, selezionati: (n) => (n === 1 ? "1 selezionato" : `${n} selezionati`),
    creaFascicolo: "Crea fascicolo", scegli: "Scegli inquilino", scegliInquilino: "Scegli come inquilino", perFascicolo: "Nel fascicolo",
    aiutoElenco: "Per il fascicolo spunta i candidati nella casella «Nel fascicolo», poi premi «Crea fascicolo». Per scegliere l'inquilino apri la scheda del candidato e premi «Scegli come inquilino».",
    comeSiLegge: "Come si legge questa lista", colonne: ["Nel fascicolo", "Nome", "Esiti", "Stato", "Azioni"],
    legenda: "In linea: la risposta va bene per la casa. Da approfondire: chiedi al candidato. Non è un no.", apri: "Apri scheda", chiudi: "Chiudi scheda", whatsapp: "WhatsApp",
    nucleoPersone: (n) => (n === 1 ? "1 persona" : `${n} persone`), nucleoReddito: (n) => `${n} con reddito`,
    stati: { nuovo: "Nuovo", documenti: "Documenti richiesti", visita: "Da visitare", scelto: "Scelto", scartato: "Scartato" }, // R17
    esiti: { persone: "Persone con reddito", lavoro: "Lavoro", reddito: "Reddito", documenti: "Documenti", abitazione: "Abitazione", animali: "Animali", fumo: "Fumo in casa" },
    inLinea: "In linea", daApprofondire: "Da approfondire",
    legendaRombi: "I sette rombi, nell'ordine: persone con reddito, lavoro, reddito, documenti, abitazione, animali, fumo in casa. Rombo pieno: in linea. Rombo vuoto: da approfondire.",
    riassuntoEsiti: (si, da) => `${si === 1 ? "1 risposta" : `${si} risposte`} in linea, ${da} da approfondire`, esitiTitolo: "Esiti",
    daQuando: "Cerca da", lavoro: "Lavoro", racconto: "Racconta di sé", telefono: "Telefono", animaliTesto: "Quali animali", cambiaStato: "Cambia stato", messaggi: "Messaggi pronti da copiare",
    msgDocumenti: "Richiesta documenti", msgScarto: "Scarto gentile", msgRisposta: "Risposta al candidato", copia: "Copia", copiato: "Copiato.",
    cancella: "Cancella candidato", conf: { annulla: "Annulla" },
    confCancella: (nome) => ({ titolo: "Cancellare questo candidato?", frase: `Verranno cancellati subito tutti i dati di ${nome}. Non si può annullare.`, si: "Cancella" }), // R20
    confScegli: (nome, casa, altri, giorni) => ({
      titolo: "Scegliere questo inquilino?",
      frase: `Scegli ${nome} per «${casa}». ${altri === 0 ? "Non ci sono altri candidati da cancellare." : altri === 1 ? "Verrà cancellato 1 candidato, l'altro di questa casa." : `Verranno cancellati ${altri} candidati, tutti gli altri di questa casa.`} Il link della casa si spegne. I dati di ${nome} si cancellano da soli dopo ${giorni} giorni. Non si può annullare.`, // R19b
      si: "Scegli e cancella gli altri" }),
    scelta: (n) => (n === 0 ? "Inquilino scelto." : n === 1 ? "Inquilino scelto. Cancellato 1 candidato." : `Inquilino scelto. Cancellati ${n} candidati.`),
    cancellato: "Candidato cancellato.", scartoGia: "Questo candidato è scartato. Il suo testo resta visibile.",
  },

  fascicolo: {
    occhiello: "Fascicolo", titolo: "Il fascicolo per il", titoloEm: "proprietario", stampa: "Stampa o salva come PDF", indietro: "Torna ai candidati",
    aiutoStampa: "Nella finestra di stampa scegli «Salva come PDF». Poi attiva «Grafica di sfondo», così si vedono anche i colori.",
    avvisoTitolo: "Controlla prima di creare il fascicolo",
    avvisoNumeri: (nomi) => `Nel testo scritto da ${nomi} ci sono numeri che sembrano un telefono o un'email. Il fascicolo non deve contenere contatti: controlla il testo prima di mandarlo al proprietario.`,
    creaComunque: "Crea lo stesso", scegliAlmeno: "Spunta almeno un candidato con la casella «Nel fascicolo», nella lista dei candidati.", nessuno: "Torna ai candidati e seleziona almeno un candidato.",
    coperOcchiello: (data) => `Proposta di candidati${data ? ` · ${data}` : ""}`, riservato: "Fascicolo riservato", confronto: "Confronto", schede: "Schede dei candidati",
    cifre: { canone: "Canone", candidati: "Candidati", contratto: "Contratto" }, sintesi: "Candidati in sintesi", nucleo: "Chi vive in casa",
    confrontoOcchiello: "Confronto", confrontoTitolo: "I candidati", confrontoEm: "a confronto", gruppoNucleo: "Chi vive in casa", gruppoRisposte: "Le sei risposte",
    persone: "Persone", conReddito: "Persone con reddito", laCasa: "La casa",
    schedeOcchiello: "Schede", schedeTitolo: "Chi", schedeEm: "sono", comeLeggere: "Come leggere gli esiti",
    inLineaSpiega: "La risposta va bene per la casa.", daApprofondireSpiega: "Da chiarire con il candidato. Non è un no.",
    realizzato: "Realizzato con", esito: "Esito", nCandidati: (n) => (n === 1 ? "1 candidato" : `${n} candidati`),
    abbonamentoScaduto: "Con l'abbonamento non attivo non puoi creare nuovi fascicoli.",
  },
};
