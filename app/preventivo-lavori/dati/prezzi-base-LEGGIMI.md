# prezzi-base.json - metodo e limiti

Compilato il 2026-12-17 con ricerca online, una sola volta (ARCHITETTURA §2.2, regola R17).

## Metodo
- Per ogni voce: 2-4 fonti italiane (guide costi 2025-2026, portali preventivi, studi tecnici). Le URL sono nel campo `fonte`.
- min/med/max: non una media aritmetica secca. Si sono scartati i valori palesemente fuori scala o di fonti datate (2013-2023), poi si è preso il bordo basso e alto credibile e un medio vicino al centro delle fonti più recenti.
- Importi in centesimi per unità. `lavoroId` e `unita` identici a `src/moduli/catalogo.js`.
- Tinteggiatura: le fonti danno euro per mq di PARETE; convertito in mq di casa con fattore 3 (scritto in `note`).

## Limiti
- Prezzi indicativi medi nazionali: al Nord e nelle grandi città possono essere più alti, al Sud più bassi.
- IVA: quasi nessuna fonte dice se è inclusa. Da considerare **IVA esclusa** (in ristrutturazione di solito 10%). Va scritto nella dicitura del PDF.
- Prezzi "fornitura + manodopera", salvo quanto detto in `note`. Esclusi imprevisti, ponteggi, opere condominiali.
- Nessun prezzario regionale ufficiale usato per i numeri (FVG 2025, Abruzzo 2026 esistono ma servono a lavori pubblici e non erano leggibili dagli estratti).
- Dati che invecchiano: rivedere entro 6 mesi (`eFuoriData`).
- Voci fuori dal catalogo attuale: vedi `lavori-base-proposta.md` (con prezzi già pronti da spostare qui).
