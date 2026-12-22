// Hediye sayfası (/hediye/): bilet hediyesi kartla (ödeme gelince "Hediyen hazır"), üyelik hediyesi havale + dekontla,
// davetiyedeki kodla üyelik başlatma; yönetimde hediye etiketi. EKRAN=<klasör> verilirse ekran görüntüsü alınır.
const path = require('path');
const { chromium } = require('playwright');
const { sayfaAc, yonetimVerisi, oturum, gun, SITE } = require('./yardim.js');
const DENEME = path.join(__dirname, '../../deneme-site');
const SB = 'https://gflabqnazkstsyafzdmn.supabase.co';
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
let kalan = 0;
const dogru = (k, ad) => { console.log(`${k ? 'GEÇTİ' : 'KALDI'}  ${ad}`); if (!k) kalan++; };
const etk = (id, ek) => ({ id, tarih: gun(6), saat: '10.00', tur: 'yoga', ad: `Yoga ${id}`, kim: null, kontenjan: 12, bilet_fiyati: 1000, uyelere: 'yuzde50', satilan_bilet: 0, durum: 'yayinda', aciklama: 'Yoga', link: null, ...ek });

(async () => {
  const sunucu = require('child_process').spawn('python3', ['-m', 'http.server', '8090', '--bind', '127.0.0.1'], { cwd: DENEME, stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 800));
  const tarayici = await chromium.launch();
  const S = process.env.EKRAN;
  try {
    for (const [ad, boy] of [['telefon', { width: 390, height: 844 }], ['tablet', { width: 768, height: 1024 }]]) {
      let sor = 0;
      const giden = [];
      const v = { tablolar: { etkinlikler: [etk(7), etk(8, { satilan_bilet: 11, bilet_fiyati: 600 }), etk(9, { kontenjan: 0 }), etk(10, { bilet_fiyati: null })],
        ayarlar: [{ anahtar: 'yakinda', deger: false }, { anahtar: 'kart_odeme', deger: true }, { anahtar: 'aidat', deger: 3500 }] },
      rpc: { etkinlik_doluluk: () => [200, []], bilet_istek_durum: () => [200, ++sor >= 2 ? 'onaylandi' : 'bekliyor'] } };
      const y = await sayfaAc(tarayici, v);
      if (S) await y.page.unroute('https://fonts.googleapis.com/**');
      await y.page.setViewportSize(boy);
      await y.page.route('https://challenges.cloudflare.com/turnstile/v0/api.js**', (r) => r.fulfill({ status: 200, contentType: 'application/javascript',
        body: "window.turnstile = { n: 0, render(el, o) { setTimeout(() => o.callback('jeton-' + (++this.n)), 20); return this.n; }, remove() {} };" }));
      await y.page.route(`${SB}/functions/v1/form-gonder`, (r) => {
        if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 200, headers: CORS });
        const g = r.request().postDataJSON(); giden.push(g);
        const kart = g.veri.yol === 'kart';
        r.fulfill({ status: 200, contentType: 'application/json', headers: CORS, body: JSON.stringify({ sonuc: g.tur === 'hediye_ac'
          ? { id: 55, tutar: kart ? 2000 : 3500, yol: kart ? 'kart' : 'yeni/x', ...(kart ? { sayfa: 'https://shopier.test/odeme/1' } : { jeton: 'j' }) } : { durum: 'tamam' } }) });
      });
      await y.page.route(`${SB}/storage/v1/**`, (r) => r.fulfill({ status: 200, contentType: 'application/json', headers: CORS, body: '{"Key":"dekontlar/yeni/x"}' }));
      await y.ctx.route('https://shopier.test/**', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<h1>Shopier</h1>' }).catch(() => {}));
      const tasma = () => y.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
      const p = y.page;

      // Bilet, kart
      await p.goto(`${SITE}/hediye/`);
      await p.getByRole('heading', { name: /Hediye et/ }).waitFor({ timeout: 10000 });
      dogru(await p.locator('select[name=etkinlik] option').count() === 2, `${ad}: yalnız satışta ve yeri olan etkinlikler`);
      await p.locator('select[name=etkinlik]').selectOption('8');
      dogru(await p.locator('select[name=adet] option').count() === 1, `${ad}: kişi sayısı kalan yer kadar`);
      await p.locator('select[name=etkinlik]').selectOption('7');
      await p.locator('select[name=adet]').selectOption('2');
      dogru(/2\.000 TL/.test(await p.locator('.tutar').innerText()), `${ad}: toplam 2 × 1.000`);
      if (S) await p.screenshot({ path: `${S}/hediye_${ad}_1.png`, fullPage: true });
      if (S) { await p.locator('[name=alici]').fill('Pelin'); await p.locator('[name=ad]').fill('Artemisia'); await p.locator('.davetiye').screenshot({ path: `${S}/onizleme_${ad}.png` }); await p.locator('[name=alici]').fill(''); await p.locator('[name=ad]').fill(''); }
      dogru(await tasma(), `${ad}: yana taşma yok`);
      await p.getByRole('button', { name: 'Kartla öde' }).click();
      dogru(/kişinin adını yaz/.test(await p.locator('.hata').innerText()) && !giden.length, `${ad}: eksik bilgi gönderilmez`);
      // Şablon: hazır not değişir, üyenin yazdığı not korunur, önizleme canlı
      await p.locator('.temalar label', { hasText: 'Yeni yıl' }).click();
      dogru(/Yeni yılın/.test(await p.locator('[name=not]').inputValue()) && /MUTLU YILLAR/.test(await p.locator('.davetiye').innerText()), `${ad}: şablon hazır notu ve başlığı getirdi`);
      await p.locator('[name=not]').fill('Kendi notum');
      await p.locator('.temalar label', { hasText: 'Teşekkür' }).click();
      dogru(await p.locator('[name=not]').inputValue() === 'Kendi notum' && /TEŞEKKÜR EDERİM[\s\S]*“Kendi notum”/.test(await p.locator('.davetiye').innerText()), `${ad}: kendi notu korundu, önizleme canlı`);
      const doldur = async () => {
        await p.locator('[name=alici]').fill('Pelin'); await p.locator('[name=alici_eposta]').fill('pelin@posta.test'); await p.locator('[name=not]').fill('İyi ki doğdun <b>Pelin</b>');
        await p.locator('[name=ad]').fill('Ali Veren'); await p.locator('[name=eposta]').fill('ali@posta.test'); await p.locator('[name=tel]').fill('0532 000 00 00');
        await p.locator('[name=kvkk]').check();
      };
      await doldur();
      await p.locator('[name=alici_eposta]').fill('');
      await p.getByRole('button', { name: 'Kartla öde' }).click();
      dogru(/e-postasını yaz/.test(await p.locator('.hata').innerText()) && !giden.length, `${ad}: alacak kişinin e-postası zorunlu`);
      await p.locator('[name=alici_eposta]').fill('pelin@posta.test');
      const soz = y.ctx.waitForEvent('page');
      await p.getByRole('button', { name: 'Kartla öde' }).click();
      await (await soz).waitForURL('https://shopier.test/odeme/1', { timeout: 8000 });
      const g = giden[0].veri;
      dogru(giden[0].tur === 'hediye_ac' && g.hediye_tur === 'bilet' && g.kalemler[0].etkinlik === 7 && g.kalemler[0].adet === 2 && g.alici === 'Pelin' && g.tema === 'tesekkur' && g.not.includes('İyi ki') && g.alici_eposta === 'pelin@posta.test' && g.kvkk === true, `${ad}: hediye bilgisi sunucuya gitti`);
      await p.getByRole('heading', { name: /Hediyen hazır/ }).waitFor({ timeout: 15000 });
      dogru(/pelin@posta\.test/.test(await p.locator('#kok').innerText()), `${ad}: ödeme gelince davetiyenin kime gittiği yazıyor`);

      // Üyelik, havale + dekont
      await p.goto(`${SITE}/hediye/?tur=uyelik`);
      await p.locator('[name=alici]').waitFor();
      dogru(/3\.500 TL/.test(await p.locator('.tutar').innerText()) && !(await p.locator('.bilet').isVisible()), `${ad}: üyelik tutarı ayardan, etkinlik seçimi gizli`);
      await doldur();
      await p.locator('label', { hasText: 'Havale / EFT' }).click();
      await p.getByRole('button', { name: /Devam et/ }).click();
      await p.locator('input[type=file]').setInputFiles({ name: 'dekont.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4') });
      if (S) await p.screenshot({ path: `${S}/hediye_${ad}_2.png`, fullPage: true });
      await p.getByRole('button', { name: 'Dekontu gönder' }).click();
      await p.getByRole('heading', { name: /Dekontun bize ulaştı/ }).waitFor({ timeout: 8000 });
      const u = giden[1].veri;
      dogru(u.hediye_tur === 'uyelik' && !u.kalemler.length && u.yol === 'havale' && giden[2].tur === 'bilet_kaydet' && giden[2].veri.id === 55, `${ad}: üyelik hediyesi dekontla gitti`);

      // Kodu kullan
      await p.goto(`${SITE}/hediye/?kod=FC-H-ABC%22%3E%3Cimg%3E`);
      await p.getByRole('heading', { name: /Hediyeni aç/ }).waitFor();
      dogru(await p.locator('form img').count() === 0 && (await p.locator('[name=kod]').inputValue()).startsWith('FC-H-ABC'), `${ad}: kod adresten geldi, HTML işlenmedi`);
      await p.locator('[name=ad]').fill('Pelin Yılmaz'); await p.locator('[name=eposta]').fill('pelin@posta.test'); await p.locator('[name=tel]').fill('05320000000');
      await p.getByRole('button', { name: 'Üyeliğimi başlat' }).click();
      dogru(/üç metni/.test(await p.locator('.hata').innerText()), `${ad}: onaysız başlamaz`);
      for (const n of ['kosul', 'dogal', 'kvkk']) await p.locator(`[name=${n}]`).check();
      if (S) await p.screenshot({ path: `${S}/hediye_${ad}_3.png`, fullPage: true });
      dogru(await tasma(), `${ad}: kod sayfasında yana taşma yok`);
      await p.getByRole('button', { name: 'Üyeliğimi başlat' }).click();
      await p.getByRole('heading', { name: /Aramıza hoş geldin/ }).waitFor({ timeout: 8000 });
      dogru(giden[3].tur === 'hediye_kullan' && giden[3].veri.kosul === true && giden[3].veri.foto === false, `${ad}: üyelik kodu kullanıldı`);
      dogru(!y.konsol.some((x) => /pageerror|Content Security/.test(x)), `${ad}: sayfa hatası yok`);
      await y.ctx.close();
    }
    // Yönetim: hediye etiketi
    const v = yonetimVerisi();
    v.tablolar.uyeler = v.tablolar.uyeler.slice(0, 5);
    const istek = { eposta: 'a@posta.test', tel: '0532', tutar: 1000, dosya: 'yeni/x', yuklendi: true, durum: 'bekliyor', odeme_yolu: 'havale', created_at: `${gun(0)}T10:00:00Z` };
    v.tablolar.bilet_istekleri = [{ ...istek, id: 1, ad: 'Ali Veren', tur: 'bilet', kalemler: [{ etkinlik_id: 10, adet: 1 }], hediye: { alici: 'Pelin' } },
      { ...istek, id: 2, ad: 'Can Veren', tur: 'uyelik', kalemler: [], hediye: { alici: 'Zeynep' } }, { ...istek, id: 3, ad: 'Olağan Alıcı', kalemler: [{ etkinlik_id: 10, adet: 2 }] }];
    const y = await sayfaAc(tarayici, v, oturum('yon-1', 'yonetici@posta.test'));
    await y.page.goto(`${SITE}/yonetim/#basvurular`);
    await y.page.getByRole('button', { name: /Bilet istekleri/ }).click({ timeout: 15000 });  // bölüm kapalı başlar
    await y.page.getByText('Olağan Alıcı').first().waitFor({ timeout: 15000 });
    const m = await y.page.locator('body').innerText();
    dogru(/Breakfast Club.*× 1 · 🎁 Hediye: Pelin/.test(m) && /Üyelik · 30 gün · 🎁 Hediye: Zeynep/.test(m) && /× 2(?! · 🎁)/.test(m), 'yönetim: hediye istekleri etiketli');
    await y.ctx.close();
  } catch (h) {
    console.log('HATA', h.message.split('\n').slice(0, 4).join(' | ')); kalan++;
  } finally {
    await tarayici.close(); sunucu.kill();
  }
  console.log(kalan ? `${kalan} test kaldı` : 'Hepsi geçti');
  process.exit(kalan ? 1 : 0);
})();
