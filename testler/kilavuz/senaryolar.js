// Kılavuz videolarının sahneleri. Anahtar = video dosyasının adı (deneme-site/kilavuz/icerik.js'teki id ile aynı).
const path = require('path');
const AFIS = (n) => path.join(__dirname, 'afis', `${n}.png`);
const v = {};
const ekle = (ad, baslik, alt, sonAlt, cek, ek = {}) => { v[ad] = { baslik, alt, sonAlt, cek, ...ek }; };
const kaydir = async (s, l, sn = 1.8) => s.goster(l, sn);

// --- Başlangıç
ekle('giris', 'Panele gir', 'forestcluburla.com/yonetim', 'Sonra 6 haneli kodu yaz; panel açılır.', async (s) => {
  await s.yazi('E-postanı ve şifreni yaz'); await s.yaz(s.alan('E-posta'), 'pelin@ornek.com'); await s.yaz(s.f.locator('input[type=password]:visible').first(), '••••••••••');
  await s.yazi('“Beni 30 gün hatırla” işaretli kalsın'); await s.goster(s.f.getByText('Beni 30 gün hatırla').first(), 1.8);
  await s.yazi('“Giriş yap”a dokun'); await s.bas(s.dugme('Giriş yap'), { tikla: false, sonra: 0.5 });
}, { oturumlu: null });
ekle('giris-kod', '6 haneli kod', 'Telefonundaki doğrulama uygulamasından', 'Kod 30 günde bir sorulur.', async (s) => {
  await s.yazi('Doğrulama uygulamasını aç, Forest Club kodunu bul'); await s.dur(1.8);
  await s.yazi('6 haneli kodu buraya yaz'); await s.yaz(s.f.locator('input:visible').first(), '482913', { sonra: 1 });
  await s.yazi('Düğmeye dokun'); await s.bas(s.f.locator('button:visible').first(), { tikla: false, sonra: 0.5 });
}, { oturumlu: 'aal1' });
ekle('sifre', 'Şifremi unuttum', 'Yeni şifre belirleme', 'Mail gelmezse gereksiz (spam) klasörüne bak.', async (s) => {
  await s.yazi('“İlk girişim / şifremi unuttum”a dokun'); await s.bas(s.dugme('İlk girişim / şifremi unuttum'));
  await s.yazi('E-postanı yaz'); await s.yaz(s.alan('E-posta'), 'pelin@posta.test');
  await s.yazi('“Bağlantı gönder”e dokun'); await s.bas(s.dugme('Bağlantı gönder'), { sonra: 1.2 });
  await s.yazi('Maildeki bağlantıya bas, yeni şifreni yaz'); await s.dur(2.2);
}, { oturumlu: null });
ekle('tur', 'Panel turu', 'Hangi iş nerede?', 'Kaybolursan “Ana sayfa”ya dön.', async (s) => {
  for (const [ad, y] of [['Üyeler', 'Üyeler: kişi ara, profil aç'], ['Etkinlikler', 'Etkinlikler: ekle, düzelt, iptal et, yoklama al'], ['Planlama', 'Planlama: yapılacak işler'], ['Ürünler', 'Ürünler: satış, stok, sipariş'], ['Muhasebe', 'Muhasebe: gelir ve gider'],
    ['Envanter', 'Envanter: kulübün eşyaları'], ['E-postalar', 'E-postalar: giden maillerin metni'], ['Başvurular', 'Başvurular: dekont ve bilet onayı'], ['Formlar', 'Formlar: anket ve başvuru formu'], ['İletişim', 'İletişim: üyelere mail, site duyurusu']]) {
    await s.yazi(y); await s.bas(s.dugme(ad), { sonra: 0.9 }); }
});

