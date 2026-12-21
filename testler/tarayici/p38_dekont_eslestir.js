// Başvurular › Onay bekleyen dekontlar: üyeye dekont tarihine yakın elden ödeme girilmişse uyarı ve
// "Elden girilenle eşleştir" tuşu çıkar (dekont_eslestir). Elden ödemesi olmayan dekontta tuş çıkmaz.
// "Onayla"ya basılırsa önce uyarı sorulur. Elden ödeme girerken bekleyen dekont varsa uyarır. Telefonda taşma yok.
const { sayfaAc, yonetimVerisi, oturum, SITE, gun } = require('./yardim.js');
const path = require('path');
const DENEME = path.join(__dirname, '../../deneme-site');
const { chromium } = require('playwright');
let kalan = 0;
const dogru = (k, ad) => { console.log(`${k ? 'GEÇTİ' : 'KALDI'}  ${ad}`); if (!k) kalan++; };
const sekme = (page, ad) => page.locator('button').filter({ hasText: new RegExp(`^${ad}$`) }).first().click();

(async () => {
  const sunucu = require('child_process').spawn('python3', ['-m', 'http.server', '8090', '--bind', '127.0.0.1'], { cwd: DENEME, stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 800));
  const tarayici = await chromium.launch();
  try {
    const v = yonetimVerisi();
    Object.assign(v.rpc, {
      dekont_eslestir: (g) => { v.rpcler.push(['dekont_eslestir', g]); return [200, { durum: 'onaylandi', odeme_id: 42, odeme_tarihi: gun(-2), bitis: gun(28) }]; },
      dekont_karar: (g) => { v.rpcler.push(['dekont_karar', g]); return [200, { durum: 'onaylandi', bitis: gun(58) }]; },
    });
    v.tablolar.uyeler = v.tablolar.uyeler.slice(0, 30);
    v.tablolar.odemeler.push({ id: 42, uye_id: 4, tarih: gun(-2), tutar: 3000, yol: 'elden', ref: 'elden:x', aciklama: 'Elden ödeme · 30 gün' });
    v.tablolar.dekontlar = [
      { id: 32, uye_id: 4, eposta: 'u4@ornek.com', ad: 'Üye 4', odeme_tarihi: gun(-2), tutar: 3000, dosya: 'yeni/a.pdf', durum: 'bekliyor', created_at: new Date(Date.now() - 3600e3).toISOString() },
      { id: 33, uye_id: 5, eposta: 'u5@ornek.com', ad: 'Üye 5', odeme_tarihi: gun(-1), tutar: 3000, dosya: 'yeni/b.pdf', durum: 'bekliyor', created_at: new Date().toISOString() },
    ];
    const y = await sayfaAc(tarayici, v, oturum('yon-1', 'yonetici@posta.test'));
    const sorular = [];
    y.page.on('dialog', (d) => { sorular.push(d.message()); d.dismiss(); });
    await y.page.setViewportSize({ width: 390, height: 844 });
    await y.page.goto(`${SITE}/yonetim/`);
    await y.page.getByText('Üyelik ödemeleri').waitFor({ timeout: 15000 });
    await sekme(y.page, 'Başvurular');
    await y.page.getByRole('button', { name: /Onay bekleyen dekontlar/ }).click();
    const tus = y.page.getByRole('button', { name: 'Elden girilenle eşleştir' });
    await tus.first().waitFor({ timeout: 5000 });
    dogru(await tus.count() === 1, `yalnız elden ödemesi olan dekontta eşleştir tuşu (${await tus.count()})`);
    dogru(await y.page.locator('.fc-dekont-elden').first().innerText().then((t) => t.includes('elden ödeme girilmiş')), 'uyarı notu görünüyor');
    dogru(await y.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'telefonda yana taşma yok');

    // Onayla: elden ödemesi olan dekontta önce soru; vazgeçilince dekont_karar çağrılmaz
    await y.page.getByRole('button', { name: 'Onayla' }).last().click();  // en eski = Üye 4 (alttaki)
    await y.page.waitForTimeout(400);
    dogru(sorular.some((s) => s.includes('30 gün DAHA')) && !v.rpcler.some((x) => x[0] === 'dekont_karar'), 'Onayla: uyarı soruldu, vazgeçince onaylanmadı');

    await tus.click();
    await y.page.waitForTimeout(400);
    const e = v.rpcler.find((x) => x[0] === 'dekont_eslestir');
    dogru(e && e[1].p_id === 32, `eşleştir: dekont_eslestir(32) çağrıldı (${JSON.stringify(e && e[1])})`);
    dogru(!y.konsol.some((x) => /pageerror/.test(x)), 'yönetim: sayfa hatası yok');
  } catch (h) {
    console.log('HATA', h.message.split('\n').slice(0, 4).join(' | ')); kalan++;
  } finally {
    await tarayici.close(); sunucu.kill();
  }
  console.log(kalan ? `${kalan} test kaldı` : 'Hepsi geçti');
  process.exit(kalan ? 1 : 0);
})();
