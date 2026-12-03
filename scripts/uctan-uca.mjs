// Uçtan uca deneme (CLAUDE.md §10; M3): gerçek Chrome'da (Playwright, sistemdeki Chrome; GPU açık) siteyi açar,
// 3D'yi ve şema görünümünü dener, ekran görüntüleri alır. Vitest'in dışında: çalışan bir sunucu ister.
//
// Kullanım (PowerShell, proje klasörü):
//   npm run build ; npx astro preview --port 4400       (ayrı pencerede)
//   npm run uctan-uca -- http://localhost:4400 C:\Users\asus\Projects\_gorseller\m3
// Görüntü klasörü verilirse ekran görüntüleri oraya yazılır (m3-<ne>-<1440|390>.png), indirilen CV'ler de.
// Her denetim ✓ / ✗ yazar; bir tane bile ✗ varsa çıkış kodu 1. Ortam: CHROME değişkeni Chrome'un yolu.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright-core';

const SITE = (process.argv[2] ?? 'http://localhost:4400').replace(/\/$/, '');
const GORSEL = process.argv[3];
/** görüntü adlarının eki (ör. -v2: önceki turun görüntüleri silinmesin) */
const EK = process.argv[4] ?? '';
const CHROME = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const MAVI_ORAN_SINIR = 0.001; // kroma ≥ 5 piksellerin en fazla %0,1'i 170°–270° bandında (§4.2)
if (GORSEL) mkdirSync(GORSEL, { recursive: true });

let basarisiz = 0;
/** @param {boolean} kosul @param {string} ad @param {unknown} [ayrinti] */
function denetle(kosul, ad, ayrinti) {
  if (!kosul) basarisiz++;
  console.log(`${kosul ? '✓' : '✗'} ${ad}${ayrinti === undefined ? '' : ` · ${typeof ayrinti === 'string' ? ayrinti : JSON.stringify(ayrinti)}`}`);
}
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));

const tarayici = await chromium.launch({ executablePath: CHROME, args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] });

/** @param {import('playwright-core').Page} p */
async function goruntu(p, ad, en) {
  if (!GORSEL) return null;
  const yol = join(GORSEL, `m3-${ad}-${en}${EK}.png`);
  await p.screenshot({ path: yol });
  return yol;
}

/** Ekranın mavi piksel oranı (kroma ≥ 5 olan piksellerin ne kadarının tonu 170°–270°). @param {import('playwright-core').Page} p */
async function maviOrani(p) {
  const png = (await p.screenshot()).toString('base64');
  return p.evaluate(async (b64) => {
    const bmp = await createImageBitmap(await (await fetch(`data:image/png;base64,${b64}`)).blob());
    const c = new OffscreenCanvas(bmp.width, bmp.height).getContext('2d');
    c.drawImage(bmp, 0, 0);
    const d = c.getImageData(0, 0, bmp.width, bmp.height).data;
    let renkli = 0;
    let mavi = 0;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i], g = d[i + 1], b = d[i + 2];
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b), k = mx - mn;
      if (k < 5) continue;
      renkli++;
      let h = mx === r ? ((g - b) / k) % 6 : mx === g ? (b - r) / k + 2 : (r - g) / k + 4;
      h *= 60;
      if (h < 0) h += 360;
      if (h >= 170 && h <= 270) mavi++;
    }
    return { oran: renkli ? mavi / renkli : 0, renkli };
  }, png);
}

const pcb = (p) => p.evaluate(() => ({ gorunum: document.documentElement.dataset.gorunum ?? null, hash: location.hash, ...document.querySelector('[data-pcb]')?.dataset }));
const acilisBitti = (p) => p.waitForFunction(() => document.querySelector('[data-pcb]')?.dataset.acilis === 'bitti', null, { timeout: 20000 });
/** Kamera oturana kadar (s değeri durunca) bekler */
async function otur(p) {
  let once = null;
  for (let i = 0; i < 40; i++) {
    await bekle(150);
    const s = (await pcb(p)).s;
    if (s === once) return s;
    once = s;
  }
  return once;
}
/** Bir DOM düğmesinin (tabela/çip) merkezine tıklar: data-hedef */
async function hedefeTikla(p, hedef) {
  const b = p.locator(`[data-hedefler] button[data-hedef="${hedef}"]`);
  await b.click({ timeout: 5000 });
}