// --- Üyeler
ekle('uye-bul', 'Üye bul', 'Telefonu, bitiş günü, ödemeleri', '', async (s) => {
  await s.sekme('Üyeler'); await s.yazi('Adını yaz'); await s.yaz(s.alan('Üye ara'), 'Selin', { sonra: 0.8 });
  await s.yazi('Adına dokun, profili açılır'); await s.bas(s.f.locator('td:visible, div:visible').filter({ hasText: /^\s*Selin Demir\s*$/ }).first(), { sonra: 1 });
  await s.yazi('Üyelik bitişi, telefon ve ödemeler burada'); await kaydir(s, s.f.getByText('Üyelik bitişi').first(), 2.2);
});
ekle('elden-odeme', 'Elden ödeme gir', 'Aidatı nakit verdiyse', 'Üyelik 30 gün uzar, para nakit kasaya yazılır.', async (s) => {
  await s.yazi('Ana sayfada “Elden ödeme gir”e dokun'); await s.bas(s.dugme('Elden ödeme gir'));
  await s.yazi('Üyenin adını yaz'); const f = s.f.locator('form:visible').first(); await s.yaz(s.alan(/^Üye/), 'Zeynep Aydın', { sonra: 0.8 });
  await s.yazi('Tutarı ve tarihi kontrol et'); await kaydir(s, s.alan('Tutar (TL)'), 1.2); await kaydir(s, s.alan('Tarih'), 1.2);
  await s.yazi('“Kaydet”e dokun'); await s.bas(s.dugme('Kaydet'), { sonra: 2 }); void f;
});
ekle('kayit-sil', 'Yanlış gelir ya da gideri sil', 'Muhasebeye yanlış yazdıysan', 'Şimdi doğrusunu yeniden gir.', async (s) => {
  await s.sekme('Muhasebe'); await s.yazi('Yanlış kaydın yanındaki “Sil”e dokun');
  await s.bas(s.f.getByRole('button', { name: /^Sil: Kahve/ }).first(), { pencere: ['Kahve ve meyve · 1.200 TL silinsin mi? Geri alınamaz.'], sonra: 2.2 });
  await s.yazi('Doğrusunu “Gider ekle” ile gir'); await s.goster(s.dugme('Gider ekle'), 1.8);
});
ekle('uye-duzelt', 'Üyenin bilgilerini düzelt', 'Ad, telefon, e-posta, bitiş günü', 'Üyeye mail gitmez.', async (s) => {
  await s.sekme('Üyeler'); await s.yazi('Üyenin adına dokun'); await s.bas(s.f.locator('td:visible, div:visible').filter({ hasText: /^\s*Selin Demir\s*$/ }).first());
  await s.yazi('“Bilgileri düzelt”e dokun'); await s.bas(s.dugme('Bilgileri düzelt'));
  await s.yazi('Yanlış olanı düzelt'); await s.yaz(s.alan('Ad soyad'), 'Selin Demirel', { sonra: 0.8 });
  await s.yazi('Bitiş günü de buradan değişir'); await s.tarih(s.alan('Üyelik bitiş günü'), s.gun(20));
  await s.yazi('“Değişikliği kaydet”e dokun'); await s.bas(s.dugme('Değişikliği kaydet'), { sonra: 2.2 });
});
ekle('uye-not', 'Üyeye not yaz', 'Üye bu notu görmez', 'Not kendiliğinden kaydolur.', async (s) => {
  await s.sekme('Üyeler'); await s.yazi('Üyenin adına dokun'); await s.bas(s.f.locator('td:visible, div:visible').filter({ hasText: /^\s*Selin Demir\s*$/ }).first());
  await s.yazi('“Yönetici notu”na yaz'); await s.yaz(s.alan('Yönetici notu'), 'Seramik atölyesinde yardım etmek istiyor.', { sonra: 2 });
});
ekle('muaf', 'Aidattan muaf yap', 'Yönetim ekibi için', 'Kaldırınca bugünden 30 gün verilir.', async (s) => {
  await s.sekme('Üyeler'); await s.yazi('Doğru kişinin adına dokun'); await s.bas(s.f.locator('td:visible, div:visible').filter({ hasText: /^\s*Selin Demir\s*$/ }).first());
  await s.yazi('Adını ve e-postasını kontrol et'); await kaydir(s, s.f.getByText('selin@ornek.com').first(), 1.8);
  await s.yazi('“Aidattan muaf”ı işaretle'); await s.bas(s.alan('Aidattan muaf'), { sonra: 2 });
});
ekle('uye-liste', 'Üye listesini indir', 'Excel’de açılır', 'Listede kişisel bilgi var; kimseyle paylaşma.', async (s) => {
  await s.sekme('Üyeler'); await s.yazi('Aktif ya da pasif üyeleri süz'); await s.bas(s.dugme(/^\s*Pasif/)); await s.yazi('“Listeyi indir (CSV)”ye dokun'); await s.bas(s.dugme('Listeyi indir (CSV)'), { sonra: 1.4 });
});
ekle('kvkk', 'Verilerimi silin diyen üye', 'KVKK talebi · yasal süre 30 gün', 'Silme geri alınamaz.', async (s) => {
  await s.sekme('Üyeler'); await s.yazi('Aşağıda “Veri talepleri”ne in'); await kaydir(s, s.f.getByText('Veri talepleri (KVKK)').first(), 1.5);
  await s.yazi('Kopyasını istiyorsa “Kopyasını indir”'); await kaydir(s, s.dugme('Kopyasını indir'), 1.6);
  await s.yazi('Silinmesini istiyorsa “Verilerini sil”'); await s.bas(s.dugme('Verilerini sil'), { tikla: false, pencere: ['Can Öztürk anonimleştirilecek. Bu işlem geri alınamaz. Devam edilsin mi?'], sonra: 0.6 });
});

