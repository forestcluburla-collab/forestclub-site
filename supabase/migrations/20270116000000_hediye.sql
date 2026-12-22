-- Forest Club Urla · hediye bileti ve hediye üyelik (22.12.2026). /hediye sayfasından alınır; ödeme etkinlik biletiyle aynı
-- yoldan gider (bilet_istekleri: havale + dekont ya da Shopier). Ödeme onaylanınca davetiye maili doğrudan
-- alacak kişiye gider (e-postası zorunlu). Bilette karekod davetiyededir. Üyelikte davetiyede hediye kodu vardır; alacak kişi /hediye/?kod=…
-- sayfasında bilgilerini yazar, 30 günlük üyeliği ödemesiz başlar (kod bir kez, 1 yıl içinde).

alter table public.bilet_istekleri
  add column if not exists tur text not null default 'bilet' check (tur in ('bilet', 'uyelik')),
  add column if not exists hediye jsonb;
comment on column public.bilet_istekleri.hediye is 'Hediye ise {alici, eposta (alanınkiyle aynıysa yazılmaz), not, tema}';

create table if not exists public.uyelik_hediyeleri (
  kod text primary key,                            -- FC-H-XXXXXXXXXXXX
  istek_id bigint not null unique references public.bilet_istekleri (id) on delete cascade,
  gun int not null default 30 check (gun between 1 and 366),
  son_tarih date not null,
  uye_id bigint references public.uyeler (id) on delete set null,
  kullanildi_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists uyelik_hediyeleri_uye on public.uyelik_hediyeleri (uye_id);
alter table public.uyelik_hediyeleri enable row level security;
revoke all on public.uyelik_hediyeleri from anon, authenticated;
grant select on public.uyelik_hediyeleri to authenticated;
drop policy if exists yonetici_oku on public.uyelik_hediyeleri;
create policy yonetici_oku on public.uyelik_hediyeleri for select to authenticated using (public.yonetici_mi());

create or replace function public.hediye_mesaji(h jsonb) returns text language sql immutable as $$
  -- Emojiyle başlayan satır mailde krem renkli kutu olur (sablon.ts)
  select case h ->> 'tema' when 'dogumgunu' then '🌸 ' when 'yeniyil' then '✨ ' when 'tesekkur' then '💛 ' else '🌿 ' end
    || case when nullif(h ->> 'not', '') is null then 'Ormanda güzel bir gün seni bekliyor.' else '**“' || (h ->> 'not') || '”**' end
$$;
revoke execute on function public.hediye_mesaji(jsonb) from public, anon, authenticated;

-- Davetiye başlığı (şablon; js/hediye.js'teki TEMA ile aynı)
create or replace function public.hediye_basligi(h jsonb) returns text language sql immutable as $$
  select case h ->> 'tema' when 'dogumgunu' then 'DOĞUM GÜNÜN KUTLU OLSUN' when 'yeniyil' then 'MUTLU YILLAR' when 'tesekkur' then 'TEŞEKKÜR EDERİM'
              else 'SANA BİR HEDİYE VAR' end
$$;
revoke execute on function public.hediye_basligi(jsonb) from public, anon, authenticated;

-- Hediye isteği (form-gonder, service_role). Üye indirimi uygulanmaz: bilet başkası için, tam fiyat.
create or replace function public.hediye_istegi_ac(p_tur text, p_ad text, p_eposta text, p_tel text, p_kalemler jsonb, p_hediye jsonb,
                                                   p_dosya text, p_yol text, p_kod text default null)
  returns jsonb language plpgsql security definer set search_path = public as $$
declare
  ep text := lower(trim(coalesce(p_eposta, '')));
  a_ad text := trim(regexp_replace(coalesce(p_hediye ->> 'alici', ''), '\s+', ' ', 'g'));
  a_ep text := nullif(lower(trim(coalesce(p_hediye ->> 'eposta', ''))), '');
  a_not text := trim(regexp_replace(replace(coalesce(p_hediye ->> 'not', ''), '*', ''), '\s+', ' ', 'g'));
  h jsonb;
  r jsonb;
  tutar_ numeric;
  yeni_id bigint;
begin
  if p_tur not in ('bilet', 'uyelik') then raise exception 'Hediye türünü seç.'; end if;
  if p_yol not in ('havale', 'kart') then raise exception 'Ödeme yolu geçersiz.'; end if;
  if length(a_ad) < 2 or length(a_ad) > 80 then raise exception 'Hediye edeceğin kişinin adını yaz.'; end if;
  if a_ad ~* '(https?:|www\.|://|[@/\\<>*]|[[:alnum:]-]+\.[[:alpha:]]{2,})' then raise exception 'Kişinin adında bağlantı ya da e-posta olamaz.'; end if;
  if a_ep is null then raise exception 'Hediye edeceğin kişinin e-postasını yaz; davetiye ona gidecek.'; end if;
  if (a_ep !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(a_ep) > 160) then raise exception 'Hediye edeceğin kişinin e-postasını kontrol et.'; end if;
  if length(a_not) > 300 then raise exception 'Notun en çok 300 karakter olabilir.'; end if;
  if a_not ~* '(https?:|www\.|://|[@<>]|FC-[A-Z]-|\.(com|net|org|info|biz|io|co|tr|me|ly|link|site|online|app|xyz|shop|store)\M)' then
    raise exception 'Notta bağlantı ya da e-posta olamaz.';
  end if;
  if a_ep = ep then a_ep := null; end if;  -- kendi adresini yazdıysa davetiye zaten ona gider
  h := jsonb_strip_nulls(jsonb_build_object('alici', a_ad, 'eposta', a_ep, 'not', nullif(a_not, ''),
    'tema', case when p_hediye ->> 'tema' in ('dogumgunu', 'yeniyil', 'tesekkur') then p_hediye ->> 'tema' else 'ozel' end));
  if p_tur = 'bilet' then
    r := bilet_istegi_ac_yol(p_ad, p_eposta, p_tel, p_kalemler, null, p_dosya, p_yol, p_kod);
    update bilet_istekleri set hediye = h where id = (r ->> 'id')::bigint;
    return r;
  end if;
  if length(trim(coalesce(p_ad, ''))) < 2 or length(p_ad) > 120 then raise exception 'Adını yaz.'; end if;
  if ep !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(ep) > 160 then raise exception 'Geçerli bir e-posta yaz.'; end if;
  if length(regexp_replace(coalesce(p_tel, ''), '\D', '', 'g')) < 10 or length(p_tel) > 40 then raise exception 'Telefon numaranı yaz.'; end if;
  if p_dosya !~ '^yeni/[A-Za-z0-9._-]{8,200}$' then raise exception 'Dosya adı geçersiz.'; end if;
  if (select count(*) from bilet_istekleri where eposta = ep and yuklendi and durum = 'bekliyor') >= 3 then
    raise exception 'Bu e-posta için incelemede bekleyen üç istek var. Biri sonuçlanınca yenisini gönderebilirsin.';
  end if;
  if (select count(*) from bilet_istekleri where eposta = ep and not yuklendi and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'Çok fazla deneme yapıldı; bir saat sonra tekrar dene.';
  end if;
  tutar_ := coalesce((ayar('aidat'))::numeric, 3000);
  insert into bilet_istekleri (ad, eposta, tel, kalemler, tutar, dosya, odeme_yolu, tur, hediye)
    values (trim(p_ad), ep, trim(p_tel), '[]', tutar_, p_dosya, p_yol, 'uyelik', h) returning id into yeni_id;
  return jsonb_build_object('id', yeni_id, 'tutar', tutar_, 'kalemler', '[]'::jsonb, 'yol', p_yol);
end $$;
revoke execute on function public.hediye_istegi_ac(text, text, text, text, jsonb, jsonb, text, text, text) from public, anon, authenticated;
grant execute on function public.hediye_istegi_ac(text, text, text, text, jsonb, jsonb, text, text, text) to service_role;

-- Hediye kodunu kullan (form-gonder, service_role): kayıtlı üyede süre uzar, değilse üye kaydı açılır. Kod kimdeyse o kullanır.
create or replace function public.hediye_kullan(p_kod text, p_ad text, p_eposta text, p_tel text, p_kosul boolean, p_dogal boolean,
                                                p_kvkk boolean, p_foto boolean default false)
  returns jsonb language plpgsql security definer set search_path = public as $$
declare
  k text := upper(regexp_replace(coalesce(p_kod, ''), '\s', '', 'g'));
  ep text := lower(trim(coalesce(p_eposta, '')));
  h uyelik_hediyeleri;
  u uyeler;
  yeni_bitis date;
begin
  select * into h from uyelik_hediyeleri where kod = k for update;
  if h.kod is null then raise exception 'Bu hediye kodunu bulamadık; davetiyendeki kodu kontrol et.'; end if;
  if h.kullanildi_at is not null then raise exception 'Bu hediye kodu daha önce kullanılmış.'; end if;
  if h.son_tarih < istanbul_bugun() then raise exception 'Bu hediye kodunun süresi dolmuş; bize yazarsan yardımcı oluruz.'; end if;
  if not (coalesce(p_kosul, false) and coalesce(p_dogal, false) and coalesce(p_kvkk, false)) then raise exception 'Devam etmek için üç metni de onayla.'; end if;
  select * into u from uyeler where eposta = ep for update;
  if u.id is null then
    perform basvuru_yap(p_ad, ep, p_tel, p_kosul, p_dogal, p_kvkk, p_foto);
    select * into u from uyeler where eposta = ep for update;
    if u.id is null then raise exception 'Üyelik kaydın açılamadı; biraz sonra tekrar dene.'; end if;
    -- "Aidatını öde" anlatan başvuru maili gitmesin: üyelik hediye
    delete from eposta_kuyrugu where tekil = 'basvuru:' || u.id and durum = 'bekliyor';
  end if;
  if u.aidat_muaf then raise exception 'Bu hesapta hediye kodu kullanılamıyor; kodu başka birine verebilirsin.'; end if;
  yeni_bitis := greatest(coalesce(u.bitis, istanbul_bugun()), istanbul_bugun()) + h.gun;
  update uyeler set baslangic = coalesce(baslangic, istanbul_bugun()), bitis = yeni_bitis,
                    durum = case when durum = 'donduruldu' then durum else 'aktif' end where id = u.id;
  update uyelik_hediyeleri set uye_id = u.id, kullanildi_at = now() where kod = h.kod;
  update tanisma_biletleri set durum = 'uye' where lower(eposta) = ep and durum = 'geldi';
  perform eposta_ekle(case when u.baslangic is null then 'onay' else 'uzatma' end, ep,
    jsonb_build_object('ad', u.ad, 'bitis', to_char(yeni_bitis, 'DD.MM.YYYY'), 'kod', u.kod), 'hediye_kullanildi:' || h.kod, u.id);
  return jsonb_build_object('durum', 'tamam', 'gun', h.gun);
end $$;
revoke execute on function public.hediye_kullan(text, text, text, text, boolean, boolean, boolean, boolean) from public, anon, authenticated;
grant execute on function public.hediye_kullan(text, text, text, text, boolean, boolean, boolean, boolean) to service_role;

-- Ödeme kesinleşince: hediyede davetiye, hediye üyelikte kod
create or replace function public.bilet_onayla_(p_id bigint, p_veren uuid)
  returns jsonb language plpgsql security definer set search_path = public as $$
declare
  i bilet_istekleri;
  k jsonb;
  e etkinlikler;
  yeni_kod text;
  kodlar text[];
  satirlar text[] := '{}';
  toplam_adet int := 0;
  kasa_ kasa;
  odeme_ odeme_yolu;
  h jsonb;
  h_kod text;
  veri jsonb;
begin
  select * into i from bilet_istekleri where id = p_id for update;
  kasa_ := case when i.odeme_yolu = 'nakit' then 'nakit'::kasa else 'banka'::kasa end;
  odeme_ := case i.odeme_yolu when 'nakit' then 'elden'::odeme_yolu when 'kart' then 'kart'::odeme_yolu else 'havale'::odeme_yolu end;
  h := i.hediye;
  if i.tur = 'uyelik' then
    -- Hediye üyelik: para şimdi gelir yazılır; kod kullanılınca yalnız üyelik uzar (ikinci gelir yazılmaz)
    loop
      h_kod := 'FC-H-' || substr(yeni_bilet_kodu(), 6) || substr(yeni_bilet_kodu(), 6);
      exit when not exists (select 1 from uyelik_hediyeleri x where x.kod = h_kod);
    end loop;
    insert into uyelik_hediyeleri (kod, istek_id, gun, son_tarih) values (h_kod, i.id, 30, istanbul_bugun() + 365);
    insert into muhasebe_hareketleri (tarih, tur, tutar, kasa, kategori, aciklama, belge, otomatik, odeme)
      values (istanbul_bugun(), 'gelir', i.tutar, kasa_, 'Aidat', 'Hediye üyelik · ' || i.ad, 'hediye:' || i.id, true, odeme_);
    update bilet_istekleri set durum = 'onaylandi', sonuc = 'Hediye kodu ' || h_kod, karar_at = now(), karar_veren = p_veren where id = i.id;
    perform eposta_ekle('hediye_uyelik', coalesce(h ->> 'eposta', i.eposta), jsonb_build_object('ad', h ->> 'alici', 'gonderen', i.ad,
      'baslik', hediye_basligi(h), 'mesaj', hediye_mesaji(h), 'kod', h_kod, 'sonTarih', to_char(istanbul_bugun() + 365, 'DD.MM.YYYY'),
      'hediyeLinki', 'https://www.forestcluburla.com/hediye/?kod=' || h_kod), 'hediye:' || i.id);
    if h ->> 'eposta' is not null then
      perform eposta_ekle('hediye_gonderildi', i.eposta, jsonb_build_object('ad', i.ad, 'alici', h ->> 'alici', 'aliciEposta', h ->> 'eposta',
        'hediye', 'Forest Club Urla üyeliği · 30 gün'), 'hediye_gonderildi:' || i.id);
    end if;
    return jsonb_build_object('durum', 'onaylandi', 'adet', 1);
  end if;
  for k in select * from jsonb_array_elements(i.kalemler) loop
    select * into e from etkinlikler where id = (k ->> 'etkinlik_id')::bigint for update;
    kodlar := '{}';
    for n in 1 .. (k ->> 'adet')::int loop
      loop
        yeni_kod := yeni_bilet_satis_kodu();
        exit when not exists (select 1 from biletler b where b.kod = yeni_kod);
      end loop;
      insert into biletler (kod, istek_id, etkinlik_id, ad) values (yeni_kod, i.id, e.id, coalesce(h ->> 'alici', i.ad));
      kodlar := kodlar || yeni_kod;
    end loop;
    update etkinlikler set satilan_bilet = satilan_bilet + (k ->> 'adet')::int where id = e.id;
    if (k ->> 'tutar')::numeric > 0 then
      insert into muhasebe_hareketleri (tarih, tur, tutar, kasa, kategori, etkinlik_id, aciklama, belge, otomatik, odeme)
        values (istanbul_bugun(), 'gelir', (k ->> 'tutar')::numeric, kasa_, 'Etkinlik katılım ücreti', e.id,
                'Bilet · ' || i.ad || ' · ' || (k ->> 'adet') || ' kişi', 'bilet:' || i.id, true, odeme_);
    end if;
    satirlar := satirlar || (e.ad || ' · ' || tr_tarih(e.tarih) || coalesce(' · ' || e.saat, '') || E'\n' || array_to_string(kodlar, E'\n'));
    toplam_adet := toplam_adet + (k ->> 'adet')::int;
  end loop;
  update bilet_istekleri set durum = 'onaylandi', sonuc = toplam_adet || ' bilet', karar_at = now(), karar_veren = p_veren where id = i.id;
  if h is null then
    perform eposta_ekle('bilet', i.eposta, jsonb_build_object('ad', i.ad, 'biletler', array_to_string(satirlar, E'\n\n')), 'bilet:' || i.id, i.uye_id);
  else
    perform eposta_ekle('hediye_bilet', coalesce(h ->> 'eposta', i.eposta), jsonb_build_object('ad', h ->> 'alici', 'gonderen', i.ad,
      'baslik', hediye_basligi(h), 'mesaj', hediye_mesaji(h), 'biletler', array_to_string(satirlar, E'\n\n')), 'hediye:' || i.id);
    if h ->> 'eposta' is not null then
      perform eposta_ekle('hediye_gonderildi', i.eposta, jsonb_build_object('ad', i.ad, 'alici', h ->> 'alici', 'aliciEposta', h ->> 'eposta',
        'hediye', regexp_replace(array_to_string(satirlar, E'\n'), E'\nFC-B-[A-Z0-9]+', '', 'g')), 'hediye_gonderildi:' || i.id);
    end if;
  end if;
  return jsonb_build_object('durum', 'onaylandi', 'adet', toplam_adet);
end $$;
revoke execute on function public.bilet_onayla_(bigint, uuid) from public, anon, authenticated;

-- Hediye bilet, davetiyesi giden kişinin "Randevularım"ında görünür; alanınkinde değil
create or replace function public.uye_biletlerim() returns table (kod text, etkinlik_id bigint, durum text)
  language sql stable security definer set search_path = public
  as $$
    with ben as (select id, eposta from uyeler where user_id = auth.uid())
    select b.kod, b.etkinlik_id, 'bilet'::text
      from biletler b join bilet_istekleri i on i.id = b.istek_id, ben
      where case when i.hediye ->> 'eposta' is not null then i.hediye ->> 'eposta' = ben.eposta
                 else i.uye_id = ben.id or lower(i.eposta) = ben.eposta end
        and b.durum is distinct from 'geldi'
    union all
    select null::text, (k ->> 'etkinlik_id')::bigint, 'inceleniyor'::text
      from bilet_istekleri i, ben, jsonb_array_elements(i.kalemler) k
      where (i.uye_id = ben.id or lower(i.eposta) = ben.eposta) and i.yuklendi and i.durum = 'bekliyor' and i.hediye is null
  $$;

-- İptal / erteleme: hediye biletin sahibine de haber
create or replace function public.etkinlik_durum_degistir(p_id bigint, p_durum text, p_yeni_tarih date, p_neden text,
                                                          p_duyuru text default null)
  returns jsonb language plpgsql security definer set search_path = public as $$
declare
  e etkinlikler;
  eski date;
  neden text := nullif(left(trim(coalesce(p_neden, '')), 300), '');
  duyuru text;
  mail int := 0;
  r record;
begin
  if not yonetici_mi() then raise exception 'Bu işlem yalnız yönetici içindir.'; end if;
  select * into e from etkinlikler where id = p_id for update;
  if e.id is null then raise exception 'Etkinlik bulunamadı.'; end if;
  eski := e.tarih;
  if p_durum = 'iptal' then
    update etkinlikler set durum = 'iptal', durum_neden = neden, durum_degisti_at = now() where id = e.id
      returning * into e;
  elsif p_durum = 'ertelendi' then
    if p_yeni_tarih is null or p_yeni_tarih < istanbul_bugun() then raise exception 'Yeni tarih bugün ya da sonrası olmalı.'; end if;
    if p_yeni_tarih = e.tarih then raise exception 'Yeni tarih eskisiyle aynı.'; end if;
    if exists (select 1 from etkinlikler where tarih = p_yeni_tarih and ad = e.ad and id <> e.id) then
      raise exception 'O tarihte aynı adla bir etkinlik zaten var.';
    end if;
    update etkinlikler set eski_tarih = e.tarih, tarih = p_yeni_tarih, durum = 'yayinda', durum_neden = neden,
                           durum_degisti_at = now()
      where id = e.id returning * into e;
  elsif p_durum = 'yayinda' then
    update etkinlikler set durum = 'yayinda', durum_neden = null, durum_duyuru = null, durum_degisti_at = now() where id = e.id
      returning * into e;
  else
    raise exception 'Geçersiz durum.';
  end if;
  if p_durum in ('iptal', 'ertelendi') then
    duyuru := coalesce(nullif(left(trim(coalesce(p_duyuru, '')), 2000), ''),
                       case when p_durum = 'iptal'
                            then tr_tarih(eski) || ' tarihli ' || e.ad || ' iptal edildi.'
                            else tr_tarih(eski) || ' tarihli ' || e.ad || ', ' || tr_tarih(e.tarih) || ' tarihine ertelendi. Kaydın yeni tarihe taşındı.' end);
    -- Duyuru etkinlikte saklanır: sitede kartta ve sayfasında kurdeleyle görünür (iptal kırmızı, erteleme sarı)
    update etkinlikler set durum_duyuru = left(duyuru, 300) where id = e.id;
    -- Aynı e-postaya tek mail (üye hem kayıtlı hem bilet almışsa)
    for r in select distinct on (lower(x.eposta)) x.* from (
               select 1 as oncelik, 'u' || u.id as anahtar, u.id as uye_id, u.ad, u.eposta from etkinlik_kayitlari k join uyeler u on u.id = k.uye_id
                 where k.etkinlik_id = e.id
               union all
               select 2, 't' || t.id, null, t.ad, t.eposta from tanisma_biletleri t where t.etkinlik_id = e.id and t.durum = 'bekliyor'
               union all
               select 3, 'b' || i.id, i.uye_id, i.ad, i.eposta from bilet_istekleri i
                 where (i.durum = 'onaylandi' or (i.durum = 'bekliyor' and i.yuklendi))
                   and exists (select 1 from jsonb_array_elements(i.kalemler) ik where (ik ->> 'etkinlik_id')::bigint = e.id)
               union all  -- hediye bileti: alacak kişiye de haber (yalnız davetiyesi gitmişse)
               select 4, 'h' || i.id, null, i.hediye ->> 'alici', i.hediye ->> 'eposta' from bilet_istekleri i
                 where i.durum = 'onaylandi' and i.hediye ->> 'eposta' is not null
                   and exists (select 1 from jsonb_array_elements(i.kalemler) ik where (ik ->> 'etkinlik_id')::bigint = e.id)
             ) x
             where x.eposta not like 'silindi-%'
             order by lower(x.eposta), x.oncelik loop
      if eposta_ekle('iptal', r.eposta, jsonb_build_object('ad', r.ad, 'etkinlik', e.ad, 'duyuru', duyuru),
                     'iptal:' || e.id || ':' || r.anahtar || ':' || extract(epoch from e.durum_degisti_at)::bigint, r.uye_id, e.id) is not null then
        mail := mail + 1;
      end if;
    end loop;
  end if;
  return jsonb_build_object('durum', e.durum, 'tarih', e.tarih, 'eski_tarih', e.eski_tarih,
                            'kisi', (select count(*) from etkinlik_kayitlari where etkinlik_id = e.id), 'mail', mail);
end $$;

create or replace function public.bilet_anonimlestir() returns trigger
  language plpgsql security definer set search_path = public as $$
begin
  update bilet_istekleri set ad = new.ad, eposta = new.eposta, tel = null where uye_id = new.id or eposta = old.eposta;
  update biletler set ad = new.ad where istek_id in (select id from bilet_istekleri where uye_id = new.id or eposta = new.eposta);
  -- Hediyeler: kişisel bilgi (alıcı adı, e-postası, not) kalmaz; bilet / kod geçerli kalır
  update biletler set ad = new.ad where istek_id in (select id from bilet_istekleri where lower(hediye ->> 'eposta') = old.eposta);
  update bilet_istekleri set hediye = '{"alici": "Silindi"}'::jsonb
    where hediye is not null and (uye_id = new.id or eposta = new.eposta or lower(hediye ->> 'eposta') = old.eposta);
  return new;
end $$;
revoke execute on function public.bilet_anonimlestir() from public, anon, authenticated;

insert into public.eposta_sablonlari (id, ad, ne_zaman, acik, gun, konu, metin, alanlar) values
('hediye_bilet', 'Hediye davetiyesi: bilet', 'Hediye bilet ödenince alacak kişiye gider. Karekod kendiliğinden eklenir.', true, null,
 '{gonderen} sana bir hediye gönderdi 🎁', '{baslik}

Merhaba {ad},

{gonderen} sana Forest Club Urla''da bir etkinlik hediye etti.

{mesaj}

{biletler}

Girişte karekodu göstermen yeterli.

See you under the trees.

Sevgiler,
Forest Club Urla
Gatherings in Nature. 🌲', array['ad', 'baslik', 'gonderen', 'mesaj', 'biletler']::text[]),
('hediye_uyelik', 'Hediye davetiyesi: üyelik', 'Hediye üyelik ödenince alacak kişiye gider.', true, null,
 '{gonderen} sana bir hediye gönderdi 🎁', '{baslik}

Merhaba {ad},

{gonderen} sana 30 günlük Forest Club Urla üyeliği hediye etti.

{mesaj}

Hediyeni açmak için düğmeye bas ve bilgilerini yaz; ödeme yapmadan üyeliğin başlar.

{hediyeLinki}

Hediye kodun: **{kod}**
Son kullanma günü: {sonTarih}

See you under the trees.

Sevgiler,
Forest Club Urla
Gatherings in Nature. 🌲', array['ad', 'baslik', 'gonderen', 'mesaj', 'kod', 'sonTarih', 'hediyeLinki']::text[]),
('hediye_gonderildi', 'Hediyen gönderildi', 'Hediye davetiyesi alacak kişiye gidince alana bilgi olarak gider.', true, null,
 'Hediyen yola çıktı 🎁', 'Merhaba {ad},

Ödemen onaylandı ve hediye davetiyen {alici} için {aliciEposta} adresine gönderildi.

{hediye}

Davetiye ulaşmazsa spam klasörüne de baksın; yine yoksa bize yaz.

Sevgiler,
Forest Club Urla
Gatherings in Nature. 🌲', array['ad', 'alici', 'aliciEposta', 'hediye']::text[])
on conflict (id) do nothing;
update public.eposta_sablonlari set varsayilan_konu = konu, varsayilan_metin = metin where varsayilan_konu is null;
