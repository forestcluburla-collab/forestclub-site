-- Forest Club Urla · hediye bilet ve hediye üyelik (pgTAP)
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(31);
insert into auth.users (id, email) values ('00000000-0000-4000-8000-0000000000e1', 'hed-yon@test.invalid'), ('00000000-0000-4000-8000-0000000000e2', 'hed-uye@test.invalid');
insert into yoneticiler (user_id, ad) values ('00000000-0000-4000-8000-0000000000e1', 'Hediye Yönetici');
insert into uyeler (kod, ad, eposta, tel, user_id, baslangic, bitis, durum) values
  (yeni_uye_kodu(), 'Hediye Üye', 'hed-uye@test.invalid', '05321112233', '00000000-0000-4000-8000-0000000000e2', istanbul_bugun() - 5, istanbul_bugun() + 10, 'aktif');
insert into etkinlikler (tarih, saat, tur, ad, kontenjan, bilet_fiyati, uyelere, durum) values (istanbul_bugun() + 7, '10.00', 'yoga', 'Hediye Yoga', 5, 1000, 'yuzde50', 'yayinda');
create temp table t_k as select jsonb_build_array(jsonb_build_object('etkinlik', id, 'adet', 1)) as k, id from etkinlikler where ad = 'Hediye Yoga';

select ok(not has_function_privilege('anon', 'public.hediye_istegi_ac(text,text,text,text,jsonb,jsonb,text,text,text)', 'execute')
  and not has_function_privilege('authenticated', 'public.hediye_kullan(text,text,text,text,boolean,boolean,boolean,boolean)', 'execute')
  and not has_function_privilege('authenticated', 'public.bilet_onayla_(bigint,uuid)', 'execute'), 'yalnız service_role');
select throws_ok($$ select hediye_istegi_ac('bilet', 'Ali Veren', 'ali@test.invalid', '05320000000', (select k from t_k), '{"alici": ""}', 'yeni/1730000000000-hed00001', 'kart') $$, 'P0001', 'Hediye edeceğin kişinin adını yaz.', 'alıcı adı zorunlu');
select throws_ok($$ select hediye_istegi_ac('bilet', 'Ali Veren', 'ali@test.invalid', '05320000000', (select k from t_k), '{"alici": "Ayşe", "eposta": "ayse@test.invalid", "not": "bak kotu.com"}', 'yeni/1730000000000-hed00001', 'kart') $$, 'P0001', 'Notta bağlantı ya da e-posta olamaz.', 'notta bağlantı olmaz');
select throws_ok($$ select hediye_istegi_ac('bilet', 'Ali Veren', 'ali@test.invalid', '05320000000', (select k from t_k), '{"alici": "Ayşe", "eposta": "bozuk"}', 'yeni/1730000000000-hed00001', 'kart') $$, 'P0001', 'Hediye edeceğin kişinin e-postasını kontrol et.', 'bozuk e-posta');

select throws_ok($$ select hediye_istegi_ac('uyelik', 'Ali Veren', 'ali@test.invalid', '05320000000', '[]', '{"alici": "Ayşe"}', 'yeni/1730000000000-hed00001', 'kart') $$, 'P0001', 'Hediye edeceğin kişinin e-postasını yaz; davetiye ona gidecek.', 'e-posta zorunlu');

-- Bilet: kart
create temp table t_1 as select hediye_istegi_ac('bilet', 'Ali Veren', 'ali@test.invalid', '05320000000', (select k from t_k),
  '{"alici": "Hediye Üye", "eposta": "HED-UYE@test.invalid", "not": "İyi ki doğdun.Çiçek gibi bir yaş olsun", "tema": "dogumgunu"}', 'yeni/1730000000000-hed00001', 'kart') as r;
select is((select (r ->> 'tutar')::numeric from t_1), 1000::numeric, 'tam fiyat');
select is(bilet_kart_odendi((select (r ->> 'id')::bigint from t_1), 'SIP-HED-1', 1000) ->> 'durum', 'onaylandi', 'kart ödemesiyle kesinleşir');
select is((select ad from biletler where istek_id = (select (r ->> 'id')::bigint from t_1)), 'Hediye Üye', 'bilet alacak kişinin adına');
select is((select count(*) from eposta_kuyrugu where sablon = 'hediye_bilet' and alici = 'hed-uye@test.invalid')::int, 1, 'davetiye alacak kişiye');
select ok((select veri ->> 'mesaj' from eposta_kuyrugu where sablon = 'hediye_bilet' and alici = 'hed-uye@test.invalid') like '%İyi ki doğdun%', 'not davetiyede');
select is((select veri ->> 'baslik' from eposta_kuyrugu where sablon = 'hediye_bilet' and alici = 'hed-uye@test.invalid'), 'DOĞUM GÜNÜN KUTLU OLSUN', 'şablon başlığı davetiyede');
select ok((select veri::text from eposta_kuyrugu where sablon = 'hediye_gonderildi' and alici = 'ali@test.invalid') not like '%FC-B-%', 'alana bilgi gider, karekod gitmez');
select is((select count(*) from eposta_kuyrugu where sablon = 'bilet' and alici = 'ali@test.invalid')::int, 0, 'olağan bilet maili gitmez');
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-4000-8000-0000000000e2', 'role', 'authenticated')::text, true);
select is((select count(*) from uye_biletlerim())::int, 1, 'bilet alacak üyenin Randevularım''ında');