// --- Etkinlikler
ekle('etkinlik-ekle', 'Yeni etkinlik', 'Sitede ve üye panelinde hemen görünür', 'Üyelere haber için “Üyelere duyuru”yu kullan.', async (s) => {
  await s.sekme('Etkinlikler'); await s.yazi('“Yeni etkinlik”e dokun'); await s.bas(s.dugme('Yeni etkinlik'));
  await s.yazi('Tarih, saat ve türü seç'); await s.tarih(s.alan(/^Tarih/), s.gun(18)); await s.yaz(s.alan('Saat'), '10.00'); await s.sec(s.alan(/^Tür/), 'yoga');
  await s.yazi('Adını ve açıklamasını yaz'); await s.yaz(s.alan('Etkinlik adı'), 'Sabah Yogası'); await s.yaz(s.alan('Kim ile'), 'Derya'); await s.yaz(s.alan('Açıklama'), 'Güne ağaçların altında başlıyoruz.');
  await s.yazi('Kaç kişilik, bilet kaç TL?'); await s.yaz(s.alan('Kontenjan (kişi)'), '15'); await s.yaz(s.alan('Bilet fiyatı'), '1000');
  await s.yazi('Üyelere ücretsiz mi, indirimli mi?'); await s.sec(s.alan(/^Üyelere/), 'ucretsiz');
  await s.yazi('Afişi ekle'); await s.dosya(s.alan(/Afiş/), AFIS(3));
  await s.yazi('“Etkinliği kaydet”e dokun'); await s.bas(s.dugme('Etkinliği kaydet'), { sonra: 2.2 });
});
ekle('etkinlik-duzelt', 'Etkinliği düzelt', 'Ad, tarih, saat, fiyat, açıklama', 'Sitede de değişir. Kimseye mail gitmez.', async (s) => {
  await s.sekme('Etkinlikler'); await s.yazi('Etkinliğin kartında “Düzenle”ye dokun'); await s.bas(s.dugme('Düzenle', 0, s.kart('Tai Chi', 'Düzenle')));
  await s.yazi('Yanlış olanı düzelt'); await s.tarih(s.alan(/^Tarih/), s.gun(5)); await s.yaz(s.alan('Saat'), '11.00'); await s.yaz(s.alan('Etkinlik adı'), 'Tai Chi Sabahı');
  await s.yazi('“Etkinliği kaydet”e dokun'); await s.bas(s.dugme('Etkinliği kaydet'), { sonra: 2 });
});
ekle('afis', 'Afişi değiştir', 'Yanlış ya da eski afiş', 'En fazla 5 MB; JPG, PNG ya da WEBP.', async (s) => {
  await s.sekme('Etkinlikler'); await s.yazi('Etkinliğin kartında “Düzenle”ye dokun'); await s.bas(s.dugme('Düzenle', 0, s.kart('Tai Chi', 'Düzenle')));
  await s.yazi('“Afişi kaldır”a dokun'); await s.bas(s.dugme('Afişi kaldır')); await s.yazi('Telefonundan yeni afişi seç'); await s.dosya(s.alan(/Afiş/), AFIS(1));
  await s.yazi('“Etkinliği kaydet”e dokun'); await s.bas(s.dugme('Etkinliği kaydet'), { sonra: 1.8 });
});
ekle('kontenjan', 'Kontenjanı değiştir', 'Daha çok ya da az kişi', 'Bekleyen varsa sıradakine yer açılır.', async (s) => {
  await s.sekme('Etkinlikler'); await s.yazi('Kartta “Kontenjan” kutusunu bul'); const k = s.kart('Tai Chi', 'Düzenle'); await s.goster(s.alan('Kontenjan', 0, k), 1.2);
  await s.yazi('Yeni sayıyı yaz; kendiliğinden kaydolur'); await s.yaz(s.alan('Kontenjan', 0, k), '20', { sonra: 0.5 }); await s.bekle(1100); await s.dur(2);
});
const iptalAc = async (s) => { await s.sekme('Etkinlikler'); await s.yazi('Kartta “İptal / ertele”ye dokun'); await s.bas(s.dugme('İptal / ertele', 0, s.kart('Tai Chi', 'Düzenle'))); };
ekle('iptal', 'Etkinliği iptal et', 'Katılacaklara mail gider', 'Bilet parasının iadesi elle yapılır.', async (s) => {
  await iptalAc(s); await s.yazi('İptal seçeneğine dokun'); await s.bas(s.dugme(/iptal/i, 0, s.f.locator('*:visible').filter({ has: s.f.getByLabel('Neden') }).last()).or(s.f.locator('button:visible').filter({ hasText: /^\s*İptal( et)?\s*$/ })).first());
  await s.yazi('Nedenini seç'); await s.sec(s.alan('Neden'), { index: 0 });
  await s.yazi('Katılacaklara gidecek yazıyı oku, istersen değiştir'); await s.goster(s.alan('Duyuru metni'), 2.2);
  await s.yazi('“Duyur”a dokun'); await s.bas(s.dugme('Duyur'), { sonra: 2.2 });
});
ekle('ertele', 'Etkinliği ertele', 'Yeni tarih, katılacaklara mail', 'Kayıtlar yeni tarihe kendiliğinden taşınır.', async (s) => {
  await iptalAc(s); await s.yazi('“Ertele”yi seç'); await s.bas(s.f.locator('button:visible').filter({ hasText: /^\s*Ertele\s*$/ }).first());
  await s.yazi('Nedeni ve yeni tarihi seç'); await s.sec(s.alan('Neden'), { index: 0 }); await s.tarih(s.alan('Yeni tarih'), s.gun(11));
  await s.yazi('Gidecek yazıyı oku'); await s.goster(s.alan('Duyuru metni'), 2);
  await s.yazi('“Duyur”a dokun'); await s.bas(s.dugme('Duyur'), { sonra: 2.2 });
});
ekle('iptal-geri', 'İptali geri al', 'Yanlışlıkla iptal ettiysen', 'Etkinlik sitede yine görünür. Mail gitmez.', async (s) => {
  const e = s.t.etkinlikler.find((x) => x.id === 11); e.durum = 'iptal'; await s.f.locator('html').evaluate((h) => h.ownerDocument.defaultView.location.reload()); await s.bekle(1500); await s.f.getByText('Üyelik ödemeleri').first().waitFor();
  await s.sekme('Etkinlikler'); await s.yazi('İptal edilen etkinlikte “İptal / ertele”ye dokun'); await s.bas(s.dugme('İptal / ertele', 0, s.kart('Tai Chi', 'Düzenle')));
  await s.yazi('“İptali geri al”a dokun'); await s.bas(s.dugme('İptali geri al'), { sonra: 2.2 });
});
ekle('etkinlik-sil', 'Etkinliği sessizce sil', 'Yanlışlıkla açtıysan', 'Bilet satıldıysa silinmez; “İptal / ertele” kullan.', async (s) => {
  await s.sekme('Etkinlikler'); await s.yazi('Kartta “Sil”e dokun'); await s.bas(s.dugme('Sil', 0, s.kart('Seramik', 'Düzenle')));
  await s.yazi('Uyarıyı oku'); await s.goster(s.dugme('Evet, sil'), 1.6); await s.yazi('“Evet, sil”e dokun'); await s.bas(s.dugme('Evet, sil'), { sonra: 2 });
});
ekle('yoklama', 'Kim gelecek, kim geldi?', 'Katılımcı listesi ve yoklama', 'Telefona dokununca arar.', async (s) => {
  await s.sekme('Etkinlikler'); await s.yazi('“Katılımcılar · yoklama”ya dokun'); await s.bas(s.dugme('Katılımcılar · yoklama', 0, s.kart('Breakfast', 'Düzenle')));
  await s.yazi('Gelen kişinin yanındaki düğmeye dokun'); await s.bas(s.f.locator('button:visible').filter({ hasText: /^\s*(Geldi|Gelmedi|Yoklama|Geldi işaretle|İşaretle)/ }).first(), { sonra: 1.6 });
  await s.yazi('Bilet ve tanışma ile gelenler aşağıda'); await kaydir(s, s.f.getByText('Tanışma rezervasyonları').first(), 1.8);
});
ekle('karekod', 'Kapıda karekod okut', 'Üye, bilet ve tanışma kodu', 'Kamera açılmazsa kodu elle yaz.', async (s) => {
  await s.sekme('Etkinlikler'); await s.yazi('“Katılımcılar · yoklama”ya dokun'); await s.bas(s.dugme('Katılımcılar · yoklama', 0, s.kart('Breakfast', 'Düzenle')));
  await s.yazi('Kamerayı aç ve karekodu göster'); await s.goster(s.f.locator('button:visible').filter({ hasText: /[Kk]amera/ }).first(), 1.8);
  await s.yazi('Okumazsa kodu yaz, “Kontrol et”e dokun'); await s.yaz(s.alan('Karekod okut'), 'FC-U-0007'); await s.bas(s.dugme('Kontrol et'), { sonra: 1 });
  await s.yazi('Adını kontrol et, “Girişi onayla”'); await s.bas(s.dugme('Girişi onayla'), { sonra: 2 });
});
ekle('paylas', 'Etkinliği paylaş', 'WhatsApp ve Instagram için bağlantı', 'Mesaj kutusuna basılı tut › Yapıştır.', async (s) => {
  await s.sekme('Etkinlikler'); await s.yazi('Kartta “Paylaşım bağlantısı”na dokun'); await s.bas(s.dugme('Paylaşım bağlantısı', 0, s.kart('Breakfast', 'Düzenle')), { sonra: 1.4 });
  await s.yazi('Kopyalandı; WhatsApp’a yapıştır'); await s.dur(1.6);
});
ekle('min-kisi', 'Yeterli kişi yok uyarısı', 'Etkinliğe 24 saatten az kala', 'Devam et dersen kimseye mail gitmez.', async (s) => {
  const e = s.t.etkinlikler.find((x) => x.id === 10); Object.assign(e, { min_kisi: 20, tarih: s.gun(1), saat: '00.30' }); await s.f.locator('html').evaluate((h) => h.ownerDocument.defaultView.location.reload()); await s.bekle(1500); await s.f.getByText('Üyelik ödemeleri').first().waitFor();
  await s.yazi('Ana sayfada bu uyarı çıkar'); await s.goster(s.f.getByText('Onayınızı bekliyor').first(), 1.8);
  await s.yazi('Yapmayacaksan “İptal et” ya da “Ertele”'); await s.goster(s.dugme('Ertele'), 1.8); await s.yazi('Yine de yapacaksan “Devam et”'); await s.bas(s.dugme('Devam et'), { sonra: 1.5 });
});
ekle('toplu-csv', 'Bütün ayı tek dosyayla ekle', 'Excel’den kaydedilen CSV', 'Hatalı satırlar eklenmez; nedeni yazar.', async (s) => {
  await s.sekme('Etkinlikler'); await s.yazi('“Aylık dosya yükle (CSV)”ye dokun, dosyayı seç'); await s.dosya(s.f.locator('input[type=file]').first(), path.join(__dirname, 'ornek.csv'), s.f.getByText('Aylık dosya yükle (CSV)').first());
  await s.yazi('Satırları kontrol et'); await kaydir(s, s.f.getByText('Sabah Yogası').first(), 1.8); await s.yazi('Ekle düğmesine dokun'); await s.bas(s.f.locator('button:visible').filter({ hasText: /ekle/i }).filter({ hasNotText: /Yeni|Kodu|Numara/ }).first(), { sonra: 2 });
});
ekle('aylik-rozet', 'Aylık program rozeti', 'Sitedeki yuvarlak rozet', 'Sitede bir sonraki açılışta görünür.', async (s) => {
  await s.sekme('Etkinlikler'); await s.yazi('“Aylık duyuru”da “Düzenle”ye dokun'); await s.bas(s.dugme('Düzenle')); await s.yazi('Ayı seç'); await s.sec(s.f.getByRole('combobox', { name: 'Ay', exact: true }), { index: 0 });
  await s.yazi('Tıklayınca “Resim” açılsın'); await s.sec(s.alan('Tıklayınca'), 'resim'); await s.yazi('Program afişini seç'); await s.dosya(s.f.locator('input[type=file][multiple]').first(), AFIS(3), s.f.locator('label:visible').filter({ has: s.f.locator('input[type=file][multiple]') }).first());
  await s.yazi('“Kaydet”e dokun'); await s.bas(s.dugme('Kaydet'), { sonra: 1.8 });
});
ekle('puanlar', 'Puanlar ve yorumlar', 'Etkinlik sonrası anket', '', async (s) => {
  await s.sekme('Etkinlikler'); await s.yazi('En alttaki “Geçmiş etkinlikler”e in'); await kaydir(s, s.f.getByText('Geçmiş etkinlikler').first(), 1.4);
  await s.yazi('“Puanlar ve yorumlar”a dokun'); await s.bas(s.f.locator('summary:visible').filter({ hasText: 'Puanlar' }).first(), { sonra: 2.6 });
});
ekle('tanisma', 'Tanışma kartları', 'Yeni bastırılan kart numaraları', 'Yalnız eklediğin numaralar kabul edilir.', async (s) => {
  await s.sekme('Etkinlikler'); await s.yazi('“Tanışma kartı numaraları”na in, yeni numaraları yaz'); await s.yaz(s.alan('Yeni numaralar'), '301, 302, 303'); await s.yazi('“Numaraları ekle”ye dokun'); await s.bas(s.dugme('Numaraları ekle'), { sonra: 2 });
});
ekle('kod-ekle', 'İndirim kodu ekle', 'Yüzde ya da TL', 'Kodu yazan kişinin sepetinden düşer.', async (s) => {
  await s.sekme('Etkinlikler'); await s.yazi('“İndirim kodları”na in, kodu yaz'); await s.yaz(s.f.getByPlaceholder('FOREST20'), 'YILBASI25');
  await s.yazi('İndirimi yaz'); await s.yaz(s.alan('İndirim (%)'), '25'); await s.yazi('Son günü seç (unutma!)'); await s.tarih(s.alan('Son gün'), s.gun(9));
  await s.yazi('En çok kaç kez kullanılsın?'); await s.yaz(s.alan('En çok kaç kez'), '30'); await s.yazi('“Kodu ekle”ye dokun'); await s.bas(s.dugme('Kodu ekle'), { sonra: 2 });
});
ekle('kod-duzelt', 'İndirim kodunu düzelt', 'Son gün, oran, kullanım sayısı', 'Kaç kez kullanıldığı değişmez.', async (s) => {
  await s.sekme('Etkinlikler'); await s.yazi('Kodun yanında “Düzelt”e dokun'); await s.bas(s.dugme('Düzelt')); await s.yazi('Son günü ya da oranı değiştir'); await s.tarih(s.alan('Son gün'), s.gun(9));
  await s.yazi('“Değişikliği kaydet”e dokun'); await s.bas(s.dugme('Değişikliği kaydet'), { sonra: 1.6 }); await s.yazi('Kodu durdurmak için “Kapat”'); await s.goster(s.f.locator('.fc-kodlar button:visible').filter({ hasText: /^\s*Kapat\s*$/ }).first(), 1.8);
});