// ════════════════════════════════════════════════════════════════ MASAÜSTÜ
async function masaustu() {
  console.log('\n── Masaüstü 1440×900 ──');
  const ctx = await tarayici.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
  const p = await ctx.newPage();
  const hatalar = [];
  p.on('pageerror', (e) => hatalar.push(String(e)));
  p.on('console', (m) => ['error', 'warning'].includes(m.type()) && hatalar.push(`${m.type()}: ${m.text()}`));
  await p.goto(`${SITE}/`);
  // açılışın ortası: sinyal bakır yolları yakarken (t ≈ 1,7 sn)
  await p.waitForFunction(() => Number(document.querySelector('[data-pcb]')?.dataset.acilisT ?? 0) >= 1.7, null, { timeout: 20000 }).catch(() => {});
  await goruntu(p, 'acilis', 1440);
  // açılış sürerken her karede data-acilis-t yazılır: değer varsa açılış oynadı (denetim anında bitmiş olabilir)
  denetle(Number((await pcb(p)).acilisT ?? 0) > 0, 'açılış "Kartı çalıştır" oynadı', (await pcb(p)).acilisT);
  await acilisBitti(p);
  denetle((await pcb(p)).gorunum === '3d', '3D açıldı');

  // İlk ziyarette rehber kendiliğinden açılır
  await p.waitForSelector('[data-tur]:not([hidden])', { timeout: 5000 }).catch(() => {});
  denetle(await p.isVisible('[data-tur]'), 'ilk ziyarette rehber (tanıtım turu) açıldı');
  await p.click('[data-tur-ileri]');
  await p.click('[data-tur-ileri]');
  await bekle(1200);
  await goruntu(p, 'rehber', 1440);
  await p.click('[data-tur-atla]');
  denetle(await p.evaluate(() => localStorage.getItem('pcbTur')) === '1', 'rehber görüldü olarak kaydedildi (localStorage)');
  await otur(p);
  await goruntu(p, 'ana-hat', 1440);
  denetle((await pcb(p)).panoOpaklik === '1.00', 'Hakkımda panosu hiçbir tabela/etiketin önüne düşmüyor (soluk değil)', (await pcb(p)).panoOpaklik);
  // Kol dinlenmede raya katlanır: tabelaların ve panonun önüne düşmez (1,3 sn hareketsizlik)
  await bekle(2200);
  const kolPikselleri = await p.evaluate(() => {
    const c = document.querySelector('[data-kol]');
    const x = c.getContext('2d').getImageData(0, Math.round(140 * devicePixelRatio), c.width, c.height - Math.round(140 * devicePixelRatio)).data;
    let n = 0;
    for (let i = 3; i < x.length; i += 4) if (x[i] > 20) n++;
    return n;
  });
  denetle(kolPikselleri === 0, 'dinlenmede kol rayın içine katlandı (140 px altında kol pikseli yok)', kolPikselleri);
  await goruntu(p, 'kol-dinlenme', 1440);
  const m1 = await maviOrani(p);
  denetle(m1.oran <= MAVI_ORAN_SINIR, 'ana hat: mavi piksel yok', `${(m1.oran * 100).toFixed(3)}%`);
  denetle(Number((await pcb(p)).cizim) <= 100, 'çizim çağrısı ≤ 100', (await pcb(p)).cizim);

  // Tekerlek yukarı = ileri
  const s0 = Number(await otur(p));
  for (let i = 0; i < 4; i++) await p.mouse.wheel(0, -200), await bekle(50);
  const s1 = Number(await otur(p));
  denetle(s1 > s0 + 5, 'tekerlek yukarı → ileri', `${s0} → ${s1}`);
  for (let i = 0; i < 2; i++) await p.mouse.wheel(0, 200), await bekle(50);
  const s2 = Number(await otur(p));
  denetle(s2 < s1, 'tekerlek aşağı → geri', `${s1} → ${s2}`);

  // Tabela → sapak; o sapağın tabelası gizli ve tıklanamaz
  await hedefeTikla(p, 'tabela-projeler');
  await bekle(2500);
  let d = await pcb(p);
  denetle(d.mod === 'sapak' && d.hash === '#projeler', 'tabelaya tıklayınca Projeler sapağına girildi', d.hash);
  denetle(await p.locator('[data-hedef="tabela-projeler"]').isHidden(), 'sapaktayken o sapağın tabelası gizli (tıklanmaz)');

  // Çip → kol kartı getirir
  await hedefeTikla(p, 'projeler-yildiz-takip');
  await p.waitForFunction(() => document.querySelector('[data-pcb]')?.dataset.acikKart === 'projeler-yildiz-takip', null, { timeout: 8000 }).catch(() => {});
  await bekle(400);
  d = await pcb(p);
  denetle(d.acikKart === 'projeler-yildiz-takip' && d.hash === '#projeler-yildiz-takip', 'çipe tıklayınca kol kartı getirdi; adres #projeler-yildiz-takip', d.hash);
  const kutu = await p.locator('[data-kart]').boundingBox();
  denetle(!!kutu && kutu.x >= 0 && kutu.y >= 0 && kutu.x + kutu.width <= 1440 && kutu.y + kutu.height <= 900, 'kart ekrana sığıyor', kutu);
  denetle((await p.locator('[data-kart-demo] a').getAttribute('href')) === 'https://claude.ai/artifact/EwRFr91qokqkKHa9dAEY6E', 'Yıldız Takip kartında "Simülasyonu aç ↗"');
  await goruntu(p, 'sapak-kart', 1440);
  // Kart açıkken tekerlek sahneyi oynatmaz
  const sKart = (await pcb(p)).s;
  await p.mouse.move(100, 700);
  for (let i = 0; i < 3; i++) await p.mouse.wheel(0, -300), await bekle(50);
  await bekle(600);
  denetle((await pcb(p)).acikKart === 'projeler-yildiz-takip' && (await pcb(p)).s === sKart, 'kart açıkken tekerlek sahneyi oynatmıyor');
  // → komşu kart
  await p.keyboard.press('ArrowRight');
  await p.waitForFunction(() => document.querySelector('[data-pcb]')?.dataset.acikKart === 'projeler-simsek', null, { timeout: 10000 }).catch(() => {});
  denetle((await pcb(p)).acikKart === 'projeler-simsek', '→ ile komşu kart (Şimşek)');
  await p.click('[data-kart-kapat]');
  await bekle(1500);
  denetle((await pcb(p)).acikKart === '', '✕ kartı kapattı');
  // Sapağın başında geri kaydırmaya devam → ana hat
  await p.keyboard.press('Home');
  await bekle(800);
  for (let i = 0; i < 4; i++) await p.mouse.wheel(0, 200), await bekle(60);
  await bekle(1500);
  denetle((await pcb(p)).mod === 'ana', 'sapağın başında geri kaydırınca ana hatta dönüldü');

  // Kuş bakışı
  await p.click('[data-kus]');
  await bekle(3000);
  denetle((await p.textContent('[data-kus]'))?.includes('↓'), 'Kuş bakışı düğmesi "↓ Yola dön" oldu');
  await goruntu(p, 'kus-bakisi', 1440);
  const m2 = await maviOrani(p);
  denetle(m2.oran <= MAVI_ORAN_SINIR, 'kuş bakışı: mavi piksel yok', `${(m2.oran * 100).toFixed(3)}%`);
  await hedefeTikla(p, 'tabela-belgeler');
  await bekle(2500);
  denetle((await pcb(p)).hash === '#belgeler', 'kuş bakışında tabelaya tıklayınca oraya inildi');

  // Terminal
  await p.keyboard.press('Escape');
  await bekle(1200);
  await p.keyboard.press('Backquote');
  await p.waitForSelector('[data-terminal]:not([hidden])');
  await bekle(120);
  await p.keyboard.type('help');
  await p.keyboard.press('Enter');
  await p.keyboard.type('projeler');
  await p.keyboard.press('Enter');
  await p.keyboard.type('sudo ls');
  await p.keyboard.press('Enter');
  await bekle(300);
  const cikti = await p.textContent('[data-terminal-cikti]');
  denetle(cikti.includes('ac <bolum> [no]') && cikti.includes('Projeler (8)') && cikti.includes('raporlayacak'), 'terminal: help, projeler, sudo şakası');
  const sT = (await pcb(p)).s;
  await p.mouse.move(700, 800);
  await p.mouse.wheel(0, -300);
  await bekle(500);
  denetle((await pcb(p)).s === sT, 'terminal açıkken tekerlek sahneyi oynatmıyor');
  await goruntu(p, 'terminal', 1440);
  await p.keyboard.type('ac stajlar 2');
  await p.keyboard.press('Enter');
  await p.waitForFunction(() => document.querySelector('[data-pcb]')?.dataset.acikKart === 'stajlar-dogaka', null, { timeout: 10000 }).catch(() => {});
  denetle((await pcb(p)).acikKart === 'stajlar-dogaka', 'terminal "ac stajlar 2" → DOĞAKA kartı');
  await p.keyboard.press('Escape');
  await bekle(1500);

  // Mühendis modu
  await p.click('[data-muhendis]');
  await p.mouse.move(900, 450);
  await bekle(900);
  const muh = await p.textContent('[data-muh]');
  denetle(['θ1', 'θ2', 'FPS'].every((x) => muh.includes(x)) && /\d+/.test(muh), 'mühendis paneli: açılar, FPS, çizim çağrısı');
  await goruntu(p, 'muhendis', 1440);
  await p.click('[data-muhendis]');

  // Fener
  await p.click('[data-fener]');
  await p.mouse.move(500, 600);
  await bekle(700);
  await goruntu(p, 'fener', 1440);
  await p.click('[data-fener]');

  // Robot Kol → "Kolu sen yönet" deneme alanı
  await p.keyboard.press('Backquote');
  await p.waitForSelector('[data-terminal]:not([hidden])');
  await bekle(120);
  await p.keyboard.type('ac projeler 4');
  await p.keyboard.press('Enter');
  await p.waitForFunction(() => document.querySelector('[data-pcb]')?.dataset.acikKart === 'projeler-robot-kol', null, { timeout: 10000 }).catch(() => {});
  await p.click('[data-kart-demo] button');
  await p.waitForSelector('[data-demo]:not([hidden])');
  await p.mouse.move(800, 450);
  await p.mouse.down();
  await p.mouse.move(900, 500, { steps: 8 });
  await p.mouse.up();
  await p.click('[data-seg="uc"] button[data-v="kalem"]');
  await p.mouse.move(600, 400);
  await p.mouse.down();
  for (let i = 0; i < 20; i++) await p.mouse.move(600 + i * 12, 400 + Math.sin(i / 3) * 60), await bekle(30);
  await p.mouse.up();
  await bekle(500);
  denetle((await p.textContent('[data-demo-bilgi]')).includes('θ1'), 'deneme alanı: IK bilgisi canlı');
  await goruntu(p, 'kol-deneme', 1440);
  await p.keyboard.press('Escape');
  denetle(await p.locator('[data-demo]').isHidden(), 'Esc deneme alanını kapattı');

  // Şema görünümü + CV indirme
  await p.click('[data-sema-ac]');
  await bekle(500);
  d = await pcb(p);
  denetle(d.gorunum === 'yedek' && (await p.isVisible('[data-sema]')), 'Şema görünümü açıldı (3D duraklatıldı)');
  await goruntu(p, 'sema', 1440);
  for (const [tur, dil, uzanti] of [['pdf', 'tr', 'pdf'], ['word', 'tr', 'docx'], ['pdf', 'en', 'pdf'], ['word', 'en', 'docx']]) {
    await p.click(`[data-cv-dil] button[data-l="${dil}"]`);
    const [indirme] = await Promise.all([p.waitForEvent('download', { timeout: 60000 }), p.click(`button[data-cv="${tur}"]`)]);
    const ad = indirme.suggestedFilename();
    denetle(ad === `Burak-Eren-Simsek-CV${dil === 'en' ? '-EN' : ''}.${uzanti}`, `CV indirildi: ${ad}`);
    if (GORSEL) await indirme.saveAs(join(GORSEL, ad));
  }
  await p.click('[data-3d-ac]');
  await bekle(1500);
  denetle((await pcb(p)).gorunum === '3d', '"PCB görünümü" 3D’ye kaldığı yerden döndü');
  denetle(hatalar.length === 0, 'masaüstü: konsolda hata / uyarı yok', hatalar);
  await ctx.close();
}

