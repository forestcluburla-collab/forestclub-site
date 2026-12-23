// Forest Club Urla · afişler ve ürün fotoğrafları (/afis/<ad>): dosya Supabase'in herkese açık "afisler" deposunda durur,
// Cloudflare kopyasını saklayıp buradan sunar (23.12.2026). Amaç Supabase'in aylık trafik kotası: her ziyaretçi dosyayı
// Supabase'ten değil Cloudflare'den alır. Dosya adları benzersiz olduğundan (yeni afiş = yeni ad) kopya hiç eskimez.
// Adres çevirisi js/dc.js afisAdresi'nde; veritabanındaki adresler değişmez.
export const DEPO = 'https://gflabqnazkstsyafzdmn.supabase.co/storage/v1/object/public/afisler/';
const BASLIK = {
  'cache-control': 'public, max-age=31536000, immutable',
  'x-content-type-options': 'nosniff',
  'strict-transport-security': 'max-age=31536000; includeSubDomains',
};

// onbellek: Cloudflare'de caches.default; testte sahte. bekle: yanıt gittikten sonra süren iş (waitUntil)
export async function yanitla(istek, onbellek, bekle) {
  const url = new URL(istek.url);
  const ad = (/^\/afis\/((?:paylas\/)?[\w-][\w.-]*\.(?:jpe?g|png|webp))$/i.exec(url.pathname) || [])[1];
  if (!ad) return new Response('Bulunamadı', { status: 404, headers: { 'x-content-type-options': 'nosniff' } });
  const anahtar = new Request(`${url.origin}/afis/${ad}`);  // ?… eklenerek önbellek atlatılamaz
  const kayitli = await onbellek.match(anahtar).catch(() => null);
  if (kayitli) return kayitli;
  let r;
  try { r = await fetch(DEPO + ad); } catch (h) { return Response.redirect(DEPO + ad, 302); }
  const tur = r.headers.get('content-type') || '';
  if (!r.ok || !/^image\/(jpeg|png|webp)/.test(tur)) {
    return new Response('Bulunamadı', { status: r.status >= 500 ? 502 : 404, headers: { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
  }
  const basliklar = new Headers({ ...BASLIK, 'content-type': tur });
  if (r.headers.get('content-length')) basliklar.set('content-length', r.headers.get('content-length'));
  const yanit = new Response(r.body, { headers: basliklar });
  bekle(onbellek.put(anahtar, yanit.clone()).catch(() => {}));
  return yanit;
}

export const onRequestGet = (c) => yanitla(c.request, caches.default, (is) => c.waitUntil(is));
