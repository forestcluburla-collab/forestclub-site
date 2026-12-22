// Panelden düzeltme: Muhasebe'de "Sil" (hareket_sil; kart geliri silinmez, elden ödemede üyelik de geri alınır),
// Üyeler › profil › "Bilgileri düzelt" (uye_duzelt; yalnız değişen alan gider). Telefon ve tablette taşma yok.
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
    for (const [en, boy] of [[390, 844], [768, 1024]]) {
      const v = yonetimVerisi();
      Object.assign(v.rpc, {
        hareket_sil: (g) => { v.rpcler.push(['hareket_sil', g]); return [200, g.p_id === 3 ? { tur: 'elden', uye_id: 5, ad: 'Üye 5', bitis: gun(-25), baslangic: gun(-55) } : { tur: 'kayit' }]; },
        uye_duzelt: (g) => { v.rpcler.push(['uye_duzelt', g]); return g.p_eposta === 'dolu@ornek.com' ? [400, { message: 'Bu e-posta başka bir üyede kayıtlı.' }]
          : [200, { ad: g.p_ad || 'Üye 7', tel: '05320000000', eposta: g.p_eposta || 'u7@ornek.com', bitis: g.p_bitis || gun(5) }]; },
      });
      v.tablolar.uyeler = v.tablolar.uyeler.slice(0, 30);
      const h = (id, x) => ({ id, tarih: gun(0), tur: 'gider', tutar: 100 * id, kasa: 'nakit', hedef_kasa: null, kategori: 'İkram', etkinlik_id: null, belge: null, otomatik: false, odeme: null, ...x });
      v.tablolar.muhasebe_hareketleri = [
        h(1, { aciklama: 'Yanlış gider' }),
        h(2, { aciklama: 'Aidat · Üye 9', tur: 'gelir', kategori: 'Aidat', kasa: 'banka', belge: 'shopier:1', otomatik: true, odeme: 'kart' }),
        h(3, { aciklama: 'Aidat · Üye 5', tur: 'gelir', kategori: 'Aidat', belge: 'elden:1', otomatik: true, odeme: 'elden' }),
        h(4, { aciklama: 'Aidat · Üye 7', tur: 'gelir', kategori: 'Aidat', belge: 'elden:2', otomatik: true, odeme: 'elden' }),
      ];
      const y = await sayfaAc(tarayici, v, oturum('yon-1', 'yonetici@posta.test'));
      const sorular = []; let kabul = false;
      y.page.on('dialog', (d) => { sorular.push(d.message()); return kabul ? d.accept() : d.dismiss(); });
      await y.page.setViewportSize({ width: en, height: boy });
      await y.page.goto(`${SITE}/yonetim/`);
      await y.page.getByText('Üyelik ödemeleri').waitFor({ timeout: 15000 });
      const tasma = () => y.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
      const yazmalar = () => y.istekler.filter((i) => /muhasebe_hareketleri/.test(JSON.stringify(i)) && /DELETE|PATCH/.test(JSON.stringify(i))).length;

      await sekme(y.page, 'Muhasebe');
      const sil = (ad) => y.page.getByRole('button', { name: new RegExp(`^Sil: ${ad}`) });
      await sil('Yanlış gider').waitFor({ timeout: 5000 });
      dogru(await sil('Aidat · Üye 9').count() === 0, `${en}: kart gelirinde "Sil" yok`);
      await sil('Yanlış gider').click(); await y.page.waitForTimeout(200);
      dogru(sorular.length === 1 && !v.rpcler.some((x) => x[0] === 'hareket_sil'), `${en}: önce soruyor, vazgeçince silmiyor`);
      kabul = true;
      await sil('Yanlış gider').click(); await sil('Yanlış gider').waitFor({ state: 'detached', timeout: 5000 });
      dogru(v.rpcler.some((x) => x[0] === 'hareket_sil' && x[1].p_id === 1), `${en}: gider silindi`);
      await sil('Aidat · Üye 5').click(); await sil('Aidat · Üye 5').waitFor({ state: 'detached', timeout: 5000 });
      dogru(sorular[sorular.length - 1].includes('30 gün de geri alınır'), `${en}: elden ödemede üyelik uyarısı`);
      dogru(yazmalar() === 0, `${en}: silme yalnız sunucu işleviyle (${yazmalar()})`);
      dogru(await tasma(), `${en}: muhasebede yana taşma yok`);
      if (process.env.EKRAN) await y.page.screenshot({ path: `${process.env.EKRAN}/sil_${en}.png` });

      await sekme(y.page, 'Üyeler');
      const profil = async (ad) => { await y.page.locator('button').filter({ hasText: /^\s*(Tümü|Hepsi)/ }).first().click(); await y.page.locator('tr').filter({ hasText: new RegExp(`^\\s*${ad}(?!\\d)`) }).first().locator('td').first().click(); await y.page.getByLabel('Üye profili').waitFor(); };
      await profil('Üye 5');
      dogru((await y.page.getByLabel('Üye profili').innerText()).includes(gun(-25).split('-').reverse().join('.')), `${en}: silinen ödemeden sonra üyenin bitişi geri geldi`);
      await profil('Üye 7');
      await y.page.getByRole('button', { name: 'Bilgileri düzelt' }).click();
      const form = y.page.getByLabel('Üye bilgilerini düzelt');
      await form.waitFor();
      dogru(await tasma(), `${en}: düzeltme formunda yana taşma yok`);
      if (process.env.EKRAN) { await y.page.waitForTimeout(500); await y.page.screenshot({ path: `${process.env.EKRAN}/uye_${en}.png` }); }
      await form.getByLabel('E-posta').fill('dolu@ornek.com');
      await form.getByRole('button', { name: 'Değişikliği kaydet' }).click();
      await form.getByText('Bu e-posta başka bir üyede kayıtlı.').waitFor({ timeout: 5000 });
      dogru(true, `${en}: sunucu hatası formda görünüyor`);
      await form.getByLabel('E-posta').fill('u7@ornek.com');
      await form.getByLabel('Ad soyad').fill('Derya Güneş');
      await form.getByLabel('Üyelik bitiş günü').fill(gun(20));
      await form.getByRole('button', { name: 'Değişikliği kaydet' }).click();
      await form.waitFor({ state: 'detached', timeout: 5000 });
      const g = v.rpcler.filter((x) => x[0] === 'uye_duzelt').pop()[1];
      dogru(g.p_uye === 7 && g.p_ad === 'Derya Güneş' && g.p_bitis === gun(20) && g.p_eposta === null && g.p_tel === null, `${en}: yalnız değişenler gitti (${JSON.stringify(g)})`);
      const metin = await y.page.getByLabel('Üye profili').innerText();
      dogru(metin.includes('Derya Güneş') && metin.includes(gun(20).split('-').reverse().join('.')), `${en}: profil hemen güncellendi`);
      await sekme(y.page, 'Muhasebe');
      await sil('Aidat · Derya Güneş').waitFor({ timeout: 5000 });
      dogru(yazmalar() === 0, `${en}: muhasebe adı yenilendi, ayrıca yazma isteği gitmedi`);
      await y.ctx.close();
    }
  } catch (h) { console.error(h); kalan++; } finally { await tarayici.close(); sunucu.kill(); }
  console.log(kalan ? `${kalan} kontrol KALDI` : 'hepsi geçti');
  process.exit(kalan ? 1 : 0);
})();
