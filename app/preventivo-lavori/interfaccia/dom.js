// Aiuti comuni per le schermate. Mai null/undefined nel DOM: riempi() li filtra.
export function el(tag, attributi = {}, ...figli) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attributi || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2), v);
    else if (k === 'class') e.className = v;
    else e.setAttribute(k, v === true ? '' : String(v));
  }
  return riempi(e, figli);
}

export function riempi(contenitore, figli) {
  const lista = (Array.isArray(figli) ? figli : [figli]).flat(Infinity).filter((x) => x !== null && x !== undefined && x !== false);
  contenitore.replaceChildren(...lista.map((x) => (x instanceof Node ? x : document.createTextNode(String(x)))));
  return contenitore;
}

let contaId = 0;
// Campo con etichetta sopra (mai segnaposto al posto dell'etichetta). Restituisce { riga, input, errore(msg) }.
export function campo({ etichetta, nome, tipo = 'text', valore = '', unita = '', aiuto = '', ...altro }) {
  const id = 'c' + (++contaId);
  const input = el('input', { id, name: nome, type: tipo, value: valore ?? '', 'aria-describedby': id + 'e', ...altro });
  const msg = el('p', { id: id + 'e', class: 'errore-campo', role: 'alert' });
  const riga = el('div', { class: 'fr' },
    el('label', { for: id }, etichetta),
    aiuto ? el('span', { class: 'aiuto' }, aiuto) : null,
    el('span', { class: 'cella' }, input, unita ? el('span', { class: 'unita' }, unita) : null),
    msg);
  const errore = (testo) => {
    msg.textContent = testo ? 'Attenzione: ' + testo : '';
    input.setAttribute('aria-invalid', testo ? 'true' : 'false');
    riga.classList.toggle('ko', !!testo);
  };
  return { riga, input, errore };
}

export function scelta({ etichetta, nome, opzioni, valore }) {
  const id = 'c' + (++contaId);
  const sel = el('select', { id, name: nome }, opzioni.map(([v, t]) => el('option', { value: v, selected: v === valore }, t)));
  return { riga: el('div', { class: 'fr' }, el('label', { for: id }, etichetta), el('span', { class: 'cella' }, sel)), input: sel };
}

// Azione facoltativa dentro una finestra (es. "Salva prima una copia"): extra = { testo, azione: async () => ({ ok, messaggio }) }. Il messaggio compare nella finestra.
function bloccoExtra(extra) {
  if (!extra) return [];
  const msg = el('p', { class: 'aiuto', role: 'status' });
  const b = el('button', { type: 'button', class: 'btn sec', onclick: async () => {
    b.disabled = true;
    const r = await extra.azione();
    b.disabled = !!r?.ok; riempi(msg, r?.messaggio || '');
  } }, extra.testo);
  return [el('div', { class: 'azioni' }, b), msg];
}

// Finestra di conferma: "Annulla" a sinistra, azione a destra. Restituisce una promessa true/false.
export function conferma({ titolo, testo, azione = 'Elimina', pericolo = true, extra = null }) {
  return new Promise((risolvi) => {
    const d = el('dialog', { class: 'finestra', 'aria-labelledby': 'dlg-t' },
      el('h2', { id: 'dlg-t' }, titolo), el('p', {}, testo), bloccoExtra(extra),
      el('div', { class: 'azioni' },
        el('button', { type: 'button', class: 'btn sec', onclick: () => chiudi(false) }, 'Annulla'),
        el('button', { type: 'button', class: 'btn ' + (pericolo ? 'pericolo' : ''), onclick: () => chiudi(true) }, azione)));
    const chiudi = (v) => { d.close(); d.remove(); risolvi(v); };
    d.addEventListener('cancel', (ev) => { ev.preventDefault(); chiudi(false); });
    document.body.append(d); d.showModal();
  });
}

// Conferma forte: il bottone dell'azione si accende solo se si scrive la parola richiesta (es. CANCELLA). Promessa true/false.
export function confermaForte({ titolo, testo, parola, etichetta, azione, extra = null }) {
  return new Promise((risolvi) => {
    const campoParola = el('input', { id: 'dlg-parola', type: 'text', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false' });
    const ok = el('button', { type: 'button', class: 'btn pericolo', disabled: true, onclick: () => chiudi(true) }, azione);
    const d = el('dialog', { class: 'finestra', 'aria-labelledby': 'dlg-t' },
      el('h2', { id: 'dlg-t' }, titolo), el('p', {}, testo), bloccoExtra(extra),
      el('div', { class: 'fr' }, el('label', { for: 'dlg-parola' }, etichetta), el('span', { class: 'cella' }, campoParola)),
      el('div', { class: 'azioni' }, el('button', { type: 'button', class: 'btn sec', onclick: () => chiudi(false) }, 'Annulla'), ok));
    const chiudi = (v) => { d.close(); d.remove(); risolvi(v); };
    campoParola.addEventListener('input', () => { ok.disabled = campoParola.value.trim() !== parola; });
    d.addEventListener('cancel', (ev) => { ev.preventDefault(); chiudi(false); });
    document.body.append(d); d.showModal();
  });
}
