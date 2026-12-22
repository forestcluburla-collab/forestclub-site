// Etkinlikler › İndirim kodları › Düzelt: bilgiler forma gelir, kaydedince yalnız o kod güncellenir (yeni kod eklenmez),
// kullanım sayısı ve açık/kapalı durumu değişmez. Vazgeç formu boşaltır. Telefonda yana taşma yok.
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
    for (const [ad, boyut] of [['telefon', { width: 390, height: 844 }], ['tablet', { width: 768, height: 1024 }]]) {
      const v = yonetimVerisi();
      v.tablolar.uyeler = v.tablolar.uyeler.slice(0, 5);
      v.tablolar.indirim_kodlari = [
        { kod: 'MERHABA40', tur: 'yuzde', deger: 40, son_tarih: gun(0), sinir: null, kullanilan: 3, aktif: true, aciklama: null, created_at: '2026-12-02T10:00:00Z' },
        { kod: 'YOGA500', tur: 'tl', deger: 500.5, son_tarih: null, sinir: 20, kullanilan: 7, aktif: true, aciklama: 'Yoga grubu', created_at: '2026-12-01T10:00:00Z' },
      ];
      const yazilan = [];
      v.yaz = (yontem, tablo, u, govde) => {
        if (tablo !== 'indirim_kodlari') return null;
        const g = typeof govde === 'string' ? JSON.parse(govde) : govde;
        const kod = (u.searchParams.get('kod') || '').replace('eq.', '');
        yazilan.push({ yontem, kod, g });
        return [200, { ...v.tablolar.indirim_kodlari.find((k) => k.kod === kod), ...g }];
      };
      const y = await sayfaAc(tarayici, v, oturum('yon-1', 'yonetici@posta.test'));
      await y.page.setViewportSize(boyut);
      await y.page.goto(`${SITE}/yonetim/`);
      await y.page.locator('button').filter({ hasText: /^Etkinlikler$/ }).first().click();
      const b = y.page.locator('.fc-kodlar');
      await b.getByText('YOGA500').waitFor({ timeout: 15000 });
      dogru(await b.getByRole('button', { name: 'Vazgeç' }).count() === 0, `${ad}: düzeltme açık değilken Vazgeç yok`);

      // Vazgeç: bilgiler gelir, sonra form boşalır, bir şey yazılmaz
      await b.getByRole('button', { name: 'Düzelt' }).nth(1).click();
      dogru(await b.getByLabel('Kod', { exact: true }).inputValue() === 'YOGA500' && await b.getByLabel('İndirim (TL)').inputValue() === '500,5'
        && await b.getByLabel(/En çok kaç kez/).inputValue() === '20' && await b.getByLabel('Not (kimin için)').inputValue() === 'Yoga grubu', `${ad}: kayıtlı bilgiler forma geldi`);
      await b.getByRole('button', { name: 'Vazgeç' }).click();
      dogru(await b.getByLabel('Kod', { exact: true }).inputValue() === '' && await b.getByRole('button', { name: 'Kodu ekle' }).count() === 1 && !yazilan.length, `${ad}: Vazgeç formu boşalttı, yazma yok`);

      // Son günü değiştir
      await b.getByRole('button', { name: 'Düzelt' }).first().click();
      dogru(await b.getByLabel(/Son gün/).inputValue() === gun(0), `${ad}: son gün forma geldi`);
      await b.getByLabel(/Son gün/).fill(gun(9));
      await y.page.waitForTimeout(700);
      if (process.env.EKRAN) await y.page.screenshot({ path: `${process.env.EKRAN}/duzelt_${ad}.png` });
      dogru(await y.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${ad}: yana taşma yok`);
      await b.getByRole('button', { name: 'Değişikliği kaydet' }).click();
      await b.getByText('MERHABA40 güncellendi ✓').waitFor({ timeout: 5000 });
      const w = yazilan[0];
      dogru(yazilan.length === 1 && w.yontem === 'PATCH' && w.kod === 'MERHABA40' && w.g.son_tarih === gun(9) && w.g.deger === 40 && !('kullanilan' in w.g) && !('aktif' in w.g), `${ad}: yalnız o kod güncellendi (${JSON.stringify(w)})`);
      const yazi = await b.innerText();
      dogru(yazi.includes(`3 kullanıldı · son gün ${gun(9).split('-').reverse().join('.')}`) && await b.getByRole('button', { name: 'Düzelt' }).count() === 2, `${ad}: liste güncellendi, kod çoğalmadı`);
      dogru(await b.getByRole('button', { name: 'Kodu ekle' }).count() === 1, `${ad}: form yeniden "Kodu ekle"ye döndü`);
      dogru(!y.konsol.some((x) => /pageerror/.test(x)), `${ad}: sayfa hatası yok`);
      await y.ctx.close();
    }
  } catch (h) {
    console.log('HATA', h.message.split('\n').slice(0, 4).join(' | ')); kalan++;
  } finally {
    await tarayici.close(); sunucu.kill();
  }
  console.log(kalan ? `${kalan} test kaldı` : 'Hepsi geçti');
  process.exit(kalan ? 1 : 0);
})();
