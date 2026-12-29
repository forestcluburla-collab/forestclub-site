-- ÖNİZLEME: Pelin'in açık canlı yayın onayı olmadan uygulama.
-- Yalnız yeni aidat tutarları. Eski ödemeler, dekontlar, açık ödeme istekleri ve üyelik bitişleri korunur.
update public.ayarlar set deger = '4000'::jsonb where anahtar = 'aidat';

alter table public.dekontlar alter column tutar set default coalesce(
  case when public.ayar('aidat') #>> '{}' ~ '^[0-9]+(\.[0-9]+)?$'
  then (public.ayar('aidat') #>> '{}')::numeric end, 4000);

-- Canlı iş kurallarının geri kalanını ve mevcut yetkileri değiştirmeden sadece yedek tutarı güncelle.
do $$
declare
  f regprocedure;
  tanim text;
  eski text := 'coalesce((ayar(''aidat''))::numeric, 3000)';
  yeni text := 'coalesce((ayar(''aidat''))::numeric, 4000)';
begin
  foreach f in array array[
    'public.odeme_istegi_ac(bigint)'::regprocedure,
    'public.hediye_istegi_ac(text,text,text,text,jsonb,jsonb,text,text,text)'::regprocedure
  ] loop
    tanim := pg_get_functiondef(f);
    if position(eski in tanim) = 0 then
      raise exception 'Beklenen aidat varsayılanı bulunamadı: %', f;
    end if;
    execute replace(tanim, eski, yeni);
  end loop;
end $$;
