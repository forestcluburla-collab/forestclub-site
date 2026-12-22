// Kılavuz video kaydedici: gerçek panel telefon boyunda açılır, sahte sunucu yanıt verir (canlıya hiç istek gitmez).
// Her değişen kare tek tek çekilir, duran kareler süreyle uzatılır; ffmpeg birleştirir.
const { chromium } = require('playwright');
const fs = require('fs'); const path = require('path'); const os = require('os'); const { execFileSync } = require('child_process');
const { oturum } = require('../tarayici/yardim.js');
const { veri, gun } = require('./veri.js');
const KOK = path.join(__dirname, '../../deneme-site');
const SITE = 'https://www.forestcluburla.com';
const NPM = path.join(path.dirname(require.resolve('@supabase/supabase-js/package.json')), 'dist/umd/supabase.js');
const TUR = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.css': 'text/css', '.webp': 'image/webp', '.mp4': 'video/mp4' };
const FPS = 30;
const BOY = { width: 440, height: 956 };
const SAHNE = `<!doctype html><meta charset=utf-8><link href="https://fonts.googleapis.com/css2?family=Amatic+SC:wght@700&family=Figtree:wght@600;800&display=swap" rel=stylesheet>
<style>*{box-sizing:border-box}body{margin:0;width:440px;height:956px;overflow:hidden;background:#F6C945;position:relative;font-family:Figtree,sans-serif;color:#111}
#y{position:absolute;left:20px;right:20px;top:14px;height:84px;display:flex;align-items:center;gap:14px}#y i{font:800 22px Figtree;background:#111;color:#C9E33A;min-width:46px;height:46px;border-radius:50%;display:flex;align-items:center;justify-content:center}#y b{font:800 21px/1.2 Figtree}
#c{position:absolute;left:0;bottom:0;height:7px;background:#111;width:0}
#t{position:absolute;left:19px;top:108px;width:402px;height:826px;border:6px solid #111;border-radius:30px;overflow:hidden;background:#fff;box-shadow:7px 7px 0 #111}
iframe{width:390px;height:814px;border:0;background:#fff;display:block}
#k{position:absolute;border:3px solid #F0562B;border-radius:12px;opacity:0;box-shadow:0 0 0 2000px rgba(17,17,17,.42);pointer-events:none}
#p{position:absolute;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;background:rgba(240,86,43,.55);border:3px solid #fff;box-shadow:0 2px 10px rgba(0,0,0,.4);opacity:0;pointer-events:none}
#d{position:absolute;inset:0;background:rgba(0,0,0,.45);display:none;align-items:center;justify-content:center}#d div{background:#fff;border-radius:18px;width:326px;padding:20px;font:600 16px/1.4 Figtree}#d p{margin:0 0 12px}#d u{display:block;text-decoration:none;border:1.5px solid #bbb;border-radius:8px;padding:9px;margin-bottom:12px;font-size:15px}#d s{display:flex;text-decoration:none;justify-content:flex-end;gap:26px;color:#0A66C2;font-weight:800}
.kart{position:absolute;inset:0;background:#F6C945;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:0 34px;gap:18px}.kart img{width:170px}.kart h1{font:700 70px/.98 'Amatic SC';margin:0}.kart p{font:600 21px/1.4 Figtree;margin:0}#son{background:#C9E33A;transform:translateY(100%)}#son em{font:800 54px Figtree;width:104px;height:104px;border-radius:50%;background:#111;color:#C9E33A;display:flex;align-items:center;justify-content:center}</style>
<div id=y><i></i><b></b></div><div id=t><iframe id=f></iframe><div id=k></div><div id=p></div><div id=d><div><p></p><u></u><s><span>Vazgeç</span><span>Tamam</span></s></div></div></div><div id=c></div>
<div class=kart id=bas><img src="/_blob/1446f01d4f1e77e517c2b5c1ed9e8882.png"><h1></h1><p></p></div><div class=kart id=son><em>✓</em><h1></h1><p></p></div>`;

