// Yılbaşı süsleri (js/yilbasi.js + yüzen TV'deki film): 7 Ocak 2027'ye kadar görünür, 8 Ocak'ta kendiliğinden kalkar;
// tıklamayı engellemez, yana taşırmaz, İngilizcede yazılar İngilizce. Telefon, tablet, bilgisayar. EKRAN=<klasör>: görüntü alır.
const path = require('path');
const { chromium } = require('playwright');
const { sayfaAc, gun, SITE } = require('./yardim.js');
const DENEME = path.join(__dirname, '../../deneme-site');
const S = process.env.EKRAN;
const ANA = require('fs').readFileSync(path.join(DENEME, 'index.html'), 'utf8');
let kalan = 0;
const dogru = (k, ad) => { console.log(`${k ? 'GEÇTİ' : 'KALDI'}  ${ad}`); if (!k) kalan++; };
const etk = (id) => ({ id, tarih: '2027-01-20', saat: '10.00', tur: 'yoga', ad: `Yoga ${id}`, kim: null, kontenjan: 12, bilet_fiyati: 1000, uyelere: 'yuzde50', satilan_bilet: 0, durum: 'yayinda', aciklama: 'x', link: null, eski_tarih: null });

(async () => {
  const sunucu = require('child_process').spawn('python3', ['-m', 'http.server', '8090', '--bind', '127.0.0.1'], { cwd: DENEME, stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 800));
  const tarayici = await chromium.launch(process.env.KANAL ? { channel: process.env.KANAL } : {});
  const ac = async (saat, [en, boy], adres = '/') => {
    const v = { tablolar: { etkinlikler: [etk(7)], ayarlar: [{ anahtar: 'yakinda', deger: false }] }, rpc: { etkinlik_doluluk: () => [200, []] } };
    const y = await sayfaAc(tarayici, v);
    if (S) await y.page.unroute('https://fonts.googleapis.com/**');
    await y.page.clock.setFixedTime(new Date(saat));
    await y.page.setViewportSize({ width: en, height: boy });
    for (const a of ['/e/**', '/uyelik/**']) await y.page.route(`${SITE}${a}`, (r) => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: ANA }));
    await y.page.goto(`${SITE}${adres}`);
    await y.page.locator('#kok *').first().waitFor({ state: 'attached', timeout: 15000 });
    await y.page.waitForTimeout(1800);
    return y;
  };
  const filmler = (p) => p.evaluate(() => [...document.querySelectorAll('.fs-tv-ekran video')].map((x) => `${x.getAttribute('src')} ${x.getAttribute('poster')}`));
  try {
    await Promise.all([['telefon', [390, 844]], ['tablet', [768, 1024]], ['bilgisayar', [1280, 800]]].map(async ([ad, boy]) => {
      const y = await ac('2026-12-28T12:00:00+03:00', boy); const p = y.page;
      dogru(await p.locator('#yb > *').count() > 8, `${ad}: süsler çizildi`);
      dogru(/2027’ye 4 gün/.test(await p.locator('#yb').textContent()), `${ad}: geri sayım doğru`);
      const f = await filmler(p);
      dogru(f.length > 0 && f.every((x) => x === '/yilbasi/film.mp4 /yilbasi/kapak.jpg'), `${ad}: TV'de yılbaşı filmi (${f[0]})`);
      dogru(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${ad}: yana taşma yok`);
      dogru(await p.evaluate(() => { for (let i = 0; i < 400; i++) { const e = document.elementFromPoint((i * 37) % innerWidth, (i * 53) % innerHeight); if (e && e.closest('#yb')) return false; } return true; }), `${ad}: süsler tıklamayı tutmuyor`);
      dogru(await p.evaluate(() => { const l = document.querySelector('.fs-ilk-ekran header img').getBoundingClientRect(); return [...document.querySelectorAll('#yb .yb-s')].some((e) => { const r = e.getBoundingClientRect(); return Math.abs(r.left - l.left) < 12 && r.top < l.top && r.bottom < l.top + l.height * 0.6; }); }), `${ad}: şapka logonun tepesinde`);
      dogru(!y.konsol.some((x) => /pageerror|yilbasi/.test(x)), `${ad}: hata yok`);
      if (S) { await p.screenshot({ path: `${S}/yb_${ad}.png` }); await p.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; scrollTo(0, document.body.scrollHeight); }); await p.waitForTimeout(900); await p.screenshot({ path: `${S}/yb_${ad}_son.png` }); }
      await p.evaluate(() => { document.documentElement.lang = 'en'; }); await p.waitForTimeout(900);
      dogru(/Happy New Year!4 days to 2027/.test(await p.locator('#yb').textContent()), `${ad}: İngilizcede yazılar İngilizce`);
      await y.ctx.close();
    }));
    await Promise.all([
      (async () => { const y = await ac('2027-01-07T23:00:00+03:00', [390, 844]); dogru(await y.page.locator('#yb > *').count() > 8 && !/gün/.test(await y.page.locator('#yb').textContent()), '7 Ocak: süsler duruyor, geri sayım yok'); await y.ctx.close(); })(),
      (async () => { const y = await ac('2027-01-08T00:30:00+03:00', [390, 844]); const f = await filmler(y.page);
        dogru(await y.page.locator('#yb').count() === 0 && f.length > 0 && f.every((x) => /^\/_blob\/4e4d833\w+\.mp4 \/_blob\/4ccaae\w+\.jpg$/.test(x)), `8 Ocak: süs yok, kulübün kendi filmi (${f[0]})`); await y.ctx.close(); })(),
      ...['/e/7', '/uyelik/'].map(async (a) => { const y = await ac('2026-12-28T12:00:00+03:00', [390, 844], a);
        dogru(!y.konsol.some((x) => /pageerror/.test(x)) && await y.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${a}: hata ve taşma yok`);
        if (S) await y.page.screenshot({ path: `${S}/yb_${a.replace(/\W/g, '')}.png`, fullPage: true }); await y.ctx.close(); }),
    ]);
  } catch (h) { console.error(h); kalan++; } finally { await tarayici.close(); sunucu.kill(); }
  console.log(kalan ? `${kalan} kontrol KALDI` : 'hepsi geçti');
  process.exit(kalan ? 1 : 0);
})();