// --- Başvurular
const bolum = async (s, ad) => { await s.sekme('Başvurular'); await s.yazi(`“${ad}” başlığına dokun`); await s.bas(s.dugme(new RegExp(`^\\s*${ad}`))); };
ekle('dekont-onayla', 'Dekontu onayla', 'Havaleyle aidat ödeyen üye', 'Üyelik 30 gün uzar, bankaya gelir yazılır.', async (s) => {
  await bolum(s, 'Onay bekleyen dekontlar'); await s.yazi('Önce “Dekontu aç”; tutarı bankadan kontrol et'); await s.goster(s.dugme('Dekontu aç', 1), 2);
  await s.yazi('Para geldiyse “Onayla”ya dokun'); await s.bas(s.dugme('Onayla', 1), { sonra: 2.4 });
});
ekle('dekont-reddet', 'Dekontu reddet', 'Yanlış tutar ya da yanlış dekont', 'Yazdığın neden üyeye maille gider.', async (s) => {
  await bolum(s, 'Onay bekleyen dekontlar'); await s.yazi('“Reddet”e dokun, nedenini yaz'); await s.bas(s.dugme('Reddet', 1), { pencere: ['Mert Kaya için red gerekçesi (üyeye e-postayla gider):', 'Dekonttaki tutar eksik.', 3], sonra: 2 });
});
ekle('dekont-eslestir', 'Elden girilmiş ödeme', 'Üye sonradan dekont da yolladıysa', '“Onayla”ya basma; üyelik iki kez uzar.', async (s) => {
  await bolum(s, 'Onay bekleyen dekontlar'); await s.yazi('Bu uyarı varsa ödeme zaten girilmiş'); await s.goster(s.f.getByText('elden ödeme girilmiş').first(), 2.6);
  await s.yazi('“Elden girilenle eşleştir”e dokun'); await s.bas(s.dugme('Elden girilenle eşleştir'), { sonra: 2.4 });
});
ekle('bilet-onayla', 'Bilet havalesini onayla', 'Kartla ödenenler kendiliğinden onaylanır', 'Bilet kodları alıcıya maille gider.', async (s) => {
  await bolum(s, 'Bilet istekleri'); await s.yazi('“Dekontu aç”; para gelmiş mi bak'); await s.goster(s.dugme('Dekontu aç'), 1.8); await s.yazi('“Onayla”ya dokun'); await s.bas(s.dugme('Onayla'), { sonra: 2.2 });
});
ekle('gonullu', 'Gönüllüler ve Açık Çağrı', 'Başvuruları oku', '', async (s) => {
  await bolum(s, 'Gönüllüler'); await s.yazi('Aradıktan sonra düğmeye dokun'); await s.bas(s.dugme('İletişime geçildi'), { sonra: 1.4 });
  await s.yazi('Açık Çağrı başvuruları da burada'); await s.bas(s.dugme(/^\s*Açık Çağrı başvuruları/), { sonra: 2 });
});

