// R17. Stati del candidato. "scelto" si imposta solo con la funzione SQL "Scegli inquilino" (R19b).
export const STATI = Object.freeze(["nuovo", "documenti", "visita", "scelto", "scartato"]);

export function cambiaStato(da, a) {
  if (!STATI.includes(da) || !STATI.includes(a)) return { ok: false, motivo: "Stato sconosciuto" };
  if (da === "scelto") return { ok: false, motivo: a === "scelto" ? "Gia in questo stato" : "L'inquilino e gia scelto" };
  if (da === a) return { ok: false, motivo: "Gia in questo stato" };
  if (a === "scelto") return { ok: false, motivo: "Usa Scegli inquilino" };
  return { ok: true };
}