// ════════════════════════════════════════════════════════════════ TELEFON
/** Telefonda Rehber/Terminal/Mühendis/Fener "⋯" menüsünde: önce menü açılır */
async function aracTikla(p, sec) {
  if (await p.isVisible('[data-daha]')) {
    if ((await p.getAttribute('[data-daha]', 'aria-expanded')) !== 'true') await p.click('[data-daha]');
  }
  await p.click(sec);
}

async function telefon() {
  console.log('\n── Telefon 390×844 ──');
  const ctx = await tarayici.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, acceptDownloads: true });
  const p = await ctx.newPage();
  const hatalar = [];
  p.on('pageerror', (e) => hatalar.push(String(e)));
  p.on('console', (m) => ['error', 'warning'].includes(m.type()) && hatalar.push(`${m.type()}: ${m.text()}`));
  await p.addInitScript(() => localStorage.setItem('pcbTur', '1'));
  await p.goto(`${SITE}/`);
  await p.waitForFunction(() => Number(document.querySelector('[data-pcb]')?.dataset.acilisT ?? 0) >= 1.7, null, { timeout: 20000 }).catch(() => {});
  await goruntu(p, 'acilis', 390);
  await acilisBitti(p);
  await otur(p);
  await goruntu(p, 'ana-hat', 390);
  // Üst çubuk tek satır, dokunma hedefleri ≥ 40 px
  const cubuk = await p.evaluate(() =>
    [...document.querySelectorAll('.konum > *, .ust > button')]
      .filter((e) => e.getBoundingClientRect().width > 0)
      .map((e) => { const r = e.getBoundingClientRect(); return { t: Math.round(r.top), b: Math.round(r.bottom), h: Math.round(r.height), w: Math.round(r.width), x0: Math.round(r.left), x1: Math.round(r.right) }; }),
  );
  const ustler = cubuk.map((r) => r.t);
  denetle(Math.max(...ustler) - Math.min(...ustler) <= 4, 'telefon: üst çubuk tek satır', cubuk.map((r) => r.t));
  denetle(cubuk.every((r) => r.h >= 40 && r.w >= 40), 'telefon: üst çubukta dokunma hedefleri ≥ 40 px', cubuk.map((r) => `${r.w}×${r.h}`));
  denetle(cubuk.every((r) => r.x0 >= 0 && r.x1 <= 390), 'telefon: üst çubuk ekrana sığıyor', cubuk.map((r) => `${r.x0}-${r.x1}`));
  denetle((await pcb(p)).panoOpaklik === '1.00', 'telefon: Hakkımda panosu hiçbir etiketi örtmüyor');
  await bekle(2000);
  const ustAlt = Math.max(...cubuk.map((r) => r.b));
  const kolUstte = await p.evaluate((sinir) => {
    const c = document.querySelector('[data-kol]');
    const x = c.getContext('2d').getImageData(0, 0, c.width, Math.round(sinir * devicePixelRatio)).data;
    let n = 0;
    for (let i = 3; i < x.length; i += 4) if (x[i] > 20) n++;
    return n;
  }, ustAlt);
  denetle(kolUstte === 0, 'telefon: kol ve rayı üst çubuğun altında (üstüne binmiyor)', kolUstte);
  await goruntu(p, 'kol-dinlenme', 390);
  // Dokunma: parmak aşağı = ileri (CDP dokunma olayları)
  const cdp = await ctx.newCDPSession(p);
  const s0 = Number((await pcb(p)).s);
  for (let k = 0; k < 2; k++) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 200, y: 300 }] });
    for (let i = 1; i <= 8; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 200, y: 300 + i * 25 }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }
  const s1 = Number(await otur(p));
  denetle(s1 > s0 + 5, 'telefon: parmakla aşağı çekince ileri', `${s0} → ${s1}`);
  await p.click('[data-kus]');
  await bekle(3000);
  await goruntu(p, 'kus-bakisi', 390);
  await p.click('[data-kus]');
  await bekle(1500);
  await p.evaluate(() => (location.hash = '#projeler-meditrack'));
  await p.waitForFunction(() => document.querySelector('[data-pcb]')?.dataset.acikKart === 'projeler-meditrack', null, { timeout: 10000 }).catch(() => {});
  await bekle(400);
  const kutu = await p.locator('[data-kart]').boundingBox();
  denetle(!!kutu && kutu.x >= 0 && kutu.x + kutu.width <= 390 && kutu.y + kutu.height <= 844, 'telefon: kart ekrana sığıyor', kutu);
  await goruntu(p, 'sapak-kart', 390);
  await p.click('[data-kart-kapat]');
  await bekle(1200);
  await aracTikla(p, '[data-terminal-ac]');
  await p.fill('[data-terminal-girdi]', 'help');
  await p.press('[data-terminal-girdi]', 'Enter');
  await bekle(300);
  denetle((await p.textContent('[data-terminal-cikti]')).includes('ac projeler 3  (detaya git)'), 'telefon: dar ekranda kısa yardım');
  await goruntu(p, 'terminal', 390);
  await p.click('[data-terminal-girdi]');
  await p.keyboard.press('Escape');
  await p.click('[data-daha]');
  await bekle(300);
  await goruntu(p, 'menu', 390);
  denetle(await p.isVisible('[data-menu] [data-rehber]'), 'telefon: "⋯" menüsünde Rehber, Terminal, Mühendis, Fener');
  await p.click('[data-muhendis]');
  await bekle(600);
  await goruntu(p, 'muhendis', 390);
  await aracTikla(p, '[data-muhendis]');
  await p.evaluate(() => (location.hash = '#projeler-robot-kol'));
  await p.waitForFunction(() => document.querySelector('[data-pcb]')?.dataset.acikKart === 'projeler-robot-kol', null, { timeout: 10000 }).catch(() => {});
  await p.click('[data-kart-demo] button');
  await p.waitForSelector('[data-demo]:not([hidden])');
  await p.touchscreen.tap(250, 450);
  await bekle(800);
  await goruntu(p, 'kol-deneme', 390);
  await p.click('[data-demo-kapat]');
  await p.click('[data-sema-ac]');
  await bekle(600);
  await goruntu(p, 'sema', 390);
  const tasma = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  denetle(tasma <= 0, 'telefon: şema görünümünde yatay kayma yok', tasma);
  denetle(hatalar.length === 0, 'telefon: konsolda hata / uyarı yok', hatalar);
  await ctx.close();
}