// --- İletişim ve mailler
ekle('uye-duyuru', 'Üyelere mail gönder', 'Yeni etkinlik, haber, indirim', 'Mailler birkaç dakika içinde gider.', async (s) => {
  await s.sekme('İletişim'); await s.yazi('Kime gidecek?'); await s.bas(s.dugme('Aktif üyeler')); await s.yazi('Konuyu yaz'); await s.yaz(s.alan('Konu'), 'Bu hafta ormandayız 🌲');
  await s.yazi('Etkinliği seç; tarihi kendiliğinden eklenir'); await s.sec(s.alan('Etkinlik (isteğe bağlı)'), { index: 1 }); await s.yazi('Metni yaz'); await s.yaz(s.alan(/^Metin/), 'Bu hafta birlikte kahvaltı ediyoruz. Yerini ayırmayı unutma!');
  await s.yazi('Önce “Bana deneme gönder”'); await s.bas(s.dugme('Bana deneme gönder'), { sonra: 1.8 }); await s.yazi('Maili beğendiysen “Gönder…”'); await s.bas(s.dugme('Gönder…'), { sonra: 1.4 });
  await s.yazi('Kişi sayısını oku, onayla'); await s.bas(s.f.locator('button:visible').filter({ hasText: /^\s*Evet|kişiye gönder/i }).first(), { sonra: 2 });
});
ekle('site-duyuru', 'Sitenin üstüne duyuru', 'Bugünlük kısa haber', 'Gün bitince kendiliğinden kalkar.', async (s) => {
  await s.sekme('İletişim'); await s.yazi('Duyuruyu yaz'); await s.yaz(s.alan('Sitenin en üstündeki duyuru'), 'Bugünkü buluşma 11.00’de başlıyor.'); await s.yazi('“Duyuruyu yayınla”ya dokun'); await s.bas(s.dugme('Duyuruyu yayınla'), { sonra: 1.6 });
  await s.yazi('Erken kaldırmak için “Duyuruyu kaldır”'); await s.goster(s.dugme('Duyuruyu kaldır'), 1.6);
});
ekle('iletisim-bilgi', 'Kulüp bilgilerini değiştir', 'E-posta, Instagram, WhatsApp topluluğu', '', async (s) => {
  await s.sekme('İletişim'); await s.yazi('“Kulüp bilgileri”ne in'); await s.goster(s.alan('Instagram'), 1.2); await s.yazi('Bilgiyi yaz'); await s.yaz(s.alan('WhatsApp topluluğu'), 'https://chat.whatsapp.com/ornek'); await s.yazi('“Kaydet”e dokun'); await s.bas(s.dugme('Kaydet'), { sonra: 1.8 });
});
ekle('mail-metni', 'Mail metnini değiştir', 'Kendiliğinden giden mailler', '{ad} gibi parantezli yerleri silme.', async (s) => {
  await s.sekme('E-postalar'); await s.yazi('Değiştireceğin maile dokun'); await s.bas(s.dugme(/^\s*Etkinlik hatırlatması/)); await s.yazi('Konuyu ya da metni düzelt'); await s.yaz(s.alan('Konu'), 'Yarın görüşüyoruz: {etkinlik} 🌲');
  await s.yazi('“Kaydet”e dokun'); await s.bas(s.dugme('Kaydet'), { sonra: 1.2 }); await s.yazi('“Bana deneme maili gönder” ile bak'); await s.bas(s.dugme('Bana deneme maili gönder'), { sonra: 1.4 }); await s.yazi('Bozulduysa “İlk hâline döndür”'); await s.goster(s.dugme('İlk hâline döndür'), 1.8);
});
ekle('mail-gitti-mi', 'Mail gitti mi?', 'Gönderim geçmişi', 'Hata varsa önce e-posta adresini kontrol et.', async (s) => {
  await s.sekme('E-postalar'); await s.yazi('En alttaki “Gönderim geçmişi”ne in'); await kaydir(s, s.f.getByText('Gönderim geçmişi').first(), 1.4); await s.yazi('“Hata” yazıyorsa “Yeniden dene”ye dokun'); await s.bas(s.dugme('Yeniden dene'), { sonra: 2 });
});

