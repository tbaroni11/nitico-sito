# Proposta lavori da aggiungere a catalogo.js (con prezzi già ricercati)

Non in catalogo oggi: se vengono aggiunti con questi `id` e `unita`, le righe sotto vanno copiate in `prezzi-base.json` (centesimi per unità, data 2026-12-17). IVA non specificata dalle fonti (considerare esclusa).

| id proposto | nome | unita | parametro | min | med | max | fonti | note |
|---|---|---|---|---|---|---|---|---|
| rimozione_pavimenti | Rimozione vecchi pavimenti | mq | mq (default mq casa) | 800 | 1300 | 2000 | Cronoshare https://www.cronoshare.it/quanto-costa/cambiare-pavimento-casa ; Studio Madera https://studiomadera.it/news/73-costo-ristrutturazione-prezzo | 7 euro moquette, 10-13 piastrelle, 20 marmo; smaltimento escluso |
| porte_interne | Porte interne | pezzo | numero porte | 25000 | 40000 | 100000 | Cronoshare https://www.cronoshare.it/quanto-costa/cambiare-porte-interne-casa ; Studio Madera https://studiomadera.it/news/2-porte | tamburata 300-420 posata; laccate/pregio fino a 1000 |
| cucina_opere | Cucina: opere murarie e impianti (senza mobili) | a_corpo | - | 200000 | 400000 | 700000 | Idealista https://www.idealista.it/news/node/180465 ; Cronoshare https://www.cronoshare.it/blog/prezzo-per-ristrutturare-cucina/ ; Cosedicasa https://www.cosedicasa.com/esperto-risponde/progetto-ristrutturazione-costi-spostare-cucina-stanza-inpiu-cabina-armadio-41836 | impianti 1000-3000 + rivestimenti e assistenza muraria. VOCE DEBOLE |
| climatizzazione | Climatizzazione | pezzo | numero split (stanze) | 60000 | 90000 | 150000 | Selectra https://selectra.net/energia/attualita/installare-climatizzatore-fisso-prezzo-posa-tempi-condominio ; Sostariffe https://www.sostariffe.it/energia-elettrica-gas/faq/quanto-costa-installare-un-condizionatore ; Studio Madera https://studiomadera.it/news/73-costo-ristrutturazione-prezzo | per unità interna installata; monosplit 700-1500, dual 1200-2500 |
| demolizione_tramezzi | Demolizione tramezzi | mq | mq di parete | 1500 | 2500 | 4000 | Studio Madera https://studiomadera.it/news/102-tramezzo-demolizione ; Cronoshare https://www.cronoshare.it/quanto-costa/demolire-parete | 15 senza smaltimento; 20-40 con smaltimento |
| cartongesso | Pareti / controsoffitti in cartongesso | mq | mq | 3000 | 5000 | 8500 | Studio Madera https://studiomadera.it/news/571-cartongesso-costo ; Idealista https://www.idealista.it/news/node/184478 ; Wikicasa https://www.wikicasa.it/news/?p=25607 | parete semplice 35-60; doppia lastra/isolata 60-85; REI fino a 150 |
| intonaci | Rifacimento intonaci interni | mq | mq di parete | 1500 | 2500 | 4500 | Cronoshare https://www.cronoshare.it/quanto-costa/intonacatore ; Prezzario FVG 2025 https://www.regione.fvg.it/rafvg/cms/RAFVG/infrastrutture-lavori-pubblici/lavori-pubblici/prezzario-2025/?cod=41.1.PQ1 | 10-30 media 20; prezzario FVG interni circa 45; esclusa demolizione (15/mq) |
| cappotto | Cappotto / isolamento esterno | mq | mq di facciata | 5500 | 9500 | 15000 | Studio Madera https://studiomadera.it/news/155-cappotto-termico ; Facile.it https://www.facile.it/energia-luce-gas/guida/cappotto-termico-interno-o-esterno.html | ponteggio a parte 10-15/mq; in condominio serve delibera |
| massetto | Massetto | mq | mq (default mq casa) | 1800 | 2700 | 4500 | Edilizia.com https://www.edilizia.com/guide/massetto-sottofondo-differenze-spessori-asciugatura-costi/ ; Studio Madera https://studiomadera.it/news/153-riscaldamentopavimento ; Money.it https://www.money.it/quanto-costa-ristrutturare-casa-bonus-tempi | dipende dallo spessore (5-8 cm). VOCE DEBOLE |
| smaltimento_macerie | Smaltimento macerie | a_corpo | - | 30000 | 70000 | 150000 | Areasosta https://areasosta.com/faq/quanto-costa-un-cassone-di-macerie ; Studio Madera https://studiomadera.it/news/73-costo-ristrutturazione-prezzo | cassone 190 + 20-65 euro/mc; appartamento 5-20 mc. In alternativa unità "mc" (non ammessa oggi) |
| pratica_cila | Pratica CILA (tecnico) | a_corpo | - | 40000 | 90000 | 150000 | Studio Madera https://studiomadera.it/news/124-parcella ; PMI.it https://www.pmi.it/impresa/normativa/323026/cila-quanto-costa.html | escluse marche e diritti comunali; catasto a parte (circa 500) |
| direzione_lavori | Direzione lavori | a_corpo | - | 80000 | 200000 | 500000 | Studio Madera https://studiomadera.it/news/129-direzionelavoriristrutturazioni ; Studio Madera https://studiomadera.it/news/73-costo-ristrutturazione-prezzo | di solito 3-8% dei lavori: a corpo è una forzatura. VOCE DEBOLE |

## Parametri utili (da fonti) non gestiti oggi
- Impianto elettrico: alternativa a `punto` (25-80 euro per punto luce/presa).
- Impianto idraulico: alternativa a `punto` acqua (180-220 euro) o a `bagno`.
- Tinteggiatura: fascia alta se servono stuccature/rasature (+15-30 euro/mq parete).
- Bagno: +20-30% se si sposta la disposizione dei sanitari.
- Direzione lavori e sicurezza: sarebbero una percentuale sul totale lavori (unità non prevista).
