// Yönetim kılavuzu (/kilavuz/): her konunun videosu ve kapağı var, video oynat'a basılmadan inmez, arama ve konuya özel
// bağlantı çalışır, telefonda yana taşma yok, arama motorlarına kapalı, içinde kişisel bilgi yok; panelde düğmesi var.
const { sayfaAc, yonetimVerisi, oturum, SITE } = require('./yardim.js');
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const DENEME = path.join(__dirname, '../../deneme-site');
let kalan = 0;
const dogru = (k, ad) => { console.log(`${k ? 'GEÇTİ' : 'KALDI'}  ${ad}`); if (!k) kalan++; };

(async () => {
  global.window = {}; require(path.join(DENEME, 'kilavuz/icerik.js'));
  const metin = fs.readFileSync(path.join(DENEME, 'kilavuz/icerik.js'), 'utf8');
  const konular = window.FC_KILAVUZ.flatMap((b) => b.konular);
  const eksik = konular.filter((k) => k.video !== false && !['mp4', 'jpg'].every((u) => fs.existsSync(path.join(DENEME, `kilavuz/video/${k.id}.${u}`)))).map((k) => k.id);
  dogru(!eksik.length, `her videolu konunun dosyası var ${eksik}`);
  const fazla = fs.readdirSync(path.join(DENEME, 'kilavuz/video')).filter((f) => !konular.some((k) => k.video !== false && k.id === path.parse(f).name));
  dogru(!fazla.length, `kullanılmayan video yok ${fazla}`);
  const idler = [...konular, ...window.FC_KILAVUZ].map((k) => k.id);
  dogru(new Set(idler).size === idler.length, 'konu ve bölüm kimlikleri tekil');
  dogru(!/05\d\d|\+90|@(?!s)/.test(metin), 'içerikte telefon ya da e-posta yok');
  dogru(!/kilavuz/.test(fs.readFileSync(path.join(DENEME, 'sitemap.xml'), 'utf8')), 'site haritasında yok');

  const sunucu = require('child_process').spawn('python3', ['-m', 'http.server', '8090', '--bind', '127.0.0.1'], { cwd: DENEME, stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 800));
  const tarayici = await chromium.launch();
  try {
    for (const [ad, boyut] of [['telefon', { width: 390, height: 844 }], ['tablet', { width: 768, height: 1024 }]]) {
      const y = await sayfaAc(tarayici, yonetimVerisi(), null);
      const p = y.page; await p.setViewportSize(boyut);
      const inen = []; p.on('request', (r) => { if (/\.(mp4|jpg)/.test(r.url())) inen.push(r.url()); });
      await p.goto(`${SITE}/kilavuz/`);
      await p.locator('details').first().waitFor();
      dogru(await p.locator('details').count() === konular.length && !inen.length, `${ad}: ${konular.length} konu; açılışta hiç video ya da kapak inmedi`);
      dogru(await p.locator('meta[name=robots]').getAttribute('content') === 'noindex, nofollow', `${ad}: arama motorlarına kapalı`);
      await p.locator('#iptal summary').click();
      await p.locator('#iptal video').waitFor();
      await p.waitForTimeout(500);
      dogru(inen.some((u) => u.endsWith('/iptal.jpg')) && !inen.some((u) => u.endsWith('.mp4')), `${ad}: konu açılınca yalnız kapak indi`);
      await p.locator('#ertele summary').click(); await p.waitForTimeout(200);
      dogru(await p.locator('details[open]').count() === 1, `${ad}: tek konu açık kalır`);
      dogru(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${ad}: yana taşma yok`);
      for (const [soru, id] of [['İPTAL', 'iptal'], ['yanlış iptal ettim', 'iptal-geri'], ['dekont', 'dekont-onayla'], ['sifre', 'sifre'], ['nakit', 'elden-odeme'], ['mail gelmedi', 'mail-gitti-mi'], ['kod', 'kod-ekle'], ['afişi değiştirmek', 'afis'], ['para iadesi', 'iade']]) {
        await p.locator('#ara').fill(soru);
        dogru(await p.locator(`#${id}`).isVisible(), `${ad}: “${soru}” → ${id} (${await p.locator('details:visible').count()} sonuç)`);
      }
      await p.locator('#ara').fill('zürafa'); dogru(await p.locator('#yok').isVisible(), `${ad}: bulunamayınca yazı çıkar`);
      await p.goto(`${SITE}/kilavuz/?a=1#dekont-eslestir`); await p.locator('#dekont-eslestir video').waitFor();
      dogru(await p.locator('#dekont-eslestir').evaluate((e) => e.open), `${ad}: konuya özel bağlantı açılır`);
      dogru(!y.konsol.some((x) => /pageerror|Content Security/.test(x)), `${ad}: sayfa hatası yok`);
      if (process.env.EKRAN) await p.screenshot({ path: `${process.env.EKRAN}/kilavuz_${ad}.png` });
      await y.ctx.close();
    }
    const y = await sayfaAc(tarayici, yonetimVerisi(), oturum('yon-1', 'yonetici@posta.test'));
    await y.page.setViewportSize({ width: 390, height: 844 });
    await y.page.goto(`${SITE}/yonetim/`);
    const d = y.page.getByRole('link', { name: 'Kılavuz' }); await d.waitFor({ timeout: 15000 });
    dogru(await d.getAttribute('href') === '/kilavuz/' && await y.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'panelde Kılavuz düğmesi var, taşma yok');
    if (process.env.EKRAN) await y.page.screenshot({ path: `${process.env.EKRAN}/panel_kilavuz.png` });
  } finally { await tarayici.close(); sunucu.kill(); }
  console.log(kalan ? `${kalan} test kaldı` : 'Hepsi geçti');
  process.exit(kalan ? 1 : 0);
})();
