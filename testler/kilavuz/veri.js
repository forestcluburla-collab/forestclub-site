// Kılavuz videolarının uydurma verisi: gerçek üye, ödeme ya da şifre yok. Yazılan her şey yalnız bellekte kalır.
const IST = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul', year: 'numeric', month: '2-digit', day: '2-digit' });
const gun = (n) => { const d = new Date(`${IST.format(new Date())}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const an = (n, s = '10:20') => `${gun(n)}T${s}:00+03:00`;
const ADLAR = ['Deniz Yılmaz', 'Ece Arslan', 'Mert Kaya', 'Selin Demir', 'Can Öztürk', 'Zeynep Aydın', 'Berk Yıldız', 'İrem Şahin', 'Ozan Çelik', 'Defne Koç', 'Kaan Polat', 'Lale Er'];
const posta = (ad) => `${ad.split(' ')[0].toLocaleLowerCase('tr').replace(/ı/g, 'i').replace(/ş/g, 's').replace(/ç/g, 'c').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ğ/g, 'g').normalize('NFD').replace(/[\u0300-\u036f]/g, '')}@ornek.com`;

function veri(sablonlar) {
  const uyeler = ADLAR.map((ad, i) => ({ id: i + 1, kod: `FC-U-${String(i + 1).padStart(4, '0')}`, ad, eposta: posta(ad), tel: `0532 000 00 ${String(i + 1).padStart(2, '0')}`,
    durum: 'aktif', basvuru_tarihi: gun(-40 + i), baslangic: [2, 5].includes(i) ? null : gun(-25 + i), bitis: [2, 5].includes(i) ? null : i === 4 ? gun(-6) : gun(3 + i * 2),
    dogum_gunu: i === 1 ? `1995-${gun(6).slice(5)}` : i === 3 ? '1989-03-21' : null, ozel_gunler: i === 3 ? [{ ad: 'Evlilik yıldönümü', tarih: `2015-${gun(12).slice(5)}` }] : [],
    ilgi_alanlari: ['Yoga', 'Müzik / DJ'], kutlama_izni: true, foto_izni: i % 3 !== 0, nereden_duydu: 'Instagram', aidat_muaf: false, user_id: null }));
  const e = (id, n, saat, tur, ad, kim, kontenjan, bilet_fiyati, uyelere, ek = {}) => ({ id, tarih: gun(n), saat, tur, ad, kim, kontenjan, bilet_fiyati, uyelere, satilan_bilet: 0,
    anket_sayisi: 0, anket_ortalama: null, durum: 'yayinda', aciklama: 'Ağaçların altında birlikte güzel bir gün.', link: null, eski_tarih: null, min_kisi: null, afis: `/__afis/${id}.png`, tanisma_kontenjan: 3, ...ek });
  const t = {
    yoneticiler: [{ ad: 'Pelin', user_id: 'yon-1' }, { ad: 'Ezgi', user_id: 'yon-2' }],
    uyeler,
    odemeler: uyeler.filter((u) => u.bitis).map((u, i) => ({ id: i + 1, uye_id: u.id, tarih: i === 1 ? gun(-1) : u.baslangic, tutar: 4000, yol: i === 1 ? 'elden' : 'kart', aciklama: 'Aidat · 30 gün' })),
    etkinlikler: [e(10, 1, '10.00', 'bulusma', 'Breakfast Club', 'Merve', 30, 2500, 'ucretsiz', { satilan_bilet: 2 }), e(11, 4, '10.00', 'hareket', 'Tai Chi', 'Elif', 12, 1000, 'ucretsiz'),
      e(12, 9, '17.30', 'bulusma', 'Sunset Club', 'DJ Sivo', 40, 1500, 'yuzde50'), e(13, 15, '14.00', 'atolye', 'Seramik Atölyesi', 'Şule', 10, 1500, 'yuzde50'),
      e(8, -3, '09.00', 'yoga', 'Orman Yogası', 'Derya', 15, 1000, 'ucretsiz', { anket_sayisi: 3, anket_ortalama: 4.7 })],
    etkinlik_kayitlari: [[10, 1, false], [10, 2, false], [10, 4, false], [10, 7, false], [11, 1, false], [11, 8, false], [8, 1, true], [8, 2, true], [8, 4, true], [8, 9, true]]
      .map(([etkinlik_id, uye_id, geldi]) => ({ etkinlik_id, uye_id, durum: 'kayitli', geldi, sira: null })),
    tanisma_biletleri: [{ id: 1, ad: 'Ada Tan', eposta: 'ada@ornek.com', tel: '0532 000 00 31', alinis: gun(-1), kod: 'FC-T-7K2M9P', referans: 'Deniz Yılmaz', bilet_no: '104', etkinlik_id: 10, durum: 'bekliyor' }],
    muhasebe_hareketleri: [
      { id: 1, tarih: gun(0).slice(0, 8) + '01', tur: 'gelir', tutar: 24000, kasa: 'banka', kategori: 'Diğer gelir', aciklama: 'Ay başı bakiye' },
      { id: 2, tarih: gun(-2), tur: 'gelir', tutar: 4000, kasa: 'banka', kategori: 'Aidat', aciklama: 'Aidat · Deniz Yılmaz', otomatik: true, odeme: 'kart' },
      { id: 3, tarih: gun(-1), tur: 'gelir', tutar: 4000, kasa: 'nakit', kategori: 'Aidat', aciklama: 'Aidat · Ece Arslan', otomatik: true, odeme: 'elden' },
      { id: 4, tarih: gun(-3), tur: 'gider', tutar: 1200, kasa: 'nakit', kategori: 'İkram', aciklama: 'Kahve ve meyve', etkinlik_id: 8 },
      { id: 5, tarih: gun(-3), tur: 'gelir', tutar: 2000, kasa: 'banka', kategori: 'Etkinlik katılım ücreti', aciklama: 'Orman Yogası biletleri', etkinlik_id: 8, otomatik: true }].map((h) => ({ hedef_kasa: null, etkinlik_id: null, belge: null, otomatik: false, odeme: null, fatura_durum: null, fatura_no: null, fatura_tarih: null, ...h })),
    envanter: [[1, 'Yoga matı', 'Yoga / hareket', 18, 'adet', 'satin', 'Depo'], [2, 'Kahve çekirdeği', 'Mutfak / ikram', 3, 'paket', 'firma', 'Mutfak'], [3, 'Katlanır sandalye', 'Mobilya / kamp', 12, 'adet', 'diger', 'Depo'], [4, 'Yelpaze', 'Diğer', 10, 'adet', 'satin', 'Satış ürünü']]
      .map(([id, ad, kategori, adet, birim, giris, konum]) => ({ id, ad, kategori, adet, birim, giris, tarih: gun(-20), tutar: giris === 'satin' ? 4800 : null, kasa: 'banka', firma: giris === 'firma' ? 'Örnek Kahve' : null, karsilik: null, kaynak: giris === 'diger' ? 'Üye bağışı' : null, konum, notlar: null, foto: null })),
    envanter_dusumleri: [], eposta_sablonlari: sablonlar,
    dekontlar: [{ id: 1, uye_id: 2, ad: 'Ece Arslan', eposta: 'ece@ornek.com', tutar: 4000, dosya: 'a.pdf', durum: 'bekliyor', sonuc: null, created_at: an(0, '09:12'), odeme_tarihi: gun(-1) },
      { id: 2, uye_id: 3, ad: 'Mert Kaya', eposta: 'mert@ornek.com', tutar: 4000, dosya: 'b.pdf', durum: 'bekliyor', sonuc: null, created_at: an(0, '08:40'), odeme_tarihi: gun(0) }],
    bilet_istekleri: [{ id: 1, ad: 'Ada Tan', eposta: 'ada@ornek.com', tel: '0532 000 00 31', tutar: 2000, kalemler: [{ etkinlik_id: 11, adet: 2 }], odeme_yolu: 'havale', dosya: 'c.pdf', durum: 'bekliyor', sonuc: null, yuklendi: true, tur: 'bilet', hediye: null, created_at: an(0, '09:30') },
      { id: 2, ad: 'Kaan Polat', eposta: 'kaan@ornek.com', tel: '0532 000 00 11', tutar: 4000, kalemler: [], odeme_yolu: 'kart', dosya: null, durum: 'onaylandi', sonuc: 'Kartla ödendi', yuklendi: true, tur: 'uyelik', hediye: { alici: 'Lale', tema: 'dogumgunu' }, created_at: an(-1, '15:10') }],
    acik_cagri: [{ id: 1, baslik: 'Ormanda film gecesi', created_at: an(-2), ad: 'Ozan Çelik', iletisim: 'ozan@ornek.com', uye: 'Evet', alan: 'Sinema', anlatim: 'Açık havada kısa film gösterimi.', deneyim: '', sure: '2 saat', kisi: '30', gunler: 'Cuma', ihtiyac: 'Perde', notlar: '' }],
    gonulluler: [{ id: 1, ad: 'Lale Er', eposta: 'lale@ornek.com', tel: '0532 000 00 12', alanlar: ['Kurulum', 'Karşılama'], notlar: 'Hafta sonları uygunum.', durum: 'yeni', created_at: an(-1) }],
    formlar: [{ id: 1, baslik: 'Yeni ay önerileri', aciklama: 'Ne yapmak istersin?', acik: true, ozel: false, anahtar: 'x1', created_at: an(-9), sorular: [{ id: 's1', metin: 'Hangi etkinliği istersin?', tur: 'tek', secenekler: ['Yoga', 'Müzik', 'Atölye'], zorunlu: true }, { id: 's2', metin: 'Bir önerin var mı?', tur: 'uzun', zorunlu: false }] }],
    form_yanitlari: [[1, 'Yoga', 'Sabah erken olsun'], [2, 'Müzik', 'Akustik gece'], [4, 'Atölye', '']].map(([uye_id, a, b], i) => ({ id: i + 1, form_id: 1, uye_id, cevaplar: { s1: a, s2: b }, created_at: an(-i - 1) })),
    eposta_kuyrugu: [[5, 'onay', 'ece@ornek.com', 'gonderildi', null], [4, 'hatirlatma', 'mert@ornek.com', 'hata', 'Adres bulunamadı'], [3, 'basvuru', 'zeynep@ornek.com', 'gonderildi', null], [2, 'duyuru', 'can@ornek.com', 'bekliyor', null]]
      .map(([id, sablon, alici, durum, son_hata]) => ({ id, sablon, alici, durum, deneme: 1, son_hata, created_at: an(0, `0${id}:10`), gonderim_at: an(0, `0${id}:11`) })),
    ayarlar: Object.entries({ kart_odeme: true, aidat: 4000, yakinda: false, tanisma_acik: true, site_duyurusu: { metin: '' }, iletisim: { eposta: 'forestcluburla@gmail.com', tel: '', alan: 'Pinya, Urla', topluluk: '', instagram: 'https://www.instagram.com/forestcluburla' }, aylik_duyuru: { acik: true, ay: ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'][Number(gun(0).slice(5, 7)) - 1] } }).map(([anahtar, deger]) => ({ anahtar, deger, herkese_acik: true })),
    veri_talepleri: [{ id: 1, uye_id: 5, ad: 'Can Öztürk', eposta: 'can@ornek.com', durum: 'bekliyor', created_at: an(-2), tamam_at: null }],
    uye_notlari: [], anket_yanitlari: [[1, 5, 'Çok huzurluydu, teşekkürler!'], [2, 5, 'Hoca harikaydı.'], [4, 4, 'Biraz daha uzun olabilir.']].map(([uye_id, puan, yorum]) => ({ etkinlik_id: 8, uye_id, puan, yorum, created_at: an(-2) })),
    urunler: [{ id: 1, ad: 'Yelpaze', fiyat: 1500, foto: null, aktif: true, aciklama: null, secki: false, secen: null, envanter_id: 4 }], etkinlik_urunleri: [],
    urun_siparisleri: [{ id: 21, ad: 'Selin Demir', eposta: 'selin@ornek.com', tel: '0532 000 00 04', etkinlik_id: 10, kalemler: [{ urun_id: 1, ad: 'Yelpaze', adet: 1, fiyat: 1500 }], tutar: 1500, odeme_yolu: 'nakit', durum: 'bekliyor', yuklendi: true, dosya: null, created_at: an(0, '10:05') }],
    indirim_kodlari: [{ kod: 'HOSGELDIN20', tur: 'yuzde', deger: 20, son_tarih: null, sinir: 50, kullanilan: 7, aktif: true, aciklama: 'Yeni gelenler', created_at: an(-5) }],
    planlama_isleri: [{ id: 1, baslik: 'Kahve siparişi ver', notlar: null, etkinlik_id: 10, sorumlu: 'yon-1', son_tarih: gun(0), yapildi: false }, { id: 2, baslik: 'Fotoğrafçıya haber ver', notlar: null, etkinlik_id: 12, sorumlu: null, son_tarih: gun(3), yapildi: false }].map((x) => ({ yapildi_at: null, sablon: null, created_at: an(-3), ...x })),
    planlama_sablonlari: [['Atölye', 'Malzemeyi hazırla', 3], ['Atölye', 'Masaları kur', 0], ['Atölye', 'Eğitmenle saati netleştir', 7]].map(([sablon, baslik, g], i) => ({ id: i + 1, sablon, baslik, gun: g, sira: i })),
    dugun_talepleri: [{ id: 1, ad: 'Ada & Can', tel: '0532 000 00 41', eposta: 'ada@ornek.com', durum: 'yeni', tasarim: {}, notlar: 'Gün batımında olsun isteriz.', kisi: 80, tarih: gun(180), yonetici_notu: null, created_at: an(-1) }],
    dugun_davetleri: [], dugun_envanter: [], dugun_envanter_hareketleri: [], dugun_fiyatlar: [], dugun_maliyetler: [{ katalog_id: 1, alis: null, kira: 100, esas: 'kira', kar_yuzde: null, birim: 'kişi', tedarikci: null, notlar: null }],
    dugun_katalog: [{ id: 1, tur: 'urun', grup: 'Sandalye', ad: 'Tiffany sandalye', sira: 1 }, { id: 2, tur: 'urun', grup: 'Sandalye', ad: 'Ahşap sandalye', sira: 2 }].map((k) => ({ aciklama: null, resim: null, mekan_id: null, yemek_mekandan: true, renkler: null, acik: true, ust_id: null, ...k })),
  };
  const bul = (tablo, id) => t[tablo].find((x) => x.id === id);
  const uzat = (u) => { const b = u.bitis && u.bitis > gun(0) ? u.bitis : gun(0); const d = new Date(`${b}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + 30); u.bitis = d.toISOString().slice(0, 10); u.baslangic = u.baslangic || gun(0); return u.bitis; };
  const liste = (id) => { const x = t.etkinlik_kayitlari.filter((k) => k.etkinlik_id === id); return { kontenjan: bul('etkinlikler', id).kontenjan, kayitli: x.map((k) => k.uye_id), bekleme: [], gelen: x.filter((k) => k.geldi).map((k) => k.uye_id), tanisma: id === 10 ? 1 : 0 }; };
  const kisi = (kod) => t.uyeler.find((u) => u.kod === kod) || t.uyeler[0];
  const girdi = new Set();
  const mail = (g) => ({ konu: g.p_konu, metin: `Merhaba Deniz,\n\n${g.p_metin}\n\nForest Club Urla`, afis: 0, adet: 1, eposta: 'pelin@ornek.com' });
  const rpc = {
    etkinlik_doluluk: () => t.etkinlikler.map((e) => ({ etkinlik_id: e.id, kayitli: t.etkinlik_kayitlari.filter((k) => k.etkinlik_id === e.id && k.durum === 'kayitli').length })),
    saglik_ozeti: () => ({ satirlar: [] }), tanisma_kart_ozeti: () => ({ toplam: 200, bos: 163 }), tanisma_kartlari_ekle: () => ({ eklenen: 3, atlanan: 0, toplam: 203, bos: 166 }),
    hareket_sil: () => ({ tur: 'kayit' }),
    uye_duzelt: (g) => { const u = bul('uyeler', g.p_uye); Object.assign(u, { ad: g.p_ad || u.ad, eposta: g.p_eposta || u.eposta, bitis: g.p_bitis || u.bitis }); return u; },
    elden_odeme: (g) => { const u = bul('uyeler', g.p_uye); return { bitis: uzat(u), odeme_id: 90, hareket_id: 501, ref: 'elden:1', tekrar: false, ad: u.ad, kod: u.kod }; },
    giris_kontrol: (g) => ({ kod: g.p_kod, ad: kisi(g.p_kod).ad, uye_id: kisi(g.p_kod).id, tur: 'uye', zaten: girdi.has(g.p_kod) }),
    giris_kaydet: (g) => { girdi.add(g.p_kod); const k = t.etkinlik_kayitlari.find((x) => x.etkinlik_id === g.p_etkinlik && x.uye_id === kisi(g.p_kod).id); if (k) k.geldi = true; return { ad: kisi(g.p_kod).ad, uye_id: kisi(g.p_kod).id, zaten: false }; },
    yoklama_isaretle: (g) => { t.etkinlik_kayitlari.find((x) => x.etkinlik_id === g.p_etkinlik && x.uye_id === g.p_uye).geldi = g.p_geldi; return liste(g.p_etkinlik); },
    kontenjan_degistir: (g) => { bul('etkinlikler', g.p_etkinlik).kontenjan = g.p_kontenjan; return liste(g.p_etkinlik); },
    etkinlik_durum_degistir: (g) => { const x = bul('etkinlikler', g.p_id); const eski = x.tarih; if (g.p_durum === 'ertelendi') { x.eski_tarih = eski; x.tarih = g.p_yeni_tarih; } else x.durum = g.p_durum; return { durum: x.durum, tarih: x.tarih, eski_tarih: x.eski_tarih, kisi: 4, mail: 4 }; },
    etkinlik_sil: (g) => { t.etkinlikler = t.etkinlikler.filter((x) => x.id !== g.p_id); return true; },
    dekont_karar: (g) => { const d = bul('dekontlar', g.p_id); d.durum = g.p_onay ? 'onaylandi' : 'reddedildi'; d.sonuc = g.p_onay ? 'Üyelik uzadı' : g.p_not; return { bitis: g.p_onay ? uzat(bul('uyeler', d.uye_id)) : null }; },
    dekont_eslestir: (g) => { const d = bul('dekontlar', g.p_id); d.durum = 'onaylandi'; d.sonuc = 'Elden girilen ödemeyle eşleşti'; return { odeme_tarihi: gun(-1) }; },
    bilet_karar: (g) => { const d = bul('bilet_istekleri', g.p_id); d.durum = g.p_onay ? 'onaylandi' : 'reddedildi'; d.sonuc = g.p_onay ? '2 bilet gönderildi' : g.p_not; return { adet: 2 }; },
    urun_karar: (g) => { bul('urun_siparisleri', g.p_id).durum = g.p_onay ? 'onaylandi' : 'reddedildi'; return true; },
    urun_stok_ekle: (g) => { const u = bul('urunler', g.p_urun); const k = bul('envanter', u.envanter_id); if (k) k.adet += g.p_adet; return k ? k.adet : g.p_adet; },
    envanter_adet_degis: () => true, eposta_yeniden_dene: () => true, eposta_deneme: () => true,
    uye_duyurusu_onizle: mail, uye_duyurusu_deneme: () => 'pelin@ornek.com', uye_duyurusu_sayi: (g) => (g.p_hedef === 'aktif' ? 9 : g.p_hedef === 'hepsi' ? 12 : 3), uye_duyurusu_gonder: () => 9,
    planlama_sablon_uygula: (g) => { t.planlama_sablonlari.forEach((s) => t.planlama_isleri.push({ id: 100 + t.planlama_isleri.length, baslik: s.baslik, notlar: null, etkinlik_id: g.p_etkinlik, sorumlu: null, son_tarih: gun(15 - s.gun), yapildi: false, yapildi_at: null, sablon: s.sablon, created_at: an(0) })); return 3; },
    dugun_maliyet_kaydet: ({ p }) => { const f = Math.round((p.esas === 'alis' ? p.alis : p.kira) * (1 + p.kar_yuzde / 100)); return { fiyat: f }; }, veri_kopyasi: () => ({ ad: 'örnek' }), uye_anonimlestir: () => [],
  };
  return { t, rpc };
}
module.exports = { veri, gun };