// --- Para
ekle('gider', 'Gider ekle', 'Alışveriş, eğitmen, kira…', '', async (s) => {
  await s.sekme('Muhasebe'); await s.yazi('“Gider ekle”ye dokun'); await s.bas(s.dugme('Gider ekle')); await s.yazi('Tutarı yaz'); await s.yaz(s.alan('Tutar (TL)'), '1.250'); await s.yazi('Bankadan mı, nakit mi?'); await s.sec(s.alan(/^Kasa/), 'nakit');
  await s.yazi('Kategoriyi seç'); await s.sec(s.alan(/^Kategori/), { index: 0 }); await s.yazi('Hangi etkinlik içinse seç'); await s.bas(s.dugme('Etkinlik seç…')); await s.bas(s.f.locator('button:visible').filter({ hasText: /Orman Yogası/ }).first());
  await s.yazi('Kısa açıklama yaz'); await s.yaz(s.alan('Açıklama'), 'Meyve ve kahve'); await s.yazi('“Kaydet”e dokun'); await s.bas(s.dugme('Kaydet'), { sonra: 2 });
});
ekle('gelir', 'Gelir ekle', 'IBAN’a gelen destek, sponsor…', 'Aidat için bunu değil “Elden ödeme gir”i kullan.', async (s) => {
  await s.sekme('Muhasebe'); await s.yazi('“Gelir ekle”ye dokun'); await s.bas(s.dugme('Gelir ekle')); await s.yazi('Tutarı yaz'); await s.yaz(s.alan('Tutar (TL)'), '5.000'); await s.yazi('Kategoriyi seç'); await s.sec(s.alan(/^Kategori/), { index: 2 });
  await s.yazi('Kısa açıklama yaz'); await s.yaz(s.alan('Açıklama'), 'IBAN’a gelen destek'); await s.yazi('“Kaydet”e dokun'); await s.bas(s.dugme('Kaydet'), { sonra: 2 });
});
ekle('aktarim', 'Kasalar arası aktar', 'Bankadan nakit çektin ya da yatırdın', 'Gelir ya da gider sayılmaz.', async (s) => {
  await s.sekme('Muhasebe'); await s.yazi('“Kasalar arası aktar”a dokun'); await s.bas(s.dugme('Kasalar arası aktar')); await s.yazi('Tutarı yaz'); await s.yaz(s.alan('Tutar (TL)'), '2.000'); await s.yazi('Nereden, nereye?'); await s.goster(s.alan('Nereden'), 1.1); await s.goster(s.alan('Nereye'), 1.1);
  await s.yazi('“Kaydet”e dokun'); await s.bas(s.dugme('Kaydet'), { sonra: 2 });
});
ekle('fatura', 'Faturayı işaretle', 'e-Arşiv’de kestikten sonra', '', async (s) => {
  await s.sekme('Muhasebe'); await s.yazi('“Faturası kesilecek”e dokun'); await s.bas(s.dugme(/^\s*Faturası kesilecek/)); await s.yazi('“Bilgileri kopyala”, portala yapıştır'); await s.bas(s.dugme('Bilgileri kopyala'), { sonra: 1 });
  await s.yazi('Kestikten sonra “Kesildi”, numarasını yaz'); await s.bas(s.dugme('Kesildi'), { pencere: ['Fatura numarası:', 'GIB2026000000001', 2.6], sonra: 2 });
});
ekle('etkinlik-maliyet', 'Etkinlik kaça mal oldu?', 'Gelir, gider, kişi başı', '', async (s) => {
  await s.sekme('Muhasebe'); await s.yazi('“Etkinlik maliyetleri”ne dokun'); await s.bas(s.dugme('Etkinlik maliyetleri')); await s.yazi('Her etkinliğin hesabı burada'); await kaydir(s, s.f.getByText('Kulübe maliyeti').first(), 2.2); await s.yazi('Ayın toplamı “Aylık özet”te'); await s.bas(s.dugme('Aylık özet'), { sonra: 2 });
});
ekle('kart-ac-kapa', 'Kartla ödemeyi aç / kapat', 'Shopier’de sorun olursa', 'Kapalıyken yalnız havale ile ödenir.', async (s) => {
  await s.sekme('Muhasebe'); await s.yazi('“Kartla ödeme açık” kutusuna dokun'); await s.bas(s.alan('Kartla ödeme açık'), { sonra: 1.6 }); await s.yazi('Düzelince yeniden aç'); await s.bas(s.alan('Kartla ödeme açık'), { sonra: 1.4 });
});

