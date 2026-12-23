// Afişlerin Cloudflare kopyası (/afis/<ad>; functions/afis): dosya Supabase'ten bir kez alınır, sonra önbellekten verilir;
// yalnız "afisler" deposundaki resimler; hata yanıtı saklanmaz. Tarayıcı gerekmez (fetch ve önbellek sahte).
const fs = require('fs');
const path = require('path');
let kalan = 0;
const dogru = (k, ad) => { console.log(`${k ? 'GEÇTİ' : 'KALDI'}  ${ad}`); if (!k) kalan++; };

(async () => {
  const kaynak = fs.readFileSync(path.join(__dirname, '../../functions/afis/[[yol]].js'), 'utf8');
  const f = await import(`data:text/javascript,${encodeURIComponent(kaynak)}`);
  const depo = new Map();
  const onbellek = { match: async (k) => (depo.has(k.url) ? depo.get(k.url).clone() : undefined), put: async (k, y) => { depo.set(k.url, y); } };
  let istenen = [];
  let cevap = () => new Response('RESIM', { status: 200, headers: { 'content-type': 'image/png', 'set-cookie': 'a=b' } });
  global.fetch = async (u) => { istenen.push(String(u)); return cevap(); };
  const al = async (yol) => { const isler = []; const y = await f.yanitla(new Request(`https://www.forestcluburla.com${yol}`), onbellek, (p) => isler.push(p)); const govde = await y.text(); await Promise.all(isler); return { y, govde }; };

  const ilk = await al('/afis/1-a.png');
  dogru(ilk.y.status === 200 && ilk.govde === 'RESIM' && istenen[0] === `${f.DEPO}1-a.png`, 'ilk istek Supabase deposundan alınır');
  dogru(/max-age=31536000/.test(ilk.y.headers.get('cache-control')) && ilk.y.headers.get('content-type') === 'image/png' && !ilk.y.headers.get('set-cookie'), 'tarayıcı da bir yıl saklar; çerez taşınmaz');
  const iki = await al('/afis/1-a.png');
  const soru = await al('/afis/1-a.png?x=1');
  dogru(iki.govde === 'RESIM' && soru.govde === 'RESIM' && istenen.length === 1, 'ikinci istek önbellekten (Supabase\'e gidilmez), adrese ?x=1 eklemek de atlatmaz');
  await al('/afis/paylas/1-a.jpg');
  dogru(istenen[1] === `${f.DEPO}paylas/1-a.jpg`, 'küçük paylaşım kopyası da sunulur');
  istenen = [];
  for (const y of ['/afis/', '/afis/a.html', '/afis/..%2Fdekontlar%2Fx.png', '/afis/baska/x.png', '/afis/a%00.png']) dogru((await al(y)).y.status === 404, `reddedilir: ${y}`);
  dogru(istenen.length === 0, 'geçersiz adres için Supabase\'e gidilmez');
  cevap = () => new Response('{}', { status: 400, headers: { 'content-type': 'application/json' } });
  const yok = await al('/afis/yok.png');
  cevap = () => new Response('RESIM', { status: 200, headers: { 'content-type': 'image/png' } });
  dogru(yok.y.status === 404 && (await al('/afis/yok.png')).y.status === 200, 'olmayan dosya 404, hata saklanmaz');
  global.fetch = async () => { throw new Error('ağ'); };
  const kopuk = await al('/afis/2-b.png');
  dogru(kopuk.y.status === 302 && kopuk.y.headers.get('location') === `${f.DEPO}2-b.png`, 'Supabase\'e ulaşılamazsa asıl adrese yönlendirir');
  process.exit(kalan ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
