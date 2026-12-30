-- Aktif üyelikte erken yenileme: kalan günler korunur. İlk ve süresi dolmuş üyelik akışı değişmez.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(9);
insert into uyeler(kod,ad,eposta,baslangic,bitis,durum) values
 ('FC-T-9611','Yenile Kart','yenile-kart@test.invalid',istanbul_bugun()-27,istanbul_bugun()+3,'aktif'),
 ('FC-T-9612','Yenile Havale','yenile-havale@test.invalid',istanbul_bugun()-27,istanbul_bugun()+3,'aktif'),
 ('FC-T-9613','Yenile Son Gün','yenile-son@test.invalid',istanbul_bugun()-30,istanbul_bugun(),'aktif'),
 ('FC-T-9614','Yenile Geç','yenile-gec@test.invalid',istanbul_bugun()-35,istanbul_bugun()-5,'doldu'),
 ('FC-T-9615','Yenile İlk','yenile-ilk@test.invalid',null,null,'basvuru');
select is(uyelik_uzat((select id from uyeler where kod='FC-T-9611'),4000,'kart',null,'test-yenile-kart')->>'bitis',(istanbul_bugun()+33)::text,'kartla erken yenileme eski bitiş+30');
select is(uyelik_uzat((select id from uyeler where kod='FC-T-9612'),4000,'havale',null,'test-yenile-havale')->>'bitis',(istanbul_bugun()+33)::text,'havale erken yenileme eski bitiş+30');
select is(uyelik_uzat((select id from uyeler where kod='FC-T-9613'),4000,'elden',null,'test-yenile-elden')->>'bitis',(istanbul_bugun()+30)::text,'son gün elden yenileme');
select is(uyelik_uzat((select id from uyeler where kod='FC-T-9614'),4000,'havale',null,'test-yenile-gec')->>'bitis',(istanbul_bugun()+30)::text,'süresi dolmuş üyeliğin akışı değişmez');
select is(uyelik_uzat((select id from uyeler where kod='FC-T-9615'),4000,'kart',null,'test-yenile-ilk')->>'bitis',(istanbul_bugun()+30)::text,'ilk üyelik onaydan itibaren');
select is(uyelik_uzat((select id from uyeler where kod='FC-T-9611'),4000,'kart',null,'test-yenile-kart')->>'tekrar','true','tekrar bildirim uzatmaz');
select is((select bitis from uyeler where kod='FC-T-9611'),istanbul_bugun()+33,'gerçek üye bitişi eski bitiş+30');
select is((select count(*)::int from odemeler where ref='test-yenile-kart'),1,'ödeme tek kayıt');
select is((select count(*)::int from muhasebe_hareketleri where belge='test-yenile-kart'),1,'muhasebe tek kayıt');
select * from finish();
rollback;
