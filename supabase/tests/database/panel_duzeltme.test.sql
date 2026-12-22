-- Panelden düzeltme (pgTAP, 22.12.2026): muhasebe kaydı silme, elden ödeme / dekont onayı geri alma, üye bilgisi düzeltme
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(27);

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-0000000000f1', 'yon-pd@test.invalid'),
  ('00000000-0000-4000-8000-0000000000f2', 'uye-pd@test.invalid');
insert into yoneticiler (user_id, ad) values ('00000000-0000-4000-8000-0000000000f1', 'PD Yönetici');
insert into uyeler (kod, ad, eposta, user_id, durum) values
  ('FC-T-9501', 'Yanlış Adlı', 'uye-pd@test.invalid', '00000000-0000-4000-8000-0000000000f2', 'basvuru'),
  ('FC-T-9502', 'Başka Üye', 'baska-pd@test.invalid', null, 'basvuru');
insert into muhasebe_hareketleri (tarih, tur, tutar, kasa, kategori, aciklama, belge, otomatik, odeme) values
  (istanbul_bugun(), 'gider', 50, 'nakit', 'İkram', 'PD elle', 'fiş', false, null),
  (istanbul_bugun(), 'gelir', 60, 'banka', 'Aidat', 'PD kart', 'shopier:pd', true, 'kart'),
  (istanbul_bugun(), 'gider', 70, 'nakit', 'Düğün', 'PD düğün', null, true, null),
  (istanbul_bugun(), 'gider', 80, 'nakit', 'Demirbaş', 'PD envanter', null, true, null);
insert into dekontlar (uye_id, eposta, ad, odeme_tarihi, tutar, dosya, durum) values
  ((select id from uyeler where kod = 'FC-T-9502'), 'baska-pd@test.invalid', 'Başka Üye', istanbul_bugun(), 3000, 'yeni/test-pd-1', 'bekliyor');
create temp table t as select (select id from uyeler where kod = 'FC-T-9501') u1, (select id from uyeler where kod = 'FC-T-9502') u2,
  (select id from dekontlar where dosya = 'yeni/test-pd-1') d1;
