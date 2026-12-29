// Forest Club Urla · dekont sayfası (deneme sitesi): yükleme ortak.js'teki FCSDekont ile.
// Aidat tutarı yönetimdeki ayardan (ayarlar.aidat) gelir; okunamazsa 4.000 TL varsayılan tutar kalır.
(async () => {
  const A = window.FC_AYAR;
  window.FCD_AIDAT = '4.000 TL';
  try {
    const { data } = await window.FC_ORTAK.sb.from('ayarlar').select('deger').eq('anahtar', 'aidat').maybeSingle();
    const aidat = Number(data && data.deger);
    if (aidat > 0) window.FCD_AIDAT = `${aidat.toLocaleString('tr-TR')} TL`;
  } catch (h) { /* ayar okunamadı: varsayılan tutar */ }
  await window.DC.bagla('/sayfalar/dekont.dc.html', document.getElementById('kok'), { varliklar: A.varliklar });
})().catch((h) => { document.getElementById('kok').textContent = `Sayfa açılamadı: ${h.message}`; });