async function kaydet(tarayici, ad, senaryo, { cikti, baslik = '', alt = '', son = 'Tamamdır!', sonAlt = '', oturumlu = 'aal2', yol = '/yonetim/' } = {}) {
  const sab = JSON.parse(fs.readFileSync(path.join(__dirname, 'sablonlar.json'), 'utf8'));
  const { t, rpc } = veri(sab);
  const ctx = await tarayici.newContext({ viewport: BOY, deviceScaleFactor: 720 / 440, locale: 'tr-TR', timezoneId: 'Europe/Istanbul' });
  const hatalar = [];
  await ctx.addInitScript(([s]) => { try { localStorage.setItem('fc_cerez', 'hayir'); localStorage.setItem('fc_xmas_kapali', '1'); if (s) localStorage.setItem('sb-gflabqnazkstsyafzdmn-auth-token', s);
    navigator.clipboard.writeText = () => Promise.resolve(); navigator.share = undefined; window.open = () => null; } catch (e) {} }, [oturumlu ? oturum('yon-1', 'pelin@ornek.com', oturumlu, oturumlu === 'aal1' ? [{ id: 'f1', factor_type: 'totp', status: 'verified', friendly_name: 'Forest Club' }] : undefined) : null]);
  await ctx.route('**/*', async (r) => {
    const q = r.request(); const u = new URL(q.url()); const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'access-control-expose-headers': 'content-range' };
    const json = (b, d = 200, h = {}) => r.fulfill({ status: d, contentType: 'application/json', headers: { ...cors, ...h }, body: JSON.stringify(b) });
    if (/fonts\.g/.test(u.host)) return r.continue();
    if (u.host === 'cdn.jsdelivr.net') return /supabase/.test(u.pathname) ? r.fulfill({ contentType: TUR['.js'], headers: cors, body: fs.readFileSync(NPM) }) : r.abort();
    if (u.origin === SITE) {
      if (u.pathname === '/__kayit') return r.fulfill({ contentType: TUR['.html'], body: SAHNE });
      if (u.pathname.startsWith('/__afis/')) return r.fulfill({ contentType: 'image/png', body: fs.readFileSync(path.join(__dirname, 'afis', `${{ 10: 2, 11: 0, 12: 1 }[path.parse(u.pathname).name] ?? 3}.png`)) });
      let f = path.join(KOK, decodeURIComponent(u.pathname)); if (u.pathname.endsWith('/')) f += 'index.html';
      return fs.existsSync(f) ? r.fulfill({ contentType: TUR[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) }) : r.fulfill({ status: 404, body: '' });
    }
    if (!/supabase\.co$/.test(u.host)) return r.abort();
    if (q.method() === 'OPTIONS') return r.fulfill({ status: 200, headers: cors });
    if (u.pathname.startsWith('/auth/')) return json(/user/.test(u.pathname) ? { id: 'yon-1', email: 'pelin@ornek.com', aud: 'authenticated', role: 'authenticated', factors: [{ id: 'f1', factor_type: 'totp', status: 'verified', friendly_name: 'Forest Club yönetim' }] } : {});
    if (u.pathname.startsWith('/storage/')) return q.method() === 'GET' || q.method() === 'HEAD' ? r.fulfill({ contentType: 'image/png', headers: cors, body: fs.readFileSync(path.join(__dirname, 'afis/3.png')) }) : json({ Key: 'x', path: 'x' });
    let g = null; try { g = q.postDataJSON(); } catch (e) { /* gövde yok */ }
    const son = u.pathname.split('/').pop();
    if (u.pathname.includes('/rpc/')) { if (!rpc[son]) { hatalar.push(`rpc yok: ${son}`); return json({ message: `rpc yok ${son}` }, 404); } return json(rpc[son](g || {})); }
    if (!t[son]) { hatalar.push(`tablo yok: ${son}`); t[son] = []; }
    const uyar = (x) => [...u.searchParams].every(([k, v]) => { if (['select', 'order', 'offset', 'limit', 'columns', 'on_conflict'].includes(k)) return true; const m = /^(not\.)?(eq|neq|gte|lte|gt|lt|in|is)\.(.*)$/.exec(v); if (!m) return true;
      const a = String(x[k]); const s = m[2] === 'eq' ? a === m[3] : m[2] === 'neq' ? a !== m[3] : m[2] === 'gte' ? a >= m[3] : m[2] === 'lte' ? a <= m[3] : m[2] === 'gt' ? a > m[3] : m[2] === 'lt' ? a < m[3] : m[2] === 'in' ? m[3].slice(1, -1).split(',').includes(a) : a === m[3]; return m[1] ? !s : s; });
    let sonuc;
    if (q.method() === 'POST') { sonuc = (Array.isArray(g) ? g : [g]).map((x) => ({ id: 1000 + t[son].length, created_at: new Date().toISOString(), aktif: true, acik: false, kullanilan: 0, anahtar: 'a1b2c3d4', durum: 'yayinda', ...x })); t[son].push(...sonuc); }
    else { sonuc = t[son].filter(uyar); if (q.method() === 'PATCH') sonuc.forEach((x) => Object.assign(x, g)); if (q.method() === 'DELETE') t[son] = t[son].filter((x) => !uyar(x)); }
    if ((q.headers().accept || '').includes('vnd.pgrst.object')) return sonuc.length ? json(sonuc[0]) : json({ code: 'PGRST116', message: 'yok' }, 406);
    return json(sonuc, 200, { 'content-range': `0-${sonuc.length - 1}/${sonuc.length}` });
  });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => hatalar.push(e.message));
  let diyalog = '';
  page.on('dialog', (d) => d.accept(diyalog || undefined));
  await page.goto(`${SITE}/__kayit`);
  await page.evaluate((y) => { document.getElementById('f').src = y; }, yol);
  const f = page.frameLocator('#f');
  const klasor = fs.mkdtempSync(path.join(os.tmpdir(), 'fck-')); const kareler = []; let no = 0;
  const kare = async (n = 1) => { const y = path.join(klasor, `${no}.jpg`); no += 1; await page.screenshot({ path: y, type: 'jpeg', quality: 88 }); kareler.push([y, n / FPS]); };
  const bekle = (ms) => page.waitForTimeout(ms);
  const stil = () => page.evaluate(() => { const d = document.getElementById('f').contentDocument; if (!d || d.getElementById('__k')) return; const s = d.createElement('style'); s.id = '__k'; s.textContent = '*{scrollbar-width:none!important;caret-color:transparent!important;animation:none!important;transition:none!important;scroll-behavior:auto!important}'; d.head.append(s); });
  let adimNo = 0; let parmak = null;
  const s = {
    f, page, gun, t, bekle, kare,
    yazi: async (metin, rozet) => { adimNo += 1; const [a, b] = [metin, rozet || String(adimNo)]; await stil();
      for (const o of [0.35, 0.7, 1]) { await page.evaluate(([m, n, k]) => { document.querySelector('#y i').textContent = n; document.querySelector('#y b').textContent = m; const y = document.getElementById('y'); y.style.opacity = k; y.style.transform = `translateX(${(1 - k) * 24}px)`; }, [a, b, o]); await kare(1); } },
    dur: async (sn = 1.2) => { await stil(); await kare(Math.round(sn * FPS)); },
    _kutu: async (l) => { const b = await l.boundingBox(); if (!b) throw new Error('görünmüyor'); return { x: b.x - 25, y: b.y - 114, width: b.width, height: b.height }; },
    goster: async (l, sn = 1.6) => { await s._git(l); const b = await s._kutu(l);
      for (const o of [0.5, 1]) { await page.evaluate(([x, op]) => { const u = Math.max(3, x.y - 5); const sol = Math.max(3, x.x - 5); document.getElementById('k').style.cssText = `left:${sol}px;top:${u}px;width:${Math.min(387 - sol, x.width + 10)}px;height:${Math.min(811 - u, x.y + x.height + 5 - u)}px;opacity:${op}`; }, [b, o]); await kare(o === 1 ? Math.round(sn * FPS) : 2); }
      await page.evaluate(() => { document.getElementById('k').style.opacity = 0; }); },
    _git: async (l) => { await stil(); await l.waitFor({ state: 'visible', timeout: 8000 });
      const [a, b] = await l.evaluate((e) => { const r = e.getBoundingClientRect(); const w = e.ownerDocument.defaultView; const ust = r.height > 600 ? 70 : (w.innerHeight - r.height) / 2; if (r.top > 60 && r.bottom < w.innerHeight - 90) return [w.scrollY, w.scrollY]; const mx = e.ownerDocument.documentElement.scrollHeight - w.innerHeight; return [w.scrollY, Math.max(0, Math.min(mx, w.scrollY + r.top - ust))]; });
      if (Math.abs(b - a) > 3) { const N = Math.min(26, 14 + Math.round(Math.abs(b - a) / 200)); for (let i = 1; i <= N; i += 1) { const p = i / N; const y = a + (b - a) * (p < 0.5 ? 4 * p ** 3 : 1 - ((-2 * p + 2) ** 3) / 2); await page.evaluate((v) => document.getElementById('f').contentWindow.scrollTo(0, v), y); await kare(1); } }
      await l.evaluate((e) => { let p = e.parentElement; while (p) { if (p.scrollWidth > p.clientWidth + 2 && getComputedStyle(p).overflowX !== 'visible') { const r = e.getBoundingClientRect(); const q = p.getBoundingClientRect(); if (r.right > q.right || r.left < q.left) p.scrollLeft += r.left - q.left - 40; } p = p.parentElement; } }); },
    _parmak: async (l) => { const b = await s._kutu(l); const X = b.x + (b.width > 260 ? b.width * 0.5 : b.width * 0.62); const Y = Math.min(b.y + b.height * 0.6, 800); const e = parmak || { x: 330, y: 780 };
      for (let i = 1; i <= 12; i += 1) { const p = 1 - (1 - i / 12) ** 3; await page.evaluate(([x, y, o]) => { document.getElementById('p').style.cssText = `left:${x}px;top:${y}px;opacity:${o}`; }, [e.x + (X - e.x) * p, e.y + (Y - e.y) * p, Math.min(1, i / 4)]); await kare(1); }
      for (const z of [0.86, 0.7, 0.7, 0.86, 1]) { await page.evaluate((k) => { document.getElementById('p').style.transform = `scale(${k})`; }, z); await kare(1); } parmak = { x: X, y: Y }; },
    _birak: async () => { await page.evaluate(() => { document.getElementById('p').style.opacity = 0; }); },
    bas: async (l, { sonra = 1, tikla = true, pencere } = {}) => { await s._git(l); await s.goster(l, 0.55); await s._parmak(l); await s._birak(); if (pencere) await s.pencere(...pencere);
      if (tikla) await l.click({ timeout: 6000 }); await bekle(320); await stil(); await kare(Math.max(1, Math.round(sonra * FPS))); },
    yaz: async (l, metin, { sonra = 0.4 } = {}) => { await s._git(l); await s.goster(l, 0.4); const n = Math.min(30, metin.length); for (let i = 1; i <= n; i += 1) { await l.fill(metin.slice(0, Math.round(metin.length * i / n))); await kare(1); } await kare(Math.round(sonra * FPS) || 1); },
    sec: async (l, deger, { sonra = 0.7 } = {}) => { await s.bas(l, { sonra: 0.1, tikla: false }); await l.selectOption(deger); await bekle(150); await kare(Math.round(sonra * FPS)); },
    tarih: async (l, deger) => { await s.bas(l, { sonra: 0.1, tikla: false }); await l.fill(deger); await bekle(150); await kare(20); },
    dosya: async (l, dosyalar, hedef) => { await s.bas(hedef || l, { sonra: 0.1, tikla: false }); await l.setInputFiles(dosyalar); await bekle(900); await kare(30); },
    pencere: async (metin, girdi, sn = 2.4) => { diyalog = girdi || ''; await page.evaluate(([m, g]) => { const d = document.getElementById('d'); d.style.display = 'flex'; d.querySelector('p').textContent = m; const u = d.querySelector('u'); u.style.display = g ? 'block' : 'none'; u.textContent = g || ''; }, [metin, girdi]); await kare(Math.round(sn * FPS)); await page.evaluate(() => { document.getElementById('d').style.display = 'none'; }); },
    sekme: async (ad2) => { await s.yazi(`Menüden “${ad2}”e dokun`); await s.bas(s.dugme(ad2), { sonra: 0.7 }); await bekle(300); },
    dugme: (ad2, i = 0, kok = f) => kok.locator('button:visible').filter({ hasText: ad2 instanceof RegExp ? ad2 : new RegExp(`^\\s*${ad2.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`) }).nth(i),
    alan: (ad2, i = 0, kok = f) => kok.getByLabel(ad2).filter({ visible: true }).nth(i),
    kart: (ad2, dugmeAd) => f.locator('h3:visible, strong:visible, b:visible, span:visible, p:visible').filter({ hasText: ad2 }).first().locator(`xpath=ancestor::*[.//button[normalize-space()="${dugmeAd}"]][1]`),
  };
  try {
    if (yol === '/yonetim/' && oturumlu === 'aal2') await f.getByText('Üyelik ödemeleri').first().waitFor({ timeout: 20000 });
    await bekle(600); await stil(); await page.evaluate(() => document.fonts.ready);
    await page.evaluate(([b, a, x, y]) => { document.querySelector('#bas h1').textContent = b; document.querySelector('#bas p').textContent = a; document.querySelector('#son h1').textContent = x; document.querySelector('#son p').textContent = y; }, [baslik, alt, son, sonAlt]);
    await page.waitForFunction(() => [...document.images].every((i) => i.complete)); await page.evaluate(() => Promise.all(['700 70px "Amatic SC"', '800 21px Figtree', '600 21px Figtree'].map((x) => document.fonts.load(x, 'ığş'))));
    for (let i = 1; i <= 8; i += 1) { await page.evaluate((p) => { const h = document.querySelector('#bas img'); h.style.transform = `translateY(${-26 * Math.sin(p * Math.PI)}px)`; }, i / 8); await kare(1); } await kare(38);
    const ilk = kareler.length;
    let acildi = false; const eski = s.yazi; s.yazi = async (...a) => { if (acildi) return eski(...a); acildi = true; adimNo += 1; await page.evaluate(([m, n]) => { document.querySelector('#y i').textContent = n; document.querySelector('#y b').textContent = m; }, [a[0], a[1] || '1']);
      for (let i = 1; i <= 12; i += 1) { await page.evaluate((p) => { document.getElementById('bas').style.transform = `translateY(${-100 * p}%)`; }, 1 - (1 - i / 12) ** 3); await kare(1); } await kare(14); return null; };
    await senaryo(s);
    for (let i = 1; i <= 12; i += 1) { await page.evaluate((p) => { document.getElementById('son').style.transform = `translateY(${100 - 100 * p}%)`; }, 1 - (1 - i / 12) ** 3); await kare(1); } await kare(50); void ilk;
    const listeY = path.join(klasor, 'l.txt');
    fs.writeFileSync(listeY, kareler.map(([y, d]) => `file '${y}'\nduration ${d.toFixed(4)}`).join('\n') + `\nfile '${kareler[kareler.length - 1][0]}'\n`);
    fs.mkdirSync(cikti, { recursive: true });
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', listeY, '-vf', `fps=${FPS},scale=720:-2,format=yuv420p`, '-c:v', 'libx264', '-preset', 'slow', '-crf', '29', '-tune', 'animation', '-movflags', '+faststart', path.join(cikti, `${ad}.mp4`)]);
    // kapak: başlık kartı
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', kareler[8][0], '-vf', 'scale=360:-2', '-q:v', '6', path.join(cikti, `${ad}.jpg`)]);
    fs.copyFileSync(kareler[kareler.length - 1][0], path.join(klasor, 'son.jpg'));
    if (process.env.EKRAN) fs.copyFileSync(kareler[kareler.length - 1][0], path.join(process.env.EKRAN, `${ad}.jpg`));
    return { ad, sure: kareler.reduce((a, [, d]) => a + d, 0), boyut: fs.statSync(path.join(cikti, `${ad}.mp4`)).size, hatalar: [...new Set(hatalar)] };
  } catch (h) {
    if (process.env.EKRAN) await page.screenshot({ path: path.join(process.env.EKRAN, `HATA_${ad}.png`) }).catch(() => {});
    return { ad, hata: h.message.split('\n').slice(0, 3).join(' '), hatalar };
  } finally { await ctx.close(); fs.rmSync(klasor, { recursive: true, force: true }); }
}
module.exports = { kaydet, chromium };
