// MODULO CRITICO (R14, R22, R23, R38-R42, R45, R47). Testi pronti e link. Nessuna emoji, nessun importo di reddito.
// Testo non costruibile (casa o link mancanti) = "" : l'interfaccia nasconde il pulsante.
import { pulisci, taglia, soloCifre } from "./testo.js";
import { euro } from "./formattazione.js";
import { ANTEPRIMA_BASE } from "./config.js";

const WA_MAX = 1500;
const leggi = (o, k) => { try { return o?.[k]; } catch { return undefined; } };
const nomeCasa = (casa) => pulisci(leggi(casa, "nome"));
// Unico controllo dei link: http/https, niente spazi, niente user:pass@ nell'indirizzo.
const linkOk = (l) => /^https?:\/\/[^\s/?#@]+([/?#]\S*)?$/.test(pulisci(l));

export function testoPrimaRisposta(arg) {
  const casa = leggi(arg, "casa"), link = leggi(arg, "link");
  const nome = nomeCasa(casa);
  if (!nome || !linkOk(link)) return "";
  return `Buongiorno, grazie per l'interesse per ${nome}. Qui trovi la scheda della casa, i costi indicativi e poche domande a cui rispondere: ${pulisci(link)}`;
}

// R23, R22: solo questi due documenti.
export function testoRichiestaDocumenti(arg) {
  const casa = leggi(arg, "casa");
  const nome = nomeCasa(casa);
  if (!nome) return "";
  return `Buongiorno, per proseguire con ${nome} mi servono questi due documenti di chi contribuisce al pagamento del canone: 1) l'ultima dichiarazione dei redditi; 2) l'ultima busta paga o l'ultimo cedolino pensione. Puoi inviarmeli in foto o in PDF. Grazie.`;
}

// R45: identico per ogni casa e candidato, mai motivi.
export function testoScarto() {
  return "Grazie per l'interesse. Per questa casa abbiamo scelto un'altra proposta.";
}

export function testoSocial(arg) {
  const casa = leggi(arg, "casa"), link = leggi(arg, "link");
  const nome = nomeCasa(casa);
  const canone = euro(leggi(casa, "canoneCent"));
  if (!nome || !canone || !linkOk(link)) return "";
  const descrizione = pulisci(leggi(casa, "descrizione")); // R27
  const classe = pulisci(leggi(casa, "classeEnergetica")); // D.Lgs. 192/2005 art. 6 c. 8: l'annuncio riporta la classe energetica
  const base = `Affitto: ${nome}. Canone ${canone} al mese.${classe ? ` Classe energetica (APE): ${classe}.` : ""} Descrizione, costi indicativi e richiesta di informazioni qui: ${pulisci(link)}`;
  return descrizione ? `${base}\n${descrizione}` : base;
}

// R47: solo Si/No, nome, telefono e numeri di persone. Mai importi, racconto, testi liberi, ne ✅/⚠️.
export function messaggioCandidato(arg) {
  const casa = leggi(arg, "casa"), dati = leggi(arg, "dati");
  const nome = pulisci(leggi(dati, "nome"));
  if (!nomeCasa(casa) || !nome) return "";
  const r = leggi(dati, "risposte");
  const siNo = (id, anche = []) => {
    const v = leggi(r, id);
    return v === "si" || anche.includes(v) ? "Si" : v === "no" ? "No" : "";
  };
  const righe = [
    ["Nome", nome],
    ["Telefono", pulisci(leggi(dati, "telefono"))],
    ["Persone", Number.isInteger(leggi(dati, "persone")) ? String(dati.persone) : ""],
    ["Persone con reddito", Number.isInteger(leggi(dati, "personeReddito")) ? String(dati.personeReddito) : ""],
    ["Lavoro con reddito dimostrabile", siNo("lavoro")],
    ["Reddito del nucleo sufficiente", siNo("reddito")],
    ["Puo fornire i documenti", siNo("documenti")],
    ["Abitazione principale", siNo("abitazione")],
    ["Animali", siNo("animali")], // R4: con "assistenza" la riga manca, come nel PDF
    ["Si fuma in casa", siNo("fumo")],
    ["Ho letto l'informativa", leggi(dati, "informativaLetta") === true ? "Si" : ""],
  ];
  return [`Nuova richiesta per ${nomeCasa(casa)}`, ...righe.filter(([, v]) => v !== "").map(([k, v]) => `${k}: ${v}`)].join("\n");
}

// Solo cifre e "+" iniziale; senza prefisso internazionale si aggiunge 39. Meno di 6 cifre = null.
export function linkWhatsApp(telefono, testo) {
  const t = pulisci(telefono);
  let cifre = soloCifre(t);
  if (cifre.length < 6) return null;
  if (t.startsWith("+")) { /* gia con prefisso */ }
  else if (cifre.startsWith("00")) cifre = cifre.slice(2);
  else if (!(cifre.length >= 11 && cifre.startsWith("39"))) cifre = "39" + cifre;
  const corpo = encodeURIComponent(taglia(typeof testo === "string" ? testo : "", WA_MAX)); // il testo intero resta copiabile
  return `https://wa.me/${cifre}?text=${corpo}`;
}

// R30: nell'indirizzo solo il token. Token sbagliato = errore (e un difetto, non un dato dell'utente).
export function linkPubblico(base, token) {
  if (typeof token !== "string" || !/^[0-9a-f]{32,}$/.test(token)) throw new Error("Token non valido");
  const b = pulisci(base).replace(/\/+$/, "");
  if (!linkOk(b)) throw new Error("Indirizzo di base non valido");
  return `${b}/#/q/${token}`;
}

// Link da condividere sui social: passa dal servizio di anteprima. Con ANTEPRIMA_BASE vuoto torna il link diretto (serve base).
export function linkCondivisione(token, base = "", anteprima = ANTEPRIMA_BASE) {
  if (typeof token !== "string" || !/^[0-9a-f]{32,}$/.test(token)) throw new Error("Token non valido");
  if (!anteprima) return linkPubblico(base, token);
  const b = pulisci(anteprima).replace(/\/+$/, "");
  if (!linkOk(b)) throw new Error("Indirizzo di anteprima non valido");
  return `${b}/c/${token}`;
}

// Solo testo e link veri (http/https): altrimenti "" e il pulsante non si crea.
export const linkWhatsAppCondivisione = (testo, link) => (typeof testo === "string" && linkOk(link) ? `https://wa.me/?text=${encodeURIComponent(testo.includes(link) ? testo : `${testo}\n${link}`)}` : "");
export const linkFacebook = (link) => (linkOk(link) ? `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(link)}` : "");
