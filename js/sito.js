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

  // 4. Menu: sfondo pieno quando si scorre
  var hd = document.querySelector('.hd');
  function scorri() { hd.classList.toggle('sc', window.scrollY > 40); }
  addEventListener('scroll', scorri, { passive: true });
  scorri();
})();
