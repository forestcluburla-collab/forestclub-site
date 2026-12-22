// Forest Club Urla · hediye sayfası (/hediye/): bilet ya da 30 günlük üyelik hediye etme (kart / havale + dekont) ve
// davetiyedeki üyelik kodunu kullanma (/hediye/?kod=FC-H-…). Tutar ve kurallar sunucuda (hediye_istegi_ac, hediye_kullan).
(async () => {
  const kok = document.getElementById('kok');
  const { sb, bugun } = window.FC_ORTAK;
  const A = window.FC_AYAR;
  const kac = (x) => String(x == null ? '' : x).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const TL = (n) => `${Number(n).toLocaleString('tr-TR')} TL`;
  const trTarih = (t) => new Date(`${t}T12:00:00`).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' });
  const ara = new URLSearchParams(location.search);
  const $ = (s) => kok.querySelector(s);
  const hataYaz = (m) => { const h = $('.hata'); h.textContent = m || ''; h.hidden = !m; if (m) h.scrollIntoView({ block: 'center' }); };
  const alan = (ad, etiket, ozellik = '', not = '') => `<label class="alan">${etiket}${not ? `<small>${not}</small>` : ''}<input name="${ad}" ${ozellik}></label>`;
  const bitti = (baslik, metin) => { kok.innerHTML = `<h1>${baslik}</h1><div class="kart" role="status"><p>${metin}</p><a class="dugme" href="/">Ana sayfaya dön</a></div>`; scrollTo(0, 0); };
  // Düğme: iş sürerken kapalı (çift gönderim olmasın), hata formun üstünde
  async function gonder(dugme, is) {
    const yazi = dugme.textContent;
    hataYaz(''); dugme.disabled = true; dugme.textContent = 'Hazırlanıyor…';
    try { await is(); } catch (h) { if (dugme.isConnected) hataYaz(h.message); } finally { dugme.disabled = false; dugme.textContent = yazi; }
  }

  // ---------- Hediye üyelik kodunu kullan ----------
  if (ara.has('kod')) {
    kok.innerHTML = `<h1>Hediyeni aç 🎁</h1><p>30 günlük Forest Club Urla üyeliğin hazır. Bilgilerini yaz, ödeme yapmadan başlasın.</p>
      <form class="kart" novalidate>
        ${alan('kod', 'Hediye kodu *', `value="${kac(ara.get('kod'))}" autocomplete="off" required`)}
        ${alan('ad', 'Ad Soyad *', 'autocomplete="name" required')}
        ${alan('eposta', 'E-posta *', 'type="email" autocomplete="email" required', 'Zaten üyeysen üyelik e-postanı yaz; 30 gün kalan süreye eklenir.')}
        ${alan('tel', 'Telefon *', 'type="tel" autocomplete="tel" required')}
        <label class="onay"><input type="checkbox" name="kosul"><span><a href="/uyelik-kosullari/" target="_blank" rel="noopener">Üyelik koşullarını</a> okudum, kabul ediyorum. *</span></label>
        <label class="onay"><input type="checkbox" name="dogal"><span><a href="/dogal-alan/" target="_blank" rel="noopener">Doğal alan riskleri ve katılım beyanını</a> kabul ediyorum. *</span></label>
        <label class="onay"><input type="checkbox" name="kvkk"><span><a href="/gizlilik/" target="_blank" rel="noopener">KVKK aydınlatma metnini</a> okudum, onaylıyorum. *</span></label>
        <label class="onay"><input type="checkbox" name="foto"><span>Etkinliklerde fotoğraf ve videoda görünmeme izin veriyorum (isteğe bağlı).</span></label>
        <p class="hata" role="alert" hidden></p>
        <button class="dugme">Üyeliğimi başlat</button>
      </form>`;
    const f = $('form');
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      gonder(f.querySelector('.dugme'), async () => {
        const v = Object.fromEntries(new FormData(f));
        if (!v.kod.trim() || v.ad.trim().length < 3 || !v.eposta.trim() || !v.tel.trim()) throw new Error('Yıldızlı alanları doldur.');
        if (!f.kosul.checked || !f.dogal.checked || !f.kvkk.checked) throw new Error('Devam etmek için üç metni de onayla.');
        await window.FCSHediyeKullan({ kod: v.kod, ad: v.ad, eposta: v.eposta, tel: v.tel, kosul: true, dogal: true, kvkk: true, foto: f.foto.checked });
        history.replaceState(null, '', '/hediye/');
        bitti('Aramıza hoş geldin! 🌲', `Üyeliğin başladı. Giriş bilgilerini <strong>${kac(v.eposta)}</strong> adresine gönderdik; gelmezse spam klasörüne de bak.`);
      });
    });
    return;
  }
  // Shopier'den aynı sekmede dönüş (Instagram içi tarayıcı)
  if (location.hash === '#tamam') {
    return bitti('Teşekkürler! 🎁', 'Ödemen bize ulaşınca hediye davetiyesi e-postayla gider; birkaç dakika sürebilir. Gelmezse spam klasörüne de bak.');
  }

  // ---------- Hediye et ----------
  const [etk, dol, ayr, oturum] = await Promise.all([
    sb.from('etkinlikler').select('*').eq('durum', 'yayinda').order('tarih', { ascending: false }).limit(1000),
    sb.rpc('etkinlik_doluluk').then((r) => r.data || [], () => []),
    sb.from('ayarlar').select('anahtar, deger'),
    sb.auth.getSession().then((r) => r.data.session, () => null),
  ]);
  if (etk.error) throw new Error('bağlantı kurulamadı, sayfayı yenile');
  const ayar = Object.fromEntries((ayr.data || []).map((x) => [x.anahtar, x.deger]));
  const aidat = Number(ayar.aidat) || 3000;
  const kartAcik = ayar.kart_odeme === true;
  const doluluk = new Map(dol.map((x) => [x.etkinlik_id, x.kayitli || 0]));
  const etkler = etk.data.filter((e) => e.tarih >= bugun() && Number(e.bilet_fiyati) > 0)
    .map((e) => ({ ...e, kalan: e.kontenjan - (doluluk.get(e.id) || 0) - e.satilan_bilet }))
    .filter((e) => e.kalan > 0).sort((a, b) => a.tarih.localeCompare(b.tarih));
  const secili = Number(ara.get('etkinlik'));
  const uyelikle = ara.get('tur') === 'uyelik' || !etkler.length;

  kok.innerHTML = `<h1>Hediye et 🎁</h1><p>Sevdiğin birine ormanda bir gün ya da bir ay hediye et. Ödemenden sonra notunla birlikte davetiyesi e-postayla gider.</p>
    <form class="kart" novalidate>
      <fieldset class="secim" aria-label="Ne hediye ediyorsun?">
        <label><input type="radio" name="tur" value="bilet" ${uyelikle ? '' : 'checked'} ${etkler.length ? '' : 'disabled'}>Etkinlik bileti<small>${etkler.length ? 'Etkinliği sen seç' : 'Şu an satışta etkinlik yok'}</small></label>
        <label><input type="radio" name="tur" value="uyelik" ${uyelikle ? 'checked' : ''}>1 aylık üyelik<small>${TL(aidat)} · 1 yıl içinde başlatır</small></label>
      </fieldset>
      <div class="bilet" style="display:grid;grid-template-columns:1fr 92px;gap:10px">
        <label class="alan" style="min-width:0">Etkinlik *<select name="etkinlik">${etkler.map((e) => `<option value="${e.id}" ${e.id === secili ? 'selected' : ''}>${kac(e.ad)} · ${kac(trTarih(e.tarih))} · ${TL(e.bilet_fiyati)}</option>`).join('')}</select></label>
        <label class="alan">Kişi<select name="adet"></select></label>
      </div>
      <h2>Kime?</h2>
      ${alan('alici', 'Hediye edeceğin kişinin adı *', 'maxlength="80" autocomplete="off"')}
      ${alan('alici_eposta', 'Onun e-postası (isteğe bağlı)', 'type="email" autocomplete="off"', 'Yazarsan davetiye doğrudan ona gider. Boş bırakırsan sana gelir, istediğin gün sen iletirsin.')}
      <label class="alan">Notun (isteğe bağlı)<textarea name="not" maxlength="300" placeholder="Doğum günün kutlu olsun, çiçek gibi bir yaş olsun"></textarea></label>
      <h2>Senin bilgilerin</h2>
      ${alan('ad', 'Ad Soyad *', 'autocomplete="name"')}
      ${alan('eposta', 'E-posta *', `type="email" autocomplete="email" value="${kac(oturum && oturum.user ? oturum.user.email : '')}"`)}
      ${alan('tel', 'Telefon *', 'type="tel" autocomplete="tel"')}
      <fieldset class="secim" aria-label="Ödeme yöntemi">
        ${kartAcik ? '<label><input type="radio" name="yol" value="kart" checked>Kart<small>Shopier ile güvenli ödeme</small></label>' : ''}
        <label><input type="radio" name="yol" value="havale" ${kartAcik ? '' : 'checked'}>Havale / EFT<small>Dekontunu yüklersin</small></label>
      </fieldset>
      <label class="onay"><input type="checkbox" name="kvkk"><span><a href="/mesafeli-satis/" target="_blank" rel="noopener">Mesafeli satış sözleşmesini</a>, <a href="/teslimat-iade/" target="_blank" rel="noopener">teslimat ve iade şartlarını</a> ve <a href="/gizlilik/" target="_blank" rel="noopener">KVKK metnini</a> okudum, onaylıyorum. Hediye edeceğim kişinin bilgileri yalnız davetiye için kullanılır. *</span></label>
      <div class="toplam"><span>Toplam</span><span class="tutar"></span></div>
      <p class="hata" role="alert" hidden></p>
      <button class="dugme"></button>
    </form>`;
  const f = $('form');
  const secim = () => etkler.find((e) => e.id === Number(f.etkinlik.value));
  const ciz = (e) => {
    const bilet = f.tur.value === 'bilet';
    $('.bilet').style.display = bilet ? 'grid' : 'none';
    if (bilet && (!e || e.target.name === 'etkinlik' || !f.adet.options.length)) {
      f.adet.innerHTML = Array.from({ length: Math.min(10, secim().kalan) }, (_, i) => `<option>${i + 1}</option>`).join('');
    }
    $('.tutar').textContent = TL(bilet ? secim().bilet_fiyati * Number(f.adet.value) : aidat);
    $('.dugme').textContent = f.yol.value === 'kart' ? 'Kartla öde' : 'Devam et · havale / EFT';
  };
  ciz();
  f.addEventListener('change', ciz);

  const davetiyeYazi = (v) => (v.alici_eposta ? `Davetiye <strong>${kac(v.alici_eposta)}</strong> adresine gider.` : `Davetiye <strong>${kac(v.eposta)}</strong> adresine gelir; hediyeni istediğin zaman iletebilirsin.`);
  const tamam = (v) => bitti('Hediyen hazır! 🎁', `Ödemen alındı. ${davetiyeYazi(v)} Birkaç dakika sürebilir; gelmezse spam klasörüne de bakılsın.`);

  function kartBekle(h, v) {
    kok.innerHTML = `<h1>Ödemen bekleniyor…</h1><div class="kart"><p><strong>${TL(h.tutar)}</strong> ödemeni açılan Shopier penceresinde tamamla. Bu sayfayı kapatma; ödeme gelince burası kendiliğinden değişir.</p>
      <p class="hata" role="alert" hidden></p><a class="dugme" href="${kac(h.sayfa)}" target="shopier-odeme" rel="noopener">Ödeme penceresini aç</a></div>`;
    scrollTo(0, 0);
    const bas = Date.now();
    const t = setInterval(async () => {
      if (Date.now() - bas > 30 * 60 * 1000) { clearInterval(t); return; }
      const d = await window.FCSBiletDurum(h.id, v.eposta).catch(() => null);
      if (d === 'onaylandi') { clearInterval(t); tamam(v); }
      if (d === 'reddedildi') { clearInterval(t); hataYaz('Ödemen ulaştı ama hediyeni hazırlayamadık. Ayrıntıyı e-postana gönderdik; ücretin iade edilecek.'); }
    }, 4000);
  }
  function dekontAdimi(h, v) {
    kok.innerHTML = `<h1>Ödeme</h1><form class="kart" novalidate><div class="toplam" style="border:0;padding:0"><span>Ödenecek</span><span>${TL(h.tutar)}</span></div>
      <div class="kutu"><strong>Alıcı:</strong> ${kac(A.odeme.alici)}<br><strong>IBAN:</strong> ${kac(A.odeme.iban)}<br><span class="not">Açıklamaya adını ve soyadını yaz.</span></div>
      <label class="alan">Dekont (PDF ya da fotoğraf, en fazla 10 MB)<input type="file" accept=".pdf,image/*"></label>
      <p class="hata" role="alert" hidden></p><button class="dugme">Dekontu gönder</button></form>`;
    scrollTo(0, 0);
    const d = $('form');
    d.addEventListener('submit', (e) => {
      e.preventDefault();
      gonder($('.dugme'), async () => {
        await window.FCSBiletDekont(h, v.eposta, d.querySelector('input').files[0]);
        bitti('Dekontun bize ulaştı 🌲', `Ödemen onaylanınca hediye davetiyesi hazır. ${davetiyeYazi(v)}`);
      });
    });
  }

  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(f));
    ['alici', 'alici_eposta', 'not', 'ad', 'eposta', 'tel'].forEach((k) => { v[k] = v[k].trim(); });
    const eksik = !v.alici ? 'Hediye edeceğin kişinin adını yaz.' : !v.ad || !v.eposta || !v.tel ? 'Senin bilgilerinde yıldızlı alanları doldur.'
      : [v.eposta, v.alici_eposta].some((x) => x && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x)) ? 'E-postayı kontrol et.' : !f.kvkk.checked ? 'Devam etmek için metinleri onayla.' : '';
    if (eksik) return hataYaz(eksik);
    const pencere = v.yol === 'kart' ? window.FCShopierPencere() : null;  // tıklama anında açılmalı, sonra engellenir
    gonder($('.dugme'), async () => {
      try {
        const h = await window.FCSHediyeAc({ hediye_tur: v.tur, kalemler: v.tur === 'bilet' ? [{ etkinlik: Number(v.etkinlik), adet: Number(v.adet) }] : [],
          alici: v.alici, alici_eposta: v.alici_eposta, not: v.not, ad: v.ad, eposta: v.eposta, tel: v.tel, yol: v.yol, kvkk: true });
        if (v.yol !== 'kart') return dekontAdimi(h, v);
        kartBekle(h, v);
        window.FCShopierGit(pencere, h.sayfa);
      } catch (x) { if (pencere) pencere.close(); throw x; }
    });
  });
})().catch((h) => { document.getElementById('kok').textContent = `Sayfa açılamadı: ${h.message}`; });
