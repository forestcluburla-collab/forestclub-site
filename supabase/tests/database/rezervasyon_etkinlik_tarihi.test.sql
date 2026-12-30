-- Yalnız yerel pgTAP: etkinlik günü üyelik, muafiyet, bekleme, vazgeçme.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(22);
insert into auth.users (id,email) values
 ('00000000-0000-4000-8000-00000000fa01','rez-kisa@test.invalid'),
 ('00000000-0000-4000-8000-00000000fa02','rez-uzun@test.invalid'),
 ('00000000-0000-4000-8000-00000000fa03','rez-muaf@test.invalid'),
 ('00000000-0000-4000-8000-00000000fa04','rez-don@test.invalid'),
 ('00000000-0000-4000-8000-00000000fa05','rez-yeni@test.invalid');
insert into uyeler (kod,ad,eposta,user_id,baslangic,bitis,durum,aidat_muaf) values
 ('FC-U-FA01','Rez Kısa','rez-kisa@test.invalid','00000000-0000-4000-8000-00000000fa01',istanbul_bugun()-26,istanbul_bugun()+4,'aktif',false),
 ('FC-U-FA02','Rez Uzun','rez-uzun@test.invalid','00000000-0000-4000-8000-00000000fa02',istanbul_bugun()-10,istanbul_bugun()+20,'aktif',false),
 ('FC-U-FA03','Rez Muaf','rez-muaf@test.invalid','00000000-0000-4000-8000-00000000fa03',null,null,'basvuru',true),
 ('FC-U-FA04','Rez Don','rez-don@test.invalid','00000000-0000-4000-8000-00000000fa04',istanbul_bugun()-5,istanbul_bugun()+40,'donduruldu',false),
 ('FC-U-FA05','Rez Yeni','rez-yeni@test.invalid','00000000-0000-4000-8000-00000000fa05',null,null,'basvuru',false);
insert into etkinlikler(tarih,saat,tur,ad,kontenjan,bilet_fiyati,uyelere) values
 (istanbul_bugun()+4,'23:59','bulusma','Rez Son Gün',10,null,null),
 (istanbul_bugun()+5,'00:00','bulusma','Rez Geç',10,null,null),
 (istanbul_bugun()+5,'10.00','bulusma','Rez Misafir',10,1000,'ucretsiz'),
 (istanbul_bugun()+5,'11.00','bulusma','Rez Ücretli',10,1000,'yuzde50'),
 (istanbul_bugun()+5,'12.00','bulusma','Rez Bekleme',1,null,null);
insert into etkinlikler(tarih,saat,tur,ad,kontenjan,herkese_acik) values
 (istanbul_bugun()+5,'14.00','bulusma','Rez Herkese Açık',10,true);
create temp table rez_e as select id,ad from etkinlikler where ad like 'Rez %';
create temp table rez_u as select id,kod from uyeler where kod like 'FC-U-FA%';
grant select on rez_e,rez_u to authenticated;
create function pg_temp.rez_ol(sub text) returns void language sql as $$
 select set_config('request.jwt.claims',json_build_object('sub',sub,'role','authenticated','aal','aal1')::text,true);