// --- Envanter ve ürünler
ekle('envanter-ekle', 'Envantere eşya ekle', 'Aldığın ya da sana verilen eşya', '', async (s) => {
  await s.sekme('Envanter'); await s.yazi('“Envanter girişi”ne dokun'); await s.bas(s.dugme('Envanter girişi')); await s.yazi('Ne aldın, kaç tane?'); await s.yaz(s.alan(/^Ne\?/), 'Battaniye'); await s.yaz(s.alan(/^Miktar/), '8'); await s.yazi('Nerede duruyor, kaça aldın?'); await s.yaz(s.alan('Nerede duruyor'), 'Depo'); await s.yaz(s.alan('Ödenen tutar'), '3.200');
  await s.yazi('Bu kutu işaretliyse gider de yazılır'); await s.goster(s.f.getByText('Muhasebeye gider olarak da yaz').first(), 1.8); await s.yazi('Kaydet'); await s.bas(s.f.locator('form button:visible').filter({ hasText: /ekle|kaydet/i }).last(), { sonra: 2 });
});
ekle('envanter-duzelt', 'Envanteri düzelt', 'Sayı yanlış, eşya kırıldı', '', async (s) => {
  await s.sekme('Envanter'); await s.yazi('Sayıyı − ve + ile değiştir'); await s.bas(s.f.getByLabel('Yoga matı miktarını azalt'), { sonra: 1 }); await s.yazi('Adı, yeri yanlışsa “Düzenle”'); await s.goster(s.f.getByLabel('Yoga matı: düzenle'), 1.5);
  await s.yazi('Kırıldıysa “Hasarlı / kullanılamaz”'); await s.bas(s.f.getByLabel('Yoga matı: hasarlı / kullanılamaz düş')); await s.yazi('Kaç tane, neden?'); await s.yaz(s.alan('Kaç tane'), '2'); await s.yazi('“Envanterden düş”e dokun'); await s.bas(s.dugme('Envanterden düş'), { sonra: 2 });
});
ekle('urun-ekle', 'Satılacak ürün ekle', 'Yelpaze, bardak, tişört…', 'Şimdi stok gir ve etkinliğe bağla.', async (s) => {
  await s.sekme('Ürünler'); await s.yazi('Adını ve fiyatını yaz'); await s.yaz(s.alan('Ürün adı'), 'Seramik bardak'); await s.yaz(s.alan('Fiyat (TL)'), '750'); await s.yazi('Fotoğrafını seç'); await s.dosya(s.alan(/^Fotoğraf/), AFIS(2)); await s.yazi('“Ürünü ekle”ye dokun'); await s.bas(s.dugme('Ürünü ekle'), { sonra: 2 });
});
ekle('stok', 'Stok ekle', 'Yeni ürün geldi', 'Satılınca stok kendiliğinden düşer.', async (s) => {
  await s.sekme('Ürünler'); await s.yazi('Ürünün altına adedi yaz'); await s.yaz(s.f.getByPlaceholder('Adet', { exact: true }).first(), '10'); await s.yazi('Kaça aldın? (boş kalabilir)'); await s.yaz(s.f.getByPlaceholder(/Maliyet/).first(), '4000'); await s.yazi('“Stok ekle”ye dokun'); await s.bas(s.dugme('Stok ekle'), { sonra: 2.4 });
});
ekle('urun-etkinlik', 'Ürünü etkinlikte sat', '1 saat önce açılır, 5 saat sonra kapanır', 'Ürün etkinliğin kendi sayfasında görünür.', async (s) => {
  await s.sekme('Etkinlikler'); await s.yazi('Etkinlikte “Düzenle”ye dokun'); await s.bas(s.dugme('Düzenle', 0, s.kart('Breakfast', 'Düzenle'))); await s.yazi('Satılacak ürünü işaretle'); await s.bas(s.alan(/Yelpaze/)); await s.yazi('“Etkinliği kaydet”e dokun'); await s.bas(s.dugme('Etkinliği kaydet'), { sonra: 1.8 });
});
ekle('siparis', 'Ürün siparişini teslim et', 'Alıcı kodunu gösterir: U-21', 'Muhasebeye kendiliğinden yazılır.', async (s) => {
  await s.sekme('Ürünler'); await s.yazi('“Siparişler”de kodu bul'); await kaydir(s, s.f.getByText(/U-21/).first(), 1.6); await s.yazi('Parayı alınca “Ödendi”ye dokun'); await s.bas(s.dugme('Ödendi'), { sonra: 2.4 });
});

