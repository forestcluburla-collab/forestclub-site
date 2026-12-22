-- Panelden düzeltme (22.12.2026): yanlış muhasebe kaydını silme (elden ödeme ve dekont onayında üyelik 30 günü de
-- geri alınır) ve üyenin adı / telefonu / e-postası / üyelik bitişini düzeltme. İkisi de denetim kaydına düşer.

create or replace function public.hareket_sil(p_id bigint)
  returns jsonb language plpgsql security definer set search_path = public as $$
declare
  h muhasebe_hareketleri;
  o odemeler;
  u uyeler;
  yeni date;
begin
  if not yonetici_mi() then raise exception 'Bu işlem yalnız yönetici içindir.'; end if;
  select * into h from muhasebe_hareketleri where id = p_id for update;
  if h.id is null then raise exception 'Kayıt bulunamadı; sayfayı yenileyin.'; end if;
  if h.fatura_durum = 'kesildi' then raise exception 'Bu kaydın faturası kesilmiş; önce fatura işaretini geri alın.'; end if;

  -- Elle yazılan kayıt ya da envanter / ürün alımı gideri (stok adedi değişmez)
  if not h.otomatik or (h.belge is null and h.tur = 'gider' and h.kategori is distinct from 'Düğün') then
    delete from muhasebe_hareketleri where id = h.id;
    return jsonb_build_object('tur', 'kayit');
  end if;

  if h.tur <> 'gelir' or h.belge is null or h.belge !~ '^(elden|dekont):' then
    raise exception 'Bu kayıt karttan, biletten, siparişten ya da düğünden kendiliğinden yazıldı; buradan silinmez.';
  end if;
  select * into o from odemeler where ref = h.belge;
  if o.id is null then raise exception 'Bu kaydın üyelik ödemesi bulunamadı.'; end if;
  if h.belge like 'elden:%' and o.yol <> 'elden' then
    raise exception 'Bu ödeme bir dekontla eşleştirilmiş; buradan silinmez.';
  end if;
  select * into u from uyeler where id = o.uye_id for update;
  delete from odemeler where id = o.id;
  delete from muhasebe_hareketleri where id = h.id;
  if not u.aidat_muaf and u.bitis is not null then
    yeni := u.bitis - 30;
    if yeni <= greatest(o.tarih, (o.created_at at time zone 'Europe/Istanbul')::date)
       and not exists (select 1 from odemeler where uye_id = u.id) then
      update uyeler set bitis = null, baslangic = null, durum = 'basvuru' where id = u.id;  -- tek ödemesiydi
    else
      update uyeler set bitis = yeni,
             durum = case when durum = 'donduruldu' then durum when yeni >= istanbul_bugun() then 'aktif'::uye_durum else 'doldu'::uye_durum end
        where id = u.id;
    end if;
  end if;
  if h.belge like 'dekont:%' then
    update dekontlar set durum = 'bekliyor', sonuc = null, karar_at = null, karar_veren = null
      where id = split_part(h.belge, ':', 2)::bigint;
  end if;
  return (select jsonb_build_object('tur', split_part(h.belge, ':', 1), 'uye_id', x.id, 'ad', x.ad, 'bitis', x.bitis, 'baslangic', x.baslangic)
            from uyeler x where x.id = u.id);
end $$;
revoke execute on function public.hareket_sil(bigint) from public, anon;
grant execute on function public.hareket_sil(bigint) to authenticated;

-- Boş (null) gelen alan değişmez: açık kalmış eski panel, arada uzayan bitişi ezmesin
create or replace function public.uye_duzelt(p_uye bigint, p_ad text default null, p_tel text default null,
                                             p_eposta text default null, p_bitis date default null)
  returns jsonb language plpgsql security definer set search_path = public as $$
declare
  u uyeler;
  yeni_ad text := regexp_replace(trim(p_ad), '\s+', ' ', 'g');
  ep text := lower(trim(p_eposta));
