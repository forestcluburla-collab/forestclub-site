-- Dekont ↔ elden girilmiş ödeme eşleştirme (21.12.2026)
-- Üye havale yapıp dekont yüklemiş, ama yönetici ödemeyi ayrıca "Elden ödeme" ile girmişse "Onayla" ikinci kez
-- 30 gün ve ikinci bir gelir yazar. dekont_eslestir: üyeliği UZATMAZ; o elden ödemeyi havaleye, muhasebe satırını
-- nakit kasadan bankaya çevirir ve dekontu onaylanmış sayar.

-- Dekonta denk gelen elden ödeme: aynı üye, dekonttaki ödeme tarihinden en çok 7 gün önce ya da sonra; en yakını
create or replace function public.dekont_elden_odeme(d dekontlar)
  returns odemeler language sql stable set search_path = public as $$
  select o.* from odemeler o
   where o.uye_id = d.uye_id and o.yol = 'elden'
     and o.tarih between coalesce(d.odeme_tarihi, d.created_at::date) - 7 and coalesce(d.odeme_tarihi, d.created_at::date) + 7
   order by abs(o.tarih - coalesce(d.odeme_tarihi, d.created_at::date)), o.id desc
   limit 1
$$;
revoke execute on function public.dekont_elden_odeme(dekontlar) from public, anon, authenticated;

create or replace function public.dekont_eslestir(p_id bigint)
  returns jsonb language plpgsql security definer set search_path = public as $$
declare
  d dekontlar;
  o odemeler;
  bitis date;
begin
  if not yonetici_mi() then raise exception 'Bu işlem yalnız yönetici içindir.'; end if;
  select * into d from dekontlar where id = p_id for update;
  if d.id is null then raise exception 'Dekont bulunamadı.'; end if;
  if d.durum <> 'bekliyor' then raise exception 'Bu dekont için karar zaten verilmiş.'; end if;
  if d.uye_id is null then raise exception 'Dekont bir üyeye bağlı değil.'; end if;
  o := dekont_elden_odeme(d);
  if o.id is null then raise exception 'Bu üyeye dekont tarihine yakın elden ödeme girilmemiş; normal "Onayla"yı kullanın.'; end if;
  update odemeler set yol = 'havale', aciklama = 'Dekont onayı · 30 gün (önce elden girilmişti)' where id = o.id;
  update muhasebe_hareketleri set kasa = 'banka', odeme = 'havale' where belge = o.ref and tur = 'gelir';
  select u.bitis into bitis from uyeler u where u.id = d.uye_id;
  update dekontlar set durum = 'onaylandi', karar_at = now(), karar_veren = auth.uid(),
                       sonuc = 'Elden girilen ' || to_char(o.tarih, 'DD.MM.YYYY') || ' ödemesiyle eşleşti · üyelik uzamadı'
                               || coalesce(' · bitiş ' || to_char(bitis, 'DD.MM.YYYY'), '')
    where id = d.id;
  return jsonb_build_object('durum', 'onaylandi', 'odeme_id', o.id, 'odeme_tarihi', o.tarih, 'bitis', bitis);
end $$;
revoke execute on function public.dekont_eslestir(bigint) from public, anon;
grant execute on function public.dekont_eslestir(bigint) to authenticated;