$$;
set local role authenticated;
select pg_temp.rez_ol('00000000-0000-4000-8000-00000000fa01');
select is(etkinlik_kaydi((select id from rez_e where ad='Rez Son Gün'),'katil')->>'durum','kayitli','bitiş günü 23:59 dahil');
select throws_ok(format('select etkinlik_kaydi(%s,''katil'')',(select id from rez_e where ad='Rez Geç')),'P0001','Bu buluşma, mevcut üyelik sürenizin dışında kalıyor. Üyeliğinizi yenileyerek buluşmalarımıza katılmaya devam edebilirsiniz. 🌿','ertesi gün 00:00 reddedilir');
select throws_ok(format('select etkinlik_kaydi(%s,''katil'')',(select id from rez_e where ad='Rez Misafir')),'P0001',null,'üye ücretsiz misafir ücretli etkinlikte üyelik denetlenir');
select throws_ok(format('select etkinlik_kaydi(%s,''katil'')',(select id from rez_e where ad='Rez Ücretli')),'P0001','Bu etkinlik üyelere de ücretli; katılmak için bilet al.','ücretli yol korunur');
select is(etkinlik_kaydi((select id from rez_e where ad='Rez Son Gün'),'vazgec')->>'durum','yok','vazgeçme korunur');
reset role;
select is((select count(*)::int from etkinlik_kayitlari where uye_id=(select id from rez_u where kod='FC-U-FA01')),0,'reddedilen kayıtlar yazılmadı');
set local role authenticated;
select pg_temp.rez_ol('00000000-0000-4000-8000-00000000fa01');
select is(etkinlik_kaydi((select id from rez_e where ad='Rez Herkese Açık'),'katil')->>'durum','kayitli','herkese açık etkinlikte eski kural korunur');
reset role;
set local role authenticated;
select pg_temp.rez_ol('00000000-0000-4000-8000-00000000fa03');
select is(etkinlik_kaydi((select id from rez_e where ad='Rez Geç'),'katil')->>'durum','kayitli','muaf rezervasyon yapar');
select pg_temp.rez_ol('00000000-0000-4000-8000-00000000fa04');
select throws_ok(format('select etkinlik_kaydi(%s,''katil'')',(select id from rez_e where ad='Rez Geç')),'P0001',null,'dondurulmuş üyelik reddedilir');
select pg_temp.rez_ol('00000000-0000-4000-8000-00000000fa02');
select is(etkinlik_kaydi((select id from rez_e where ad='Rez Bekleme'),'katil')->>'durum','kayitli','geçerli üye son yeri alır');
select pg_temp.rez_ol('00000000-0000-4000-8000-00000000fa01');
select throws_ok(format('select etkinlik_kaydi(%s,''katil'')',(select id from rez_e where ad='Rez Bekleme')),'P0001',null,'geçersiz üye beklemeye de yazılamaz');
select pg_temp.rez_ol('00000000-0000-4000-8000-00000000fa03');
select is(etkinlik_kaydi((select id from rez_e where ad='Rez Bekleme'),'katil')->>'durum','bekleme','muaf dolu etkinlikte beklemeye alınır');
reset role;
-- Eski hatadan kalmış bekleme kaydını simüle et: yer açıldığında silmeden atla.
update etkinlik_kayitlari set sira=2 where etkinlik_id=(select id from rez_e where ad='Rez Bekleme') and uye_id=(select id from rez_u where kod='FC-U-FA03');
insert into etkinlik_kayitlari(etkinlik_id,uye_id,durum,sira) select e.id,u.id,'bekleme',1 from rez_e e cross join rez_u u where e.ad='Rez Bekleme' and u.kod='FC-U-FA01';
set local role authenticated;
select pg_temp.rez_ol('00000000-0000-4000-8000-00000000fa02');
select is(etkinlik_kaydi((select id from rez_e where ad='Rez Bekleme'),'vazgec')->>'durum','yok','yer açılır');
reset role;
select is((select durum::text from etkinlik_kayitlari where etkinlik_id=(select id from rez_e where ad='Rez Bekleme') and uye_id=(select id from rez_u where kod='FC-U-FA01')),'bekleme','eski geçersiz bekleme kaydı silinmez yükseltilmez');
select is((select durum::text from etkinlik_kayitlari where etkinlik_id=(select id from rez_e where ad='Rez Bekleme') and uye_id=(select id from rez_u where kod='FC-U-FA03')),'kayitli','uygun bekleyen yükseltilir');
update uyeler set bitis=istanbul_bugun()+34 where kod='FC-U-FA01';
set local role authenticated;
select pg_temp.rez_ol('00000000-0000-4000-8000-00000000fa01');
select is(etkinlik_kaydi((select id from rez_e where ad='Rez Geç'),'katil')->>'durum','kayitli','yenileme sonrası rezervasyon açılır');
reset role;
-- Yaşam döngüsü: eski kayıt, üyelik süresi geçse de geri dönülür; yeni rezervasyon yazılmaz.
update uyeler set bitis=istanbul_bugun()-1,durum='doldu' where kod='FC-U-FA01';
set local role authenticated;
select pg_temp.rez_ol('00000000-0000-4000-8000-00000000fa01');
select is(etkinlik_kaydi((select id from rez_e where ad='Rez Geç'),'katil')->>'durum','kayitli','eski rezervasyon korunur ve tekrarda yeni kayıt olmaz');
select throws_ok(format('select etkinlik_kaydi(%s,''katil'')',(select id from rez_e where ad='Rez Son Gün')),'P0001','Bu buluşma, mevcut üyelik sürenizin dışında kalıyor. Üyeliğinizi yenileyerek buluşmalarımıza katılmaya devam edebilirsiniz. 🌿','süresi dolmuş üyeye aynı mesaj');
select pg_temp.rez_ol('00000000-0000-4000-8000-00000000fa05');
select throws_ok(format('select etkinlik_kaydi(%s,''katil'')',(select id from rez_e where ad='Rez Geç')),'P0001','Bu buluşma, mevcut üyelik sürenizin dışında kalıyor. Üyeliğinizi yenileyerek buluşmalarımıza katılmaya devam edebilirsiniz. 🌿','ilk ödemesi olmayan yeni üyeye aynı mesaj');
reset role;
select is((select count(*)::int from etkinlik_kayitlari where uye_id=(select id from rez_u where kod='FC-U-FA05')),0,'yeni üyeye kayıt yazılmaz');
update uyeler set bitis=istanbul_bugun()+30,baslangic=istanbul_bugun(),durum='aktif' where kod='FC-U-FA05';
set local role authenticated;
select pg_temp.rez_ol('00000000-0000-4000-8000-00000000fa05');
select is(etkinlik_kaydi((select id from rez_e where ad='Rez Geç'),'katil')->>'durum','kayitli','yeni üyelik onaylanınca rezervasyon açık');
reset role;
select is((select count(*)::int from etkinlik_kayitlari where etkinlik_id=(select id from rez_e where ad='Rez Geç') and uye_id=(select id from rez_u where kod='FC-U-FA01')),1,'eski rezervasyon tek satır kalır');
select * from finish();
rollback;
