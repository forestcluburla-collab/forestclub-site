// Yılbaşı süsleri: sayfanın üstüne serilen, tıklamayı engellemeyen katman (yerleşimi değiştirmez; kaldırınca iz kalmaz)
// 7 Ocak 2027 akşamına kadar görünür, 8 Ocak'ta kendiliğinden kalkar (ekrandaki TV filmi de: site.dc.html, tvFilm).
// Erken kaldırmak: index.html'deki yilbasi.js satırını ve site.dc.html'deki YILBASI tarihini sil.
(function () {
  const BUGUN = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul' }).format(new Date());
  if (BUGUN > '2027-01-07') return;
  const RENK = ['#E5352B', '#F6C945', '#2E9E4F', '#2F7FD0', '#EE6B2F'];
  const cizgi = 'stroke="#111" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"';
  const SAPKA = `<svg viewBox="-100 -128 200 160" ><g ${cizgi}><path fill="#E5352B" d="M-70-4C-64-34-52-62-36-82Q-58-84-78-58C-74-108-20-128 18-112C56-100 70-46 72-4Z"/><path fill="none" stroke-width="3.5" d="M34-84Q50-62 52-40M-6-96Q-22-90-32-76"/><path fill="#fff" d="M-84-18Q-75-34-65-18Q-56-34-47-18Q-37-34-28-18Q-19-34-9-18Q0-34 9-18Q19-34 28-18Q37-34 47-18Q56-34 65-18Q75-34 84-18Q100-2 84 12Q75 28 65 12Q56 28 47 12Q37 28 28 12Q19 28 9 12Q0 28-9 12Q-19 28-28 12Q-37 28-47 12Q-56 28-65 12Q-75 28-84 12Q-100-2-84-18Z"/><circle cx="-78" cy="-46" r="19" fill="#fff"/></g></svg>`;
  const top = [[0, 92, 0], [-24, 118, 1], [22, 126, 3], [-38, 172, 4], [2, 164, 1], [40, 178, 0], [-58, 228, 3], [-18, 220, 0], [22, 232, 4], [60, 226, 1]];
  const paket = (x, y, w, h, a, b) => `<g ${cizgi} transform="translate(${x} ${y})"><rect x="0" y="${-h}" width="${w}" height="${h}" fill="${a}"/><path d="M${w / 2} 0V${-h}" stroke="${b}" stroke-width="11"/><path d="M${w / 2 - 6} 0V${-h}M${w / 2 + 6} 0V${-h}" stroke-width="3"/><path fill="${b}" d="M${w / 2} ${-h}c-24-24-34-4-2 0c30-6 24-26 2 0"/></g>`;
  const AGAC = `<svg viewBox="-125 -6 250 306"><g ${cizgi}><rect x="-15" y="256" width="30" height="34" fill="#8A5A3B"/><path fill="#2E6B3F" d="M0 176L-88 258Q0 276 88 258Z"/><path fill="#37804B" d="M0 112L-68 196Q0 212 68 196Z"/><path fill="#3F9156" d="M0 40L-48 132Q0 146 48 132Z"/><path fill="none" stroke="#fff" stroke-width="7" d="M-30 104Q6 116 34 92M-50 176Q8 188 54 160M-70 240Q10 250 74 214"/><path fill="#F6C945" d="M0 4l10 22 24 3-18 16 5 24-21-12-21 12 5-24-18-16 24-3z"/></g>${top.map(([x, y, r], i) => `<circle class="yb-yan" style="animation-delay:${-i * .37}s" cx="${x}" cy="${y}" r="8.5" fill="${RENK[r]}" stroke="#111" stroke-width="4"/>`).join('')}${paket(-118, 292, 50, 40, '#E5352B', '#fff')}${paket(52, 292, 62, 50, '#F6C945', '#E5352B')}</svg>`;
  const ADAM = `<svg viewBox="-95 -128 190 262"><g ${cizgi}><path fill="none" d="M-46 34L-88 4M-76 12l-14 4M46 34L88 2M76 10l4-16"/><circle cy="76" r="54" fill="#fff"/><circle cy="-4" r="38" fill="#fff"/><path fill="#E5352B" d="M-36 24Q0 46 36 24l4 14Q0 60-40 38ZM18 44l22 34-16 8-20-38Z"/><circle cx="-13" cy="-12" r="3"/><circle cx="13" cy="-12" r="3"/><path fill="#EE6B2F" d="M0-3l30 8L0 9Z"/><path fill="none" d="M-14 14Q0 24 12 16"/><circle cy="78" r="2.5"/><circle cy="100" r="2.5"/></g><g transform="translate(0 -36) scale(.52) rotate(-6)">${SAPKA.replace(/<\/?svg[^>]*>/g, '')}</g></svg>`;
  const isikDizisi = (w, h) => { const n = Math.max(3, Math.round(w / 210)), a = w / n; let y = '', b = '', k = 0;
    for (let i = 0; i < n; i++) { y += `M${i * a} 0Q${(i + .5) * a} ${h * 1.5} ${(i + 1) * a} 0`; for (let j = 1; j < 5; j++) { const u = j / 5, q = RENK[k % 5]; b += `<g transform="translate(${(i + u) * a} ${2 * u * (1 - u) * h * 1.5 + 2})"><path d="M-3.5 0h7v6h-7z" fill="#111"/><path class="yb-yan" style="animation-delay:${k % 2 ? 0 : -.8}s;color:${q}" fill="${q}" stroke="#111" stroke-width="2.4" d="M-4 6C-9 14-5 23 0 24C5 23 9 14 4 6Z"/></g>`; k++; } }
    return `<svg width="${w}" height="${h + 34}" viewBox="0 0 ${w} ${h + 34}"><path d="${y}" fill="none" stroke="#111" stroke-width="5"/><path d="${y}" fill="none" stroke="#3F9156" stroke-width="2.4"/>${b}</svg>`; };
  const karTepe = (w) => { let d = 'M0 16'; const n = Math.max(3, Math.round(w / 34)), a = w / n; let alt = ''; for (let i = 0; i < n; i++) alt = `Q${(i + .5) * a} ${16 + 10 + ((i * 7) % 5) * 4} ${i * a} 16` + alt; d += `Q${w * .06} 2 ${w * .22} 6T${w * .5} 5T${w * .8} 6Q${w * .95} 2 ${w} 16`; return `<svg width="${w}" height="46" viewBox="-3 -2 ${w + 6} 46"><path d="${d}${alt}Z" fill="#fff" stroke="#111" stroke-width="2.5" stroke-linejoin="round"/></svg>`; };
  const karYer = (w) => { const n = Math.ceil(w / 160); let d = `M-5 60V30`; for (let i = 0; i < n; i++) d += `Q${i * 160 + 80} ${i % 2 ? 14 : -4} ${(i + 1) * 160} ${i % 2 ? 30 : 22}`; return `<svg width="${w}" height="52" viewBox="0 0 ${w} 52"><path d="${d}V60Z" fill="#fff" stroke="#111" stroke-width="3"/></svg>`; };
  const st = document.createElement('style');
  st.textContent = `#yb{position:absolute;left:0;top:0;width:100%;height:0;pointer-events:none;z-index:6;overflow-x:clip}#yb>*{position:absolute}#yb svg{display:block;overflow:visible}#yb .yb-s svg{width:100%;height:auto}
.yb-yan{animation:yb-yan 1.6s steps(1) infinite}@keyframes yb-yan{0%{filter:drop-shadow(0 0 5px currentColor)}50%{filter:none;fill:#fff}}
.yb-kar{overflow:hidden}.yb-kar i{position:absolute;top:-14px;border-radius:50%;background:#fff;border:1.5px solid #111;animation:yb-dus linear infinite}@keyframes yb-dus{50%{transform:translate(20px,calc(var(--h)*.5))}100%{transform:translate(-8px,calc(var(--h) + 20px))}}
.yb-tabela{font:700 30px/1 'Amatic SC',cursive;background:#C9E33A;border:3px solid #111;border-radius:12px;box-shadow:4px 4px 0 #111;padding:8px 14px;transform:rotate(-2deg);text-align:center;color:#111;white-space:nowrap}.yb-tabela b{display:block;font:700 13px Figtree,sans-serif;margin-top:4px}
#iletisim{margin-top:270px !important}.fs-ilk-ekran .fs-yagmur{display:none !important}
#yb>.yb-dur *{animation:none}#yb>.yb-kar.yb-dur i{display:none}
@media(prefers-reduced-motion:reduce){.yb-yan,.yb-kar i{animation:none}}`;
  document.head.append(st);
  const yb = document.createElement('div'); yb.id = 'yb'; yb.setAttribute('aria-hidden', 'true'); document.body.append(yb);
  const kar = (x, y, w, h, n) => { const e = koy('', x, y, w, 'yb-kar'); e.style.height = h + 'px'; e.style.setProperty('--h', h + 'px'); for (let i = 0; i < n; i++) { const k = document.createElement('i'), r = 4 + (i * 7) % 7; k.style.cssText = `left:${(i * 61.8) % 100}%;width:${r}px;height:${r}px;animation-duration:${8 + (i * 5) % 9}s;animation-delay:${-(i * 3.7) % 17}s`; e.append(k); } };
  function koy(ic, x, y, w, sinif, don) { const e = document.createElement('div'); e.className = sinif || 'yb-s'; e.innerHTML = ic; e.style.left = x + 'px'; e.style.top = y + 'px'; if (w) e.style.width = w + 'px'; if (don) e.style.transform = `rotate(${don}deg)`; yb.append(e); return e; }
  const R = (q) => { const e = typeof q === 'string' ? [...document.querySelectorAll(q)].find((x) => x.getBoundingClientRect().width > 0) : q; if (!e) return null; const r = e.getBoundingClientRect(); return r.width ? { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height } : null; };
  const gun = Math.round((Date.parse('2027-01-01') - Date.parse(BUGUN)) / 864e5), ing = () => document.documentElement.lang === 'en';
  const tabela = () => ing() ? `Happy New Year!${gun > 0 ? `<b>${gun} day${gun > 1 ? 's' : ''} to 2027</b>` : ''}` : `Yeni yılın kutlu olsun!${gun > 0 ? `<b>2027’ye ${gun} gün</b>` : ''}`;
  // Ekranda görünmeyen süsün animasyonu çalışmaz (telefon yorulmasın)
  const goz = new IntersectionObserver((xs) => xs.forEach((x) => x.target.classList.toggle('yb-dur', !x.isIntersecting)), { rootMargin: '80px' });
  let once = '';
  function ciz() {
    const W = document.documentElement.clientWidth, tel = W < 700;
    const olcu = JSON.stringify([W, ing(), document.documentElement.scrollHeight, R('.fs-ilk-ekran'), R('.fs-ilk-ekran header img'), R('#ust .fs-tv-govde'), R('#kulup'), R('#iletisim'), [...document.querySelectorAll('.fs-urun')].length]);
    if (olcu === once) return; once = olcu; goz.disconnect(); yb.textContent = '';
    const ilk = R('.fs-ilk-ekran'), tv = R('#ust .fs-tv-govde'), logo = R('.fs-ilk-ekran header img');
    if (ilk) {
      kar(0, 0, W, ilk.h, tel ? 34 : 80); koy(karYer(W), 0, ilk.h - 46, W, 'yb-d'); koy(isikDizisi(W, tel ? 18 : 30), 0, 0, W, 'yb-d');
      if (tel) { koy(AGAC, 10, ilk.h - 292, 158); koy(tabela(), 168, ilk.h - 124, 0, 'yb-tabela').style.fontSize = '26px'; }
      else { koy(AGAC, W / 2 - 172, ilk.h - 300, 190); if (W >= 1200) koy(ADAM, W / 2 + 470, ilk.h - 210, 116); koy(tabela(), Math.min(W / 2 + 180, W - 350), ilk.h - 150, 0, 'yb-tabela').style.fontSize = '42px'; }
    }
    if (logo) koy(SAPKA, logo.x + logo.w * .08, logo.y - (tel ? 13 : 16), logo.w * .72, 'yb-s', -8);
    if (tv) koy(SAPKA, tv.x + tv.w * .7, tv.y - tv.w * .17, tv.w * .3, 'yb-s', 14);
    document.querySelectorAll('#bulusmalar h2.fs-baslik,#kulup h2.fs-baslik,#basvuru h2.fs-baslik,#gonullu h2.fs-baslik,#sss h2.fs-baslik').forEach((h) => { const r = R(h); if (r) koy(SAPKA, r.x - 15, r.y - 22, 46, 'yb-s', -14); });
    const dahil = R(document.querySelector('.fs-dahil') && document.querySelector('.fs-dahil').firstElementChild); if (dahil && !tel) koy(karTepe(dahil.w * .97), dahil.x + dahil.w * .015, dahil.y - 11, 0, 'yb-d');
    document.querySelectorAll('.fs-urun').forEach((k) => { const r = R(k); if (r) koy(karTepe(r.w * .94), r.x + r.w * .03, r.y - 11, 0, 'yb-d'); });
    const kulup = R('#kulup'); if (kulup) { kar(0, kulup.y, W, kulup.h, tel ? 26 : 50); koy(isikDizisi(W, tel ? 16 : 26), 0, kulup.y, W, 'yb-d'); }
    const gon = R('#gonullu'); if (gon) koy(isikDizisi(W, tel ? 16 : 26), 0, gon.y, W, 'yb-d');
    if (!tel) { const b = R('#basvuru'); if (b) koy(AGAC, b.x + 415, b.y + 412, 122); }
    const alt = R('#iletisim'); if (alt) { const y = alt.y - 22; koy(karYer(W), 0, y - 48, W, 'yb-d'); const s = tel ? .62 : W < 1060 ? .8 : 1, o = W / 2;
      koy(AGAC, tel ? o - 188 : Math.max(16, o - 470), y - 28 - 245 * s, 200 * s); koy(ADAM, tel ? o + 112 : Math.min(o + 330, W - 130), y - 26 - 165 * s, 120 * s); koy(ing() ? 'See you in the forest in 2027' : '2027’de ormanda görüşürüz', o - (tel ? 62 : 190), y - (tel ? 128 : 150), 0, 'yb-tabela').style.fontSize = tel ? '21px' : '46px'; }
  }
  const yenile = () => { const o = once; ciz(); if (o !== once) [...yb.children].forEach((e) => goz.observe(e)); };
  yenile(); setInterval(yenile, 700); addEventListener('resize', yenile);
})();
