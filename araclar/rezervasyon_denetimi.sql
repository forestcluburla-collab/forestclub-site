-- Salt okunur: mevcut rezervasyonları, oluşturuldukları sıradaki üyelik ve etkinlik bilgileriyle karşılaştırır.
-- Denetim geçmişi silinmiş/eksikse eski değerler kesin olarak yeniden oluşturulamayabilir.
-- Herkese açık etkinlikler ve aidat muafiyeti kapsam dışında. Hiçbir veri değiştirilmez.
with snapshots as (
select k.etkinlik_id,k.uye_id,u.ad as uye,e.ad as bulusma,e.tarih,e.saat,(k.created_at at time zone 'Europe/Istanbul') as kayit_zamani,k.durum,k.geldi,e.durum as etkinlik_durumu,u.bitis as guncel_bitis,
case when b.id is not null then (b.degisen->'bitis'->>0)::date else u.bitis end as rezervasyondaki_bitis,
case when m.id is not null then (m.degisen->'aidat_muaf'->>0)::boolean else u.aidat_muaf end as rezervasyondaki_muaf,
case when t.id is not null then (t.degisen->'tarih'->>0)::date else e.tarih end as rezervasyondaki_etkinlik_tarihi,
case when h.id is not null then (h.degisen->'herkese_acik'->>0)::boolean else e.herkese_acik end as rezervasyondaki_herkese_acik,
case when f.id is not null then (f.degisen->'bilet_fiyati'->>0)::numeric else e.bilet_fiyati end as rezervasyondaki_bilet_fiyati,
case when y.id is not null then y.degisen->'uyelere'->>0 else e.uyelere::text end as rezervasyondaki_uye_kurali,
exists(select 1 from denetim_kaydi d where d.tablo='etkinlik_kayitlari' and d.satir=k.etkinlik_id::text||'/'||k.uye_id::text and d.islem='INSERT' and d.zaman=k.created_at) as kayit_denetimi_var
from etkinlik_kayitlari k join uyeler u on u.id=k.uye_id join etkinlikler e on e.id=k.etkinlik_id
left join lateral (select id,degisen from denetim_kaydi where tablo='uyeler' and uye_id=u.id and islem='UPDATE' and degisen?'bitis' and zaman>k.created_at order by zaman,id limit 1) b on true
left join lateral (select id,degisen from denetim_kaydi where tablo='uyeler' and uye_id=u.id and islem='UPDATE' and degisen?'aidat_muaf' and zaman>k.created_at order by zaman,id limit 1) m on true
left join lateral (select id,degisen from denetim_kaydi where tablo='etkinlikler' and satir=e.id::text and islem='UPDATE' and degisen?'tarih' and zaman>k.created_at order by zaman,id limit 1) t on true
left join lateral (select id,degisen from denetim_kaydi where tablo='etkinlikler' and satir=e.id::text and islem='UPDATE' and degisen?'herkese_acik' and zaman>k.created_at order by zaman,id limit 1) h on true
left join lateral (select id,degisen from denetim_kaydi where tablo='etkinlikler' and satir=e.id::text and islem='UPDATE' and degisen?'bilet_fiyati' and zaman>k.created_at order by zaman,id limit 1) f on true
left join lateral (select id,degisen from denetim_kaydi where tablo='etkinlikler' and satir=e.id::text and islem='UPDATE' and degisen?'uyelere' and zaman>k.created_at order by zaman,id limit 1) y on true
)
select * from snapshots where not coalesce(rezervasyondaki_herkese_acik,false) and (rezervasyondaki_bilet_fiyati is null or rezervasyondaki_uye_kurali='ucretsiz') and not rezervasyondaki_muaf and rezervasyondaki_bitis>=kayit_zamani::date and rezervasyondaki_bitis<rezervasyondaki_etkinlik_tarihi order by tarih,kayit_zamani;
