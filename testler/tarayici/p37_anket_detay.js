// Yönetim › Etkinlikler › Geçmiş etkinlikler: puanlanan etkinlikte "Puanlar ve yorumlar" açılır,
// kişi kişi ad, yıldız ve yorum görünür; yorumlu yanıtlar önce. Telefonda yana taşma yok.
const { sayfaAc, yonetimVerisi, oturum, SITE, gun } = require('./yardim.js');
const path = require('path');
const DENEME = path.join(__dirname, '../../deneme-site');
const { chromium } = require('playwright');
let kalan = 0;
const dogru = (k, ad) => { console.log(`${k ? 'GEÇTİ' : 'KALDI'}  ${ad}`); if (!k) kalan++; };

(async () => {
  const sunucu = require('child_process').spawn('python3', ['-m', 'http.server', '8090', '--bind', '127.0.0.1'], { cwd: DENEME, stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 800));
  const tarayici = await chromium.launch();
  try {
    const v = yonetimVerisi();
    v.tablolar.uyeler = v.tablolar.uyeler.slice(0, 30);
    v.tablolar.etkinlikler.push({ ...v.tablolar.etkinlikler[0], id: 11, tarih: gun(-5), ad: 'Orman Yürüyüşü', anket_sayisi: 2, anket_ortalama: 4.5 });
    v.tablolar.etkinlik_kayitlari.push({ etkinlik_id: 11, uye_id: 7, durum: 'kayitli', geldi: true, sira: null },
      { etkinlik_id: 11, uye_id: 8, durum: 'kayitli', geldi: true, sira: null });
    v.tablolar.anket_yanitlari = [
      { etkinlik_id: 11, uye_id: 7, puan: 4, yorum: null, created_at: `${gun(-4)}T10:00:00Z` },
      { etkinlik_id: 11, uye_id: 8, puan: 5, yorum: 'Harika bir sabahtı', created_at: `${gun(-4)}T09:00:00Z` },
    ];
    const y = await sayfaAc(tarayici, v, oturum('yon-1', 'yonetici@posta.test'));
    await y.page.setViewportSize({ width: 390, height: 844 });
    await y.page.goto(`${SITE}/yonetim/`);
    await y.page.getByText('Üyelik ödemeleri').waitFor({ timeout: 15000 });
    await y.page.locator('button').filter({ hasText: /^Etkinlikler$/ }).first().click();
    const ozet = y.page.getByText('Puanlar ve yorumlar (2)');
    await ozet.waitFor({ timeout: 5000 });
    dogru(true, 'puanlanan geçmiş etkinlikte "Puanlar ve yorumlar (2)" var');
    const detay = y.page.locator('details.fc-anket-detay').first();
    dogru(!(await detay.evaluate((d) => d.open)), 'başta kapalı');
    await ozet.click();
    await y.page.waitForTimeout(300);
    const metin = await detay.innerText();
    dogru(metin.includes('Üye 8') && metin.includes('★★★★★') && metin.includes('Harika bir sabahtı'), 'yorumlu yanıt: ad, 5 yıldız, yorum');
    dogru(metin.includes('Üye 7') && metin.includes('★★★★☆'), 'yorumsuz yanıt: ad, 4 yıldız');
    dogru(metin.indexOf('Üye 8') < metin.indexOf('Üye 7'), 'yorumlu yanıt önce');
    dogru(await y.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'telefonda yana taşma yok');
    dogru(!y.konsol.some((x) => /pageerror/.test(x)), 'yönetim: sayfa hatası yok');
  } catch (h) {
    console.log('HATA', h.message.split('\n').slice(0, 4).join(' | ')); kalan++;
  } finally {
    await tarayici.close(); sunucu.kill();
  }
  console.log(kalan ? `${kalan} test kaldı` : 'Hepsi geçti');
  process.exit(kalan ? 1 : 0);
})();
