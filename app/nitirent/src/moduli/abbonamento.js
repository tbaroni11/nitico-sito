// Abbonamento (spento: R33). Riguarda SOLO la creazione di nuove case e fascicoli: mai letture, cancellazioni, proroghe, scelta.
import { dataValida } from "./conservazione.js";

export function statoAbbonamento(consulente, oggi, config) {
  let attivi;
  try { attivi = config?.PAGAMENTI_ATTIVI; } catch { attivi = undefined; }
  if (attivi !== true) return { puoCreare: true, motivo: "prova" }; // spento (o config illeggibile): nessuno resta bloccato
  const scaduto = { puoCreare: false, motivo: "scaduto" };
  let stato, fino;
  try { stato = consulente?.abbonamento_stato; fino = consulente?.abbonamento_fino; } catch { return scaduto; }
  if ((stato !== "attivo" && stato !== "prova") || !dataValida(fino) || !dataValida(oggi) || fino < oggi) return scaduto;
  return { puoCreare: true, motivo: stato };
}