// --- Planlama ve formlar
ekle('is-ekle', 'Yapılacak iş ekle', 'Kim yapacak, ne zamana?', 'Sabah 09.00’da sorumlusuna mail gider.', async (s) => {
  await s.sekme('Planlama'); await s.yazi('“+ Yeni iş”e dokun'); await s.bas(s.dugme('+ Yeni iş')); await s.yazi('İşi yaz'); await s.yaz(s.f.locator('.pl-f-baslik'), 'Çiçekleri al'); await s.yazi('Kim yapacak?'); await s.sec(s.alan(/^Sorumlu/), { label: 'Ezgi' }); await s.yazi('Son günü seç'); await s.tarih(s.alan('Son tarih'), s.gun(2)); await s.yazi('“Kaydet”e dokun'); await s.bas(s.dugme('Kaydet'), { sonra: 1.5 });
  await s.yazi('Bitince kutucuğu işaretle'); await s.bas(s.f.locator('#fc-planlama input[type=checkbox]:visible').first(), { sonra: 1.8 });
});
ekle('hazir-liste', 'Hazır iş listesi', 'Etkinliğin bütün işleri tek dokunuşla', 'Aynı iş iki kez eklenmez.', async (s) => {
  await s.sekme('Planlama'); await s.yazi('Etkinliğin yanında hazır listeyi seç'); await s.sec(s.f.locator('#fc-planlama select:visible').filter({ hasText: 'Hazır liste seç' }).last(), 'Atölye'); await s.yazi('“Ekle”ye dokun'); await s.bas(s.f.locator('#fc-planlama button:visible').filter({ hasText: /^\s*Ekle\s*$/ }).last(), { sonra: 2 });
});
ekle('form-yap', 'Form hazırla', 'Anket, başvuru, soru', '“Aç”a basmadan kimse dolduramaz.', async (s) => {
  await s.sekme('Formlar'); await s.yazi('“Yeni form”a dokun'); await s.bas(s.dugme('Yeni form')); await s.yazi('Başlığı yaz'); await s.yaz(s.alan(/^Başlık/), 'Yaz kampı'); await s.yazi('Soruyu yaz'); await s.yaz(s.alan('Soru 1'), 'Hangi hafta gelirsin?'); await s.yazi('Cevap türünü seç'); await s.sec(s.alan(/^Tür/), 'tek');
  await s.yazi('Seçenekleri alt alta yaz'); await s.yaz(s.alan('Seçenekler'), 'Temmuz\nAğustos'); await s.yazi('“Formu kaydet”e dokun'); await s.bas(s.dugme('Formu kaydet'), { sonra: 1.2 }); await s.yazi('“Aç”a dokun'); await s.bas(s.dugme('Aç'), { sonra: 1.2 }); await s.yazi('“Bağlantıyı kopyala”, gönder'); await s.bas(s.dugme('Bağlantıyı kopyala'), { sonra: 1.4 });
});
ekle('form-cevap', 'Form cevaplarını gör', 'Listeyi Excel’e indir', '', async (s) => {
  await s.sekme('Formlar'); await s.yazi('Formda “Cevaplar”a dokun'); await s.bas(s.dugme('Cevaplar')); await kaydir(s, s.f.getByText('3 cevap').last(), 1.6); await s.yazi('Excel için “CSV indir”'); await s.bas(s.dugme('CSV indir'), { sonra: 1.2 });
});

// --- Düğün
ekle('dugun-davet', 'Düğün davet bağlantısı', 'Çift formu kendi doldurur', 'Doldurunca “Talepler”e düşer.', async (s) => {
  await s.sekme('Düğün'); await s.bekle(1500); await s.yazi('Davet formunu aç'); await s.bas(s.f.locator('#fc-dugun button:visible').filter({ hasText: /bağlantı|davet/i }).first()); await s.yazi('Çiftin adını yaz'); await s.yaz(s.alan('Çiftin adı'), 'Ada & Can'); await s.yazi('“Bağlantı oluştur”a dokun'); await s.bas(s.dugme('Bağlantı oluştur'), { sonra: 2 });
});
ekle('hediye', 'Hediye et nasıl çalışıyor?', 'Bilet veya 30 günlük üyelik', 'Ödeme onaylanınca davetiye e-postayla gider.', async (s) => {
  await s.f.locator('[name=alici]').waitFor({ timeout: 15000 });
  await s.yazi('Bilet ya da 1 aylık üyelik seç'); await s.goster(s.f.locator('label').filter({ hasText: '1 aylık üyelik' }).first(), 2.2);
  await s.yazi('Alıcının adını ve e-postasını yaz'); await s.yaz(s.f.locator('[name=alici]'), 'Ada'); await s.yaz(s.f.locator('[name=alici_eposta]'), 'ada@posta.test');
  await s.yazi('Davetiyeye not ekle'); await s.yaz(s.f.locator('[name=not]'), 'Doğada birlikte nice güzel günlere!');
  await s.yazi('Kendi bilgilerini yaz'); await s.yaz(s.f.locator('[name=ad]'), 'Deniz'); await s.yaz(s.f.locator('[name=eposta]'), 'deniz@posta.test');
  await s.yaz(s.f.locator('[name=tel]'), '0532 000 00 00');
  await s.yazi('Kart ya da havale seç; toplamı kontrol et'); await s.goster(s.f.locator('.tutar'), 2.8);
  await s.yazi('Onayla ve ödeme adımına geç'); await s.goster(s.f.locator('.dugme'), 2);
}, { oturumlu: null, yol: '/hediye/?tur=uyelik' });
module.exports = v;
