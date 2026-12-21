-- Forest Club Urla · dekont ↔ elden ödeme eşleştirme (pgTAP, 21.12.2026): üyelik ikinci kez uzamaz,
-- ödeme havaleye, muhasebe satırı bankaya geçer, dekont onaylanır; elden ödemesi olmayan dekontta hata; üye çalıştıramaz.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(9);

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-0000000000e1', 'yon-de@test.invalid'),
  ('00000000-0000-4000-8000-0000000000e2', 'uye-de@test.invalid');
insert into yoneticiler (user_id, ad) values ('00000000-0000-4000-8000-0000000000e1', 'DE Yönetici');
insert into uyeler (kod, ad, eposta, user_id, durum) values
  ('FC-T-9401', 'Eşleş Test', 'uye-de@test.invalid', '00000000-0000-4000-8000-0000000000e2', 'basvuru'),
  ('FC-T-9402', 'Eldensiz Test', 'eldensiz-de@test.invalid', null, 'basvuru');
create function pg_temp.ol(sub text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', sub, 'role', 'authenticated', 'aal', 'aal2')::text, true);
$$;
insert into dekontlar (uye_id, eposta, ad, odeme_tarihi, tutar, dosya, durum) values
  ((select id from uyeler where kod = 'FC-T-9401'), 'uye-de@test.invalid', 'Eşleş Test', istanbul_bugun(), 3000, 'yeni/test-de-1', 'bekliyor'),
  ((select id from uyeler where kod = 'FC-T-9402'), 'eldensiz-de@test.invalid', 'Eldensiz Test', istanbul_bugun(), 3000, 'yeni/test-de-2', 'bekliyor');
create temp table t as select (select id from dekontlar where dosya = 'yeni/test-de-1') as d1, (select id from dekontlar where dosya = 'yeni/test-de-2') as d2,
  (select id from uyeler where kod = 'FC-T-9401') as u1;
grant select on t to authenticated;

set local role authenticated;
select pg_temp.ol('00000000-0000-4000-8000-0000000000e2');
select throws_ok($$ select dekont_eslestir((select d1 from t)) $$, 'Bu işlem yalnız yönetici içindir.', 'üye eşleştiremez');

select pg_temp.ol('00000000-0000-4000-8000-0000000000e1');
select elden_odeme((select u1 from t), 3000, istanbul_bugun());
reset role;
create temp table once as select bitis from uyeler where kod = 'FC-T-9401';
set local role authenticated;
select pg_temp.ol('00000000-0000-4000-8000-0000000000e1');
select is((dekont_eslestir((select d1 from t)) ->> 'durum'), 'onaylandi', 'eşleştirme onaylar');
reset role;

select is((select bitis from uyeler where kod = 'FC-T-9401'), (select bitis from once), 'üyelik ikinci kez uzamadı');
select is((select count(*) from odemeler where uye_id = (select u1 from t))::int, 1, 'ikinci ödeme yazılmadı');
select is((select yol::text from odemeler where uye_id = (select u1 from t)), 'havale', 'ödeme havaleye çevrildi');
select is((select string_agg(kasa::text || '/' || odeme::text, ',') from muhasebe_hareketleri h join odemeler o on h.belge = o.ref where o.uye_id = (select u1 from t)),
  'banka/havale', 'muhasebe satırı tek, bankaya geçti');
select is((select durum::text from dekontlar where id = (select d1 from t)), 'onaylandi', 'dekont onaylandı');

set local role authenticated;
select pg_temp.ol('00000000-0000-4000-8000-0000000000e1');
select throws_ok($$ select dekont_eslestir((select d2 from t)) $$, 'Bu üyeye dekont tarihine yakın elden ödeme girilmemiş; normal "Onayla"yı kullanın.', 'elden ödemesi yoksa hata');
select throws_ok($$ select dekont_eslestir((select d1 from t)) $$, 'Bu dekont için karar zaten verilmiş.', 'ikinci kez eşleştirilemez');
reset role;

select * from finish();
rollback;