grant select on t to authenticated;
create function pg_temp.ol(sub text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', sub, 'role', 'authenticated', 'aal', 'aal2')::text, true);
$$;
create function pg_temp.hid(a text) returns bigint language sql as $$ select max(id) from muhasebe_hareketleri where aciklama = a $$;

set local role authenticated;
select pg_temp.ol('00000000-0000-4000-8000-0000000000f2');
select throws_ok($$ select hareket_sil(1) $$, 'Bu işlem yalnız yönetici içindir.', 'üye kayıt silemez');
select throws_ok($$ select uye_duzelt((select u1 from t), 'Yeni Ad') $$, 'Bu işlem yalnız yönetici içindir.', 'üye bilgi düzeltemez');

select pg_temp.ol('00000000-0000-4000-8000-0000000000f1');
select is(hareket_sil(pg_temp.hid('PD elle')) ->> 'tur', 'kayit', 'elle yazılan gider silinir');
select is(pg_temp.hid('PD elle'), null, 'gider gerçekten gitti');
select is(hareket_sil(pg_temp.hid('PD envanter')) ->> 'tur', 'kayit', 'envanter alımı gideri silinir');
select throws_ok($$ select hareket_sil(pg_temp.hid('PD kart')) $$, 'P0001', null, 'kart geliri silinmez');
select throws_ok($$ select hareket_sil(pg_temp.hid('PD düğün')) $$, 'P0001', null, 'düğün gideri silinmez');

-- Elden: iki ödeme, biri geri alınır, sonra diğeri
select elden_odeme((select u1 from t), 3000, istanbul_bugun());
select elden_odeme((select u1 from t), 3000, istanbul_bugun());
select is(hareket_sil(pg_temp.hid('Aidat · Yanlış Adlı')) ->> 'bitis', (istanbul_bugun() + 30)::text, 'ikinci ödeme silinince 30 gün geri');
select is((select count(*) from odemeler where uye_id = (select u1 from t))::int, 1, 'ödeme satırı da silindi');
select is((select durum::text from uyeler where id = (select u1 from t)), 'aktif', 'üye hâlâ aktif');

-- Faturası kesilmiş kayıt
update muhasebe_hareketleri set fatura_durum = 'kesildi' where id = pg_temp.hid('Aidat · Yanlış Adlı');
select throws_ok($$ select hareket_sil(pg_temp.hid('Aidat · Yanlış Adlı')) $$, 'P0001', null, 'faturası kesilmiş kayıt silinmez');
update muhasebe_hareketleri set fatura_durum = null where id = pg_temp.hid('Aidat · Yanlış Adlı');

-- Üye bilgisi
select is(uye_duzelt((select u1 from t), 'Doğru  Adlı', '0532 000 00 00', 'YENI-pd@test.invalid', istanbul_bugun() + 12) ->> 'eposta', 'yeni-pd@test.invalid', 'bilgiler düzeldi');
select is((select ad || '/' || tel || '/' || (bitis - istanbul_bugun()) from uyeler where id = (select u1 from t)), 'Doğru Adlı/0532 000 00 00/12', 'ad, telefon, bitiş yazıldı');
select is((select user_id from uyeler where id = (select u1 from t)), null, 'eski hesabın bağı kalktı');
select isnt(pg_temp.hid('Aidat · Doğru Adlı'), null, 'muhasebe açıklaması yeni adla');
select uye_duzelt((select u1 from t), p_bitis => istanbul_bugun() - 1);
select is((select durum::text || '/' || ad from uyeler where id = (select u1 from t)), 'doldu/Doğru Adlı', 'geçmiş bitiş üyeliği doldurur, boş alan değişmez');
select throws_ok($$ select uye_duzelt((select u1 from t), p_eposta => 'baska-pd@test.invalid') $$, 'Bu e-posta başka bir üyede kayıtlı.', 'başkasının e-postası yazılamaz');
select throws_ok($$ select uye_duzelt((select u1 from t), 'http://kotu.example') $$, 'Adı ve soyadı yazın.', 'adda bağlantı olmaz');
select throws_ok($$ select uye_duzelt((select u2 from t), p_bitis => istanbul_bugun() + 5) $$, 'P0001', null, 'ödemesi olmayana bitiş yazılamaz');
select throws_ok($$ select uye_duzelt((select u1 from t), p_bitis => istanbul_bugun() + 900) $$, 'Bitiş gününü kontrol edin.', 'çok ileri gün reddedilir');

-- Dekont onayı geri alınır: tek ödemesi olan üye başvuru durumuna döner, dekont yeniden bekler
select dekont_karar((select d1 from t), true);
select is((select durum::text from uyeler where id = (select u2 from t)), 'aktif', 'dekont onayıyla aktif');
select is(hareket_sil(pg_temp.hid('Aidat · Başka Üye')) ->> 'tur', 'dekont', 'dekont geliri silinir');
select is((select durum::text || '/' || coalesce(bitis::text, 'yok') from uyeler where id = (select u2 from t)), 'basvuru/yok', 'tek ödeme silinince başvuruya döner');
select is((select durum::text from dekontlar where id = (select d1 from t)), 'bekliyor', 'dekont yeniden bekliyor');
select is(dekont_karar((select d1 from t), true) ->> 'durum', 'onaylandi', 'dekont yeniden onaylanabilir');

-- KVKK silmesi eski adı ve e-postayı da temizler
select uye_anonimlestir((select u1 from t));
reset role;
select is((select count(*) from denetim_kaydi where degisen::text like '%Yanlış Adlı%' or degisen::text like '%uye-pd@test.invalid%')::int, 0, 'eski kimlik denetim kaydında kalmadı');
select is((select count(*) from denetim_kaydi where degisen::text like '%Doğru Adlı%')::int, 0, 'yeni kimlik de kalmadı');

select * from finish();
rollback;