-- Bilet: aynı e-posta yazıldıysa davetiye o adrese, ikinci bilgi maili yok
create temp table t_2 as select hediye_istegi_ac('bilet', 'Ali Veren', 'ali@test.invalid', '05320000000', (select k from t_k), '{"alici": "Zeynep", "eposta": "ali@test.invalid"}', 'yeni/1730000000000-hed00002', 'kart') as r;
select is(bilet_kart_odendi((select (r ->> 'id')::bigint from t_2), 'SIP-HED-2', 1000) ->> 'durum', 'onaylandi', 'ikinci hediye');
select is((select veri ->> 'ad' from eposta_kuyrugu where sablon = 'hediye_bilet' and alici = 'ali@test.invalid'), 'Zeynep', 'aynı e-postaya davetiye gider');

-- Üyelik: havale + yönetici onayı
create temp table t_3 as select hediye_istegi_ac('uyelik', 'Ali Veren', 'ali@test.invalid', '05320000000', '[]', '{"alici": "Yeni Kişi", "eposta": "yeni-kisi@test.invalid"}', 'yeni/1730000000000-hed00003', 'havale') as r;
select is((select (r ->> 'tutar')::numeric from t_3), coalesce((ayar('aidat'))::numeric, 3000), 'üyelik tutarı aidat');
insert into storage.objects (bucket_id, name) values ('dekontlar', 'yeni/1730000000000-hed00003');
select is(bilet_kaydet((select (r ->> 'id')::bigint from t_3), 'ali@test.invalid'), 'tamam', 'dekont kaydı');
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-4000-8000-0000000000e1', 'role', 'authenticated', 'aal', 'aal2')::text, true);
select is(bilet_karar((select (r ->> 'id')::bigint from t_3), true) ->> 'durum', 'onaylandi', 'yönetici onayı');
create temp table t_kod as select kod from uyelik_hediyeleri where istek_id = (select (r ->> 'id')::bigint from t_3);
select ok((select kod ~ '^FC-H-[A-Z0-9]{12}$' from t_kod), 'hediye kodu üretildi');
select is((select count(*) from eposta_kuyrugu where sablon = 'hediye_uyelik' and alici = 'yeni-kisi@test.invalid')::int, 1, 'üyelik davetiyesi');
select is((select count(*) from muhasebe_hareketleri where belge = 'hediye:' || (select r ->> 'id' from t_3))::int, 1, 'gelir bir kez');
select throws_ok($$ select hediye_kullan('FC-H-YOKYOKYOKYOK', 'Yeni Kişi', 'yeni-kisi@test.invalid', '05330000000', true, true, true) $$, 'P0001', 'Bu hediye kodunu bulamadık; davetiyendeki kodu kontrol et.', 'yanlış kod');
select throws_ok(format($$ select hediye_kullan(%L, 'Yeni Kişi', 'yeni-kisi@test.invalid', '05330000000', true, true, false) $$, (select kod from t_kod)), 'P0001', 'Devam etmek için üç metni de onayla.', 'onaylar zorunlu');
select is(hediye_kullan((select lower(kod) from t_kod), 'Yeni Kişi', 'yeni-kisi@test.invalid', '05330000000', true, true, true) ->> 'durum', 'tamam', 'kod kullanıldı');
select results_eq($$ select durum::text, bitis from uyeler where eposta = 'yeni-kisi@test.invalid' $$, $$ select 'aktif'::text, istanbul_bugun() + 30 $$, 'üyelik 30 gün başladı');
select results_eq($$ select sablon from eposta_kuyrugu where alici = 'yeni-kisi@test.invalid' and sablon <> 'hediye_uyelik' $$, $$ values ('onay'::text) $$, 'yalnız hoş geldin maili, ödeme maili yok');
select throws_ok(format($$ select hediye_kullan(%L, 'Başka Kişi', 'baska@test.invalid', '05330000000', true, true, true) $$, (select kod from t_kod)), 'P0001', 'Bu hediye kodu daha önce kullanılmış.', 'kod bir kez');

-- Var olan üye: süre eklenir
insert into uyelik_hediyeleri (kod, istek_id, son_tarih) values ('FC-H-ABCDEFGHJKLM', (select (r ->> 'id')::bigint from t_1), istanbul_bugun() + 1);
select is(hediye_kullan('FC-H-ABCDEFGHJKLM', '', 'hed-uye@test.invalid', '', true, true, true) ->> 'durum', 'tamam', 'üye de kullanabilir');
select is((select bitis from uyeler where eposta = 'hed-uye@test.invalid'), istanbul_bugun() + 40, 'kalan günler kaybolmaz');

-- İptalde alacak kişiye de haber
select etkinlik_durum_degistir((select id from t_k), 'iptal', null, 'hava', 'iptal');
select is((select count(*) from eposta_kuyrugu where sablon = 'iptal' and alici in ('hed-uye@test.invalid', 'ali@test.invalid'))::int, 2, 'iptal haberi alana ve alacak kişiye');
select * from finish();
rollback;