// ════════════════════════════════════════════════════════════════ YEDEĞE DÜŞME
async function yedek() {
  console.log('\n── Şema görünümünde kalma durumları ──');
  const jssiz = await tarayici.newContext({ viewport: { width: 1440, height: 900 }, javaScriptEnabled: false });
  let p = await jssiz.newPage();
  await p.goto(`${SITE}/`);
  denetle((await p.isVisible('[data-sema]')) && !(await p.isVisible('[data-pcb]')), 'JS kapalı: şema görünümü, 3D yok');
  await goruntu(p, 'jssiz', 1440);
  await jssiz.close();

  const az = await tarayici.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  p = await az.newPage();
  await p.goto(`${SITE}/`);
  await bekle(1500);
  denetle((await pcb(p)).gorunum === 'yedek' && (await p.isVisible('[data-3d-ac]')), 'hareket azaltma: şema + "3D’yi yine de aç"');
  await p.click('[data-3d-ac]');
  await p.waitForFunction(() => document.documentElement.dataset.gorunum === '3d', null, { timeout: 15000 }).catch(() => {});
  denetle((await pcb(p)).acilis === 'bitti', 'hareket azaltmada "yine de aç": açılış hareketi yok');
  await az.close();

  const webglsiz = await tarayici.newContext({ viewport: { width: 1440, height: 900 } });
  await webglsiz.addInitScript(() => {
    const asil = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (tur, ...a) {
      return tur === 'webgl2' ? null : asil.call(this, tur, ...a);
    };
  });
  p = await webglsiz.newPage();
  await p.goto(`${SITE}/`);
  await bekle(1500);
  denetle((await pcb(p)).gorunum === 'yedek', 'WebGL2 yok: şema görünümünde kalındı');
  await webglsiz.close();

  const derin = await tarayici.newContext({ viewport: { width: 1440, height: 900 } });
  p = await derin.newPage();
  await p.addInitScript(() => localStorage.setItem('pcbTur', '1'));
  await p.goto(`${SITE}/#stajlar-dogaka`);
  await p.waitForFunction(() => document.querySelector('[data-pcb]')?.dataset.acikKart === 'stajlar-dogaka', null, { timeout: 15000 }).catch(() => {});
  const d = await pcb(p);
  denetle(d.mod === 'sapak' && d.acikKart === 'stajlar-dogaka' && d.acilis === 'bitti', 'derin link /#stajlar-dogaka: açılışsız, sapakta, kart açık');
  await derin.close();
}

try {
  await masaustu();
  await telefon();
  await yedek();
} finally {
  await tarayici.close();
}
console.log(`\n${basarisiz === 0 ? '✓ hepsi geçti' : `✗ ${basarisiz} denetim başarısız`}`);
process.exit(basarisiz === 0 ? 0 : 1);
