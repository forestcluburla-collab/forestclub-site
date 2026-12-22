// Yönetim kılavuzu: arama, açılır konular, konuya özel bağlantı (#id). Video yalnız konu açılınca sayfaya konur,
// kendisi de ancak oynat'a basılınca iner; aynı anda tek konu açık kalır.
(function () {
  'use strict';
  const el = (ad, sinif, yazi) => { const e = document.createElement(ad); if (sinif) e.className = sinif; if (yazi) e.textContent = yazi; return e; };
  const sade = (t) => t.toLocaleLowerCase('tr').replace(/ı/g, 'i').replace(/ş/g, 's').replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ö/g, 'o').replace(/â/g, 'a').replace(/[^a-z0-9 ]/g, ' ');
  const liste = document.getElementById('liste');
  const konular = [];
  const kapat = (haric) => konular.forEach((x) => { if (x.d !== haric && x.d.open) x.d.open = false; });

  function doldur(k, govde) {
    if (k.video !== false) {
      const v = el('video');
      v.controls = true; v.preload = 'none'; v.playsInline = true; v.muted = true; v.poster = `/kilavuz/video/${k.id}.jpg`; v.src = `/kilavuz/video/${k.id}.mp4`;
      v.setAttribute('aria-label', `Video: ${k.b}`);
      govde.append(v);
    }
    const ol = el('ol'); k.a.forEach((a) => ol.append(el('li', '', a))); govde.append(ol);
    if (k.u) { const p = el('p', 'dikkat'); p.append(el('strong', '', 'Dikkat: '), k.u); govde.append(p); }
    if (k.n) govde.append(el('p', 'not', k.n));
    const b = el('button', 'paylas', 'Bu konunun bağlantısını kopyala'); b.type = 'button';
    b.addEventListener('click', () => {
      const u = `${location.origin}/kilavuz/#${k.id}`;
      const bitti = () => { b.textContent = 'Kopyalandı ✓'; setTimeout(() => { b.textContent = 'Bu konunun bağlantısını kopyala'; }, 2500); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(u).then(bitti, () => { b.textContent = u; }); else b.textContent = u;
    });
    govde.append(b);
  }

  window.FC_KILAVUZ.forEach((bolum) => {
    const s = el('section'); s.id = bolum.id; s.append(el('h2', '', `${bolum.simge} ${bolum.ad}`));
    const a = el('a', '', `${bolum.simge} ${bolum.ad}`); a.href = `#${bolum.id}`; document.getElementById('bolumler').append(a);
    bolum.konular.forEach((k) => {
      const d = el('details'); d.id = k.id;
      const baslik = el('summary'); baslik.append(k.b, k.video === false ? el('span', 'yazi', 'Yazı') : el('span', '', '▶ Video'));
      const govde = el('div', 'govde'); d.append(baslik, govde);
      d.addEventListener('toggle', () => {
        if (!d.open) { const v = govde.querySelector('video'); if (v) v.pause(); return; }
        if (!govde.firstChild) doldur(k, govde);
        kapat(d);
      });
      s.append(d);
      konular.push({ d, s, metin: ` ${sade([k.b, k.k, ...k.a, k.u, k.n, bolum.ad].filter(Boolean).join(' '))}`, on: ` ${sade(`${k.b} ${k.k || ''}`)}` });
    });
    liste.append(s);
  });

  const ara = document.getElementById('ara');
  ara.addEventListener('input', () => {
    const kelimeler = sade(ara.value).split(/\s+/).filter(Boolean);
    // Önce başlıkta ve benzer söylenişlerde; hiç yoksa bütün metinde ("iptal etmek" → "iptal" gibi ekler için kelime kökü)
    const kok = (w) => (w.length > 4 ? w.slice(0, Math.max(4, w.length - 3)) : w);
    const uyar = (alan) => (x) => kelimeler.every((w) => x[alan].includes(` ${kok(w)}`));
    const bulunan = new Set(!kelimeler.length ? konular : konular.some(uyar('on')) ? konular.filter(uyar('on')) : konular.filter(uyar('metin')));
    konular.forEach((x) => { x.d.hidden = !bulunan.has(x); });
    document.querySelectorAll('section').forEach((s) => { s.hidden = !konular.some((x) => x.s === s && bulunan.has(x)); });
    document.getElementById('yok').style.display = bulunan.size ? 'none' : 'block';
  });

  const ac = () => { let id = ''; try { id = decodeURIComponent(location.hash.slice(1)); } catch (e) { return; } const x = konular.find((y) => y.d.id === id); if (x) { x.d.open = true; requestAnimationFrame(() => x.d.scrollIntoView()); } else if (id) { const s = document.getElementById(id); if (s) s.scrollIntoView(); } };
  addEventListener('hashchange', ac); ac();
})();