begin
  if not yonetici_mi() then raise exception 'Bu işlem yalnız yönetici içindir.'; end if;
  select * into u from uyeler where id = p_uye for update;
  if u.id is null then raise exception 'Üye bulunamadı.'; end if;
  if u.eposta like 'silindi-%@silindi.invalid' then raise exception 'Bu üyenin verileri silinmiş; düzeltilemez.'; end if;

  if yeni_ad is not null and yeni_ad <> u.ad then
    if length(yeni_ad) < 3 or length(yeni_ad) > 120
       or yeni_ad ~* '(https?:|www\.|://|[@/\\<>]|[[:alnum:]-]+\.[[:alpha:]]{2,})' then
      raise exception 'Adı ve soyadı yazın.';
    end if;
    update uyeler set ad = yeni_ad where id = u.id;
    update muhasebe_hareketleri h set aciklama = 'Aidat · ' || yeni_ad
      from odemeler o where o.uye_id = u.id and h.belge = o.ref and h.aciklama = 'Aidat · ' || u.ad;
  end if;

  if p_tel is not null and trim(p_tel) is distinct from coalesce(u.tel, '') then
    if length(trim(p_tel)) > 40 then raise exception 'Telefonu kontrol edin.'; end if;
    update uyeler set tel = nullif(trim(p_tel), '') where id = u.id;
  end if;

  if ep is not null and ep <> u.eposta then
    if ep !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(ep) > 160 or ep like '%@silindi.invalid' then raise exception 'Geçerli bir e-posta yazın.'; end if;
    if exists (select 1 from uyeler where lower(eposta) = ep and id <> u.id) then raise exception 'Bu e-posta başka bir üyede kayıtlı.'; end if;
    update uyeler set eposta = ep where id = u.id;
    -- Eski adresle açılmış giriş hesabı silinir (bağ kendiliğinden boşalır); üye yeni adresiyle girince uye_bagla
    -- yeniden bağlar. Yönetici hesabına dokunulmaz.
    if u.user_id is not null and not exists (select 1 from yoneticiler where user_id = u.user_id) then
      delete from auth.users where id = u.user_id;
    end if;
    -- Eski adrese yazılmış kayıtlar üyeyle birlikte taşınır (biletleri, siparişleri, sırada bekleyen mailleri)
    update dekontlar set eposta = ep where uye_id = u.id;
    update bilet_istekleri set eposta = ep where uye_id = u.id or lower(eposta) = u.eposta;
    update tanisma_biletleri set eposta = ep where lower(eposta) = u.eposta;
    update urun_siparisleri set eposta = ep where lower(eposta) = u.eposta;
    update veri_talepleri set eposta = ep where uye_id = u.id;
    update gonulluler set eposta = ep where lower(eposta) = u.eposta;
    update dugun_talepleri set eposta = ep where lower(eposta) = u.eposta;
    update eposta_kuyrugu set alici = ep where alici = u.eposta;
  end if;

  if p_bitis is not null and p_bitis is distinct from u.bitis then
    if u.aidat_muaf then raise exception 'Aidattan muaf üyenin bitiş günü olmaz.'; end if;
    if u.bitis is null then raise exception 'Bu kişinin üyeliği başlamamış; önce ödemesini girin.'; end if;
    if p_bitis < date '2026-01-01' or p_bitis > istanbul_bugun() + 400 then raise exception 'Bitiş gününü kontrol edin.'; end if;
    update uyeler set bitis = p_bitis,
           durum = case when durum = 'donduruldu' then durum when p_bitis >= istanbul_bugun() then 'aktif'::uye_durum else 'doldu'::uye_durum end
      where id = u.id;
  end if;
  return (select jsonb_build_object('ad', x.ad, 'tel', x.tel, 'eposta', x.eposta, 'bitis', x.bitis) from uyeler x where x.id = u.id);
end $$;
revoke execute on function public.uye_duzelt(bigint, text, text, text, date) from public, anon;
grant execute on function public.uye_duzelt(bigint, text, text, text, date) to authenticated;

-- KVKK silmesi: düzeltilmeden önceki ad ve e-posta da denetim kayıtlarından silinir
create or replace function public.kvkk_eski_kimlik() returns trigger
  language plpgsql security definer set search_path = public as $$
declare
  eski text;
begin
  for eski in
    select distinct x.deger from denetim_kaydi d
      cross join lateral (values (d.degisen -> 'ad' ->> 0), (d.degisen -> 'eposta' ->> 0)) x (deger)
     where d.tablo = 'uyeler' and d.islem = 'UPDATE' and d.uye_id = new.id and length(x.deger) >= 3
  loop
    continue when exists (select 1 from uyeler where id <> new.id and (ad = eski or eposta = eski));
    delete from denetim_kaydi where strpos(degisen::text, eski) > 0;
  end loop;
  return null;
end $$;
revoke execute on function public.kvkk_eski_kimlik() from public, anon, authenticated;
drop trigger if exists kvkk_eski_kimlik on public.uyeler;
create trigger kvkk_eski_kimlik after update of eposta on public.uyeler
  for each row when (new.eposta like 'silindi-%@silindi.invalid' and old.eposta not like 'silindi-%@silindi.invalid')
  execute function public.kvkk_eski_kimlik();
