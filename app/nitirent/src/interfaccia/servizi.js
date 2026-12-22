// Punto unico da cui le schermate prendono i dati. Di base i moduli veri di src/dati; in locale con ?prova=1 un finto con dati inventati.
import * as consulente from "../dati/consulente.js";
import * as case_ from "../dati/case.js";
import * as candidati from "../dati/candidati.js";
import * as pubblico from "../dati/pubblico.js"; // pagina del candidato: nessun login, nessuna libreria supabase
import { dammiClient } from "../dati/client.js";
import { urlFoto } from "../dati/case.js";

export const D = {
  consulente, case: case_, candidati, pubblico, prova: false,
  urlFoto: async (percorso) => urlFoto(await dammiClient(), percorso), // indirizzo pubblico della foto
};

// La prova e ammessa SOLO su localhost (mai online).
export const provaAmmessa = () => ["localhost", "127.0.0.1"].includes(location.hostname) && /[?&]prova=1(&|$)/.test(location.search);

export async function usaProva() {
  const p = await import("../dati/prova.js");
  Object.assign(D, p.finto, { prova: true });
}
