-- Yalnız yerel/geçici Supabase; işlem sonunda geri alınır.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(8);
select is((ayar('aidat'))::numeric, 4000::numeric, 'yeni aidat 4000');
update ayarlar set deger = 'true'::jsonb where anahtar = 'kart_odeme';
insert into uyeler (kod, ad, eposta, tel, durum)
values ('FC-U-9608','Aidat Test','aidat-4000@test.invalid','05321112233','basvuru');
insert into odeme_istekleri (uye_id,tutar)
select id, 3000 from uyeler where kod='FC-U-9608';
select is((odeme_istegi_ac((select id from uyeler where kod='FC-U-9608'))->>'tutar')::numeric, 4000::numeric,'yeni kart ödeme isteği');
select is((select count(*)::int from odeme_istekleri where uye_id=(select id from uyeler where kod='FC-U-9608') and tutar=3000),1,'eski ödeme isteği korunur');
insert into dekontlar (uye_id,eposta,ad,odeme_tarihi,dosya)
select id,eposta,ad,istanbul_bugun(),'yeni/aidat-4000-test' from uyeler where kod='FC-U-9608';
select is((select tutar from dekontlar where dosya='yeni/aidat-4000-test'),4000::numeric,'yeni havale dekontu');
select is((hediye_istegi_ac('uyelik','Test Veren','veren-4000@test.invalid','05321112233','[]','{"alici":"Test Alan","eposta":"alan-4000@test.invalid"}','yeni/aidat-hediye-4000','havale')->>'tutar')::numeric,4000::numeric,'hediye üyelik');
delete from ayarlar where anahtar = 'aidat';
select is((odeme_istegi_ac((select id from uyeler where kod='FC-U-9608'))->>'tutar')::numeric,4000::numeric,'aidat ayarı yoksa yeni kart varsayılanı');
insert into dekontlar (uye_id,eposta,ad,odeme_tarihi,dosya)
select id,eposta,ad,istanbul_bugun(),'yeni/aidat-4000-yedek' from uyeler where kod='FC-U-9608';
select is((select tutar from dekontlar where dosya='yeni/aidat-4000-yedek'),4000::numeric,'aidat ayarı yoksa dekont varsayılanı');
select is((hediye_istegi_ac('uyelik','Test Veren','veren-4000@test.invalid','05321112233','[]','{"alici":"Test Alan","eposta":"alan-4000@test.invalid"}','yeni/aidat-hediye-yedek','havale')->>'tutar')::numeric,4000::numeric,'aidat ayarı yoksa hediye varsayılanı');
select * from finish();
rollback;
