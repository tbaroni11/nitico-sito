// NiTico - sito vetrina. Nessun cookie, nessuna statistica.
(function () {
  var rm = matchMedia('(prefers-reduced-motion:reduce)').matches;

  // 1. Le parole dei titoli entrano una alla volta (si spezzano i testi, anche dentro <em>)
  function spezza(el) {
    var k = 0;
    (function giro(n) {
      Array.prototype.slice.call(n.childNodes).forEach(function (c) {
        if (c.nodeType === 3) {
          var f = document.createDocumentFragment();
          c.nodeValue.split(/(\s+)/).forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) { f.appendChild(document.createTextNode(' ')); return; }
            var s = document.createElement('span');
            s.className = 'w';
            s.style.setProperty('--k', k++);
            s.textContent = p;
            f.appendChild(s);
          });
          n.replaceChild(f, c);
        } else if (c.nodeType === 1 && c.tagName !== 'BR') giro(c);
      });
    })(el);
  }
  Array.prototype.forEach.call(document.querySelectorAll('.words'), spezza);

  // 2. Entrata all'apparire sullo schermo
  var vede = new IntersectionObserver(function (voci) {
    voci.forEach(function (v) {
      if (!v.isIntersecting) return;
      v.target.classList.add('in');
      vede.unobserve(v.target);
    });
  }, { threshold: 0.15 });
  Array.prototype.forEach.call(document.querySelectorAll('.rv, .words, .rv-grid, .rule'), function (e) { vede.observe(e); });

  // 3. Video: si caricano e partono solo quando sono visibili (con poco movimento restano sul poster)
  var video = document.querySelectorAll('video[data-src]');
  if (!rm && video.length) {
    var vv = new IntersectionObserver(function (voci) {
      voci.forEach(function (v) {
        var e = v.target;
        if (v.isIntersecting) {
          if (!e.src) e.src = e.dataset.src;
          var p = e.play();
          if (p && p.catch) p.catch(function () {});
        } else e.pause();
      });
    }, { rootMargin: '100px' });
    Array.prototype.forEach.call(video, function (e) { vv.observe(e); });
  }

  // 5. Chi siamo: si passa da una persona all'altra (schede, frecce, tastiera, swipe)
  var duo = document.querySelector('.duo');
  if (duo) {
    var pers = duo.querySelectorAll('.pers'), tab = duo.querySelectorAll('[role=tab]'), cur = 0, x0 = null;
    var mostra = function (i) {
      i = (i + pers.length) % pers.length;
      if (i === cur) return;
      pers[cur].classList.remove('on'); pers[cur].classList.add('esce');
      var prima = pers[cur];
      setTimeout(function () { prima.classList.remove('esce'); }, 900);
      pers[i].classList.add('on');
      tab[cur].setAttribute('aria-selected', 'false'); tab[i].setAttribute('aria-selected', 'true');
      cur = i; duo.setAttribute('data-i', i);
      duo.querySelector('.duo-n').textContent = '0' + (i + 1) + ' / 0' + pers.length;
    };
    Array.prototype.forEach.call(tab, function (b, i) { b.addEventListener('click', function () { mostra(i); }); });
    duo.querySelector('.duo-p').addEventListener('click', function () { mostra(cur - 1); });
    duo.querySelector('.duo-s').addEventListener('click', function () { mostra(cur + 1); });
    duo.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') mostra(cur + 1); if (e.key === 'ArrowLeft') mostra(cur - 1); });
    duo.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    duo.addEventListener('touchend', function (e) { if (x0 === null) return; var d = e.changedTouches[0].clientX - x0; if (Math.abs(d) > 50) mostra(cur + (d < 0 ? 1 : -1)); x0 = null; });
  }

  // 6. Modulo contatti: oggetto precompilato dal link e invio senza lasciare la pagina
  var mod = document.getElementById('modulo');
  if (mod) {
    var ogg = new URLSearchParams(location.search).get('oggetto');
    if (ogg) mod.subject.value = ogg;
    mod.addEventListener('submit', function (e) {
      e.preventDefault();
      var esito = mod.querySelector('.esito'), btn = mod.querySelector('button');
      if (!mod.checkValidity()) { esito.textContent = 'Compila i campi richiesti e spunta la casella della privacy.'; mod.reportValidity(); return; }
      btn.disabled = true; esito.textContent = 'Invio in corso…';
      fetch(mod.action, { method: 'POST', headers: { Accept: 'application/json' }, body: new FormData(mod) })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          if (!j.success) throw new Error();
          mod.reset(); esito.textContent = 'Grazie, abbiamo ricevuto il tuo messaggio. Ti rispondiamo appena possibile all’indirizzo email che hai indicato.';
        })
        .catch(function () { esito.textContent = 'Non siamo riusciti a inviare il messaggio. Riprova tra poco oppure scrivici a info@nitico.it.'; })
        .then(function () { btn.disabled = false; });
    });
  }

  // 4. Menu: sfondo pieno quando si scorre
  var hd = document.querySelector('.hd');
  function scorri() { hd.classList.toggle('sc', window.scrollY > 40); }
  addEventListener('scroll', scorri, { passive: true });
  scorri();
})();
