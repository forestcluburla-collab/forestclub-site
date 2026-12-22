// Kılavuz videolarını çeker: node testler/kilavuz/cek.js [ad …] (ad yoksa hepsi). KOSUT: aynı anda kaç video.
const path = require('path');
const { kaydet, chromium } = require('./kayit.js');
const S = require('./senaryolar.js');
(async () => {
  const cikti = process.env.CIKTI || path.join(__dirname, '../../deneme-site/kilavuz/video');
  const adlar = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(S);
  const b = await chromium.launch({ args: ['--lang=tr-TR'], env: { ...process.env, LANG: 'tr_TR.UTF-8', LANGUAGE: 'tr' } }); let sorun = 0;
  await Promise.all(Array.from({ length: Number(process.env.KOSUT || 3) }, async () => {
    while (adlar.length) { const ad = adlar.shift(); const { cek, ...ayar } = S[ad]; const r = await kaydet(b, ad, cek, { cikti, ...ayar });
      if (r.hata || r.hatalar.length) sorun += 1;
      console.log(r.hata ? `KALDI ${ad}: ${r.hata}` : `${ad} ${r.sure.toFixed(0)} sn ${(r.boyut / 1024).toFixed(0)} KB`, r.hatalar.join(' | ')); }
  }));
  await b.close(); process.exit(sorun ? 1 : 0);
})();
