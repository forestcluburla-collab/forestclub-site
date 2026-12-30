-- Ücretsiz üye rezervasyonu: üyelik bitişi etkinlik günü dahil geçerli olmalı.
-- Mevcut rezervasyonlar ve bekleme satırları silinmez.

create or replace function public.etkinlik_kaydi(p_etkinlik bigint, p_istek text)
  returns jsonb language plpgsql security definer set search_path = public as $$
declare
  u uyeler;
  e etkinlikler;
  mevcut etkinlik_kayitlari;
  uyelik_kapsaminda boolean;
begin
  select * into u from uyeler where user_id = auth.uid();
  if u.id is null then raise exception 'Üye kaydı bulunamadı.'; end if;
  select * into e from etkinlikler where id = p_etkinlik for update;
  if e.id is null then raise exception 'Etkinlik bulunamadı.'; end if;
  if e.tarih < istanbul_bugun() then raise exception 'Bu etkinlik geçti.'; end if;
  select * into mevcut from etkinlik_kayitlari where etkinlik_id = e.id and uye_id = u.id;

  uyelik_kapsaminda := not e.herkese_acik and (e.bilet_fiyati is null or e.uyelere = 'ucretsiz');

  if p_istek = 'katil' then
    if e.durum <> 'yayinda' then raise exception 'Bu etkinlik iptal edildi ya da yayında değil.'; end if;
    -- Önceden oluşturulmuş üyelik rezervasyonunun tekrar sorgulanması yeni kayıt değildir.
    if uyelik_kapsaminda and mevcut.uye_id is not null then
      return jsonb_build_object('durum', mevcut.durum, 'sira', mevcut.sira);
    end if;
    if not u.aidat_muaf and (u.bitis is null or u.bitis < istanbul_bugun()) then
      if uyelik_kapsaminda then
        raise exception 'Bu buluşma, mevcut üyelik sürenizin dışında kalıyor. Üyeliğinizi yenileyerek buluşmalarımıza katılmaya devam edebilirsiniz. 🌿';
      end if;
      raise exception 'Üyeliğin aktif değil.';
    end if;
    if u.durum = 'donduruldu' then raise exception 'Üyeliğin dondurulmuş; katılmak için “Erken dön”e bas.'; end if;
    if mevcut.uye_id is not null then
      return jsonb_build_object('durum', mevcut.durum, 'sira', mevcut.sira);
    end if;
    if e.bilet_fiyati is not null and e.uyelere is distinct from 'ucretsiz' then
      raise exception 'Bu etkinlik üyelere de ücretli; katılmak için bilet al.';
    end if;
    -- bitis DATE: İstanbul'da bitiş gününün tamamı üyelik kapsamındadır.
    -- Etkinliğin başlangıç günü esas alınır; saat metnini ayrıştırmak gerekmez.
    if uyelik_kapsaminda and not u.aidat_muaf and (u.bitis is null or u.bitis < e.tarih) then
      raise exception 'Bu buluşma, mevcut üyelik sürenizin dışında kalıyor. Üyeliğinizi yenileyerek buluşmalarımıza katılmaya devam edebilirsiniz. 🌿';
    end if;
    if etkinlik_dolu(e.id) < e.kontenjan - e.satilan_bilet - bilet_bekleyen(e.id) then
      insert into etkinlik_kayitlari (etkinlik_id, uye_id, durum) values (e.id, u.id, 'kayitli');
      return jsonb_build_object('durum', 'kayitli', 'sira', null);
    end if;
    insert into etkinlik_kayitlari (etkinlik_id, uye_id, durum, sira)
      values (e.id, u.id, 'bekleme',
              coalesce((select max(sira) from etkinlik_kayitlari where etkinlik_id = e.id and durum = 'bekleme'), 0) + 1)
      returning * into mevcut;
    return jsonb_build_object('durum', 'bekleme', 'sira', mevcut.sira);

  elsif p_istek = 'vazgec' then
    if mevcut.uye_id is null then return jsonb_build_object('durum', 'yok'); end if;
    delete from etkinlik_kayitlari where etkinlik_id = e.id and uye_id = u.id;
    perform bekleme_yukselt(e.id);
    return jsonb_build_object('durum', 'yok');
  end if;
  raise exception 'Geçersiz istek.';
end $$;
revoke execute on function public.etkinlik_kaydi(bigint, text) from public, anon;
grant execute on function public.etkinlik_kaydi(bigint, text) to authenticated;

-- ---------- 5 + 6. Bekleme listesinden yükseltme ----------
create or replace function public.bekleme_yukselt(p_etkinlik bigint)
  returns int language plpgsql security definer set search_path = public as $$
declare
  e etkinlikler;
  dolu int;
  n int := 0;
  r record;
begin
  select * into e from etkinlikler where id = p_etkinlik for update;
  if e.id is null or e.durum <> 'yayinda' or e.tarih < istanbul_bugun() then return 0; end if;
  dolu := etkinlik_dolu(e.id) + bilet_bekleyen(e.id);
  for r in select k.uye_id, u.ad, u.eposta from etkinlik_kayitlari k join uyeler u on u.id = k.uye_id
           where k.etkinlik_id = e.id and k.durum = 'bekleme' and u.durum <> 'donduruldu'
             and (u.aidat_muaf or u.bitis >= case
               when not e.herkese_acik and (e.bilet_fiyati is null or e.uyelere = 'ucretsiz') then e.tarih
               else istanbul_bugun() end)
           order by k.sira, k.created_at loop
    exit when dolu >= e.kontenjan - e.satilan_bilet;
    update etkinlik_kayitlari set durum = 'kayitli', sira = null where etkinlik_id = e.id and uye_id = r.uye_id;
    dolu := dolu + 1;
    n := n + 1;
    perform eposta_ekle('bekleme', r.eposta,
                        jsonb_build_object('ad', r.ad, 'etkinlik', e.ad, 'tarih', tr_tarih(e.tarih), 'saat', coalesce(e.saat, '')),
                        'bekleme:' || e.id || ':' || r.uye_id || ':' || e.tarih, r.uye_id, e.id);
  end loop;
  update etkinlik_kayitlari k set sira = s.yeni
    from (select uye_id, row_number() over (order by sira, created_at) as yeni from etkinlik_kayitlari
          where etkinlik_id = e.id and durum = 'bekleme') s
    where k.etkinlik_id = e.id and k.uye_id = s.uye_id;
  return n;
end $$;
revoke execute on function public.bekleme_yukselt(bigint) from public, anon, authenticated;
