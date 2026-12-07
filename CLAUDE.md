# Burak Eren Şimşek — Kişisel Portfolyo Sitesi

Bu dosya, bu repodaki her Claude Code oturumunun ana talimatıdır. Projenin tüm kararları, mimarisi, tasarım sistemi, algoritmaları, içerikleri ve yol haritası burada. Bir karar burada yazıyorsa tartışılmış ve verilmiştir; değiştirmeden önce Burak'a sor.

**Konsept 2026-11-23'te değişti: PCB üzerinde gezinti (§1).** Aynı gün akşam (Burak): kamera **eğik, yukarıdan** (drone gibi; eski "yere yakın, düz bakar, lens kaydırma" iptal), 3D'deki bütün yazılar **dik ve kameraya dönük**, **Kuş bakışı** düğmesi, kart yanları dolu (dekor). Referans prototip: `C:\Users\asus\Projects\_gorseller\prototip-pcb.html` (three r128, Burak'ın onayladığı hareket ve görünüş; mimariye uyarlanır, kopyalanmaz). Prototip ölçüleri §3.1'de (Burak, 2026-11-23; başlangıç noktası, birebir değil). Plan aynı gün onaylandı.
**M3 (2026-11-30, Burak onayladı): prototip asıl siteye taşındı.** Prototipin son hâli (`prototip-pcb.html`, 30 Kasım) görünüş, davranış ve içerik için kaynaktır; mimariye uyarlandı (saf modüller + testler, three 0.187, JS bütçesi). Bu turun kararları aşağıdaki bölümlere işlendi; özet ve açık sorular `C:\Users\asus\Projects\_gorseller\ozet-m3.md`.
Eski taslak (pafta konsepti; renk sistemi, tipografi ve robot kol görünüşü için hâlâ geçerli): https://claude.ai/artifact/CpnHDC12EXRFrqReVNZnbM
İlgili paftalar: `E · Premium: Hakkımda`, `Projeler`, `Stajlar`, `Yetkinlikler`, `Belgeler`, `Renk sistemi`. A–D satırları eski, kullanılmayacak yönlerdir.

---

## 0. Çalışma kuralları (çok önemli)

Burak 4. sınıf bilgisayar mühendisliği öğrencisi. Kodu **anlamak** istiyor, sadece çalışan bir site değil.

1. **Adım adım ilerle.** Her seferinde tek bir mantıklı adım yap, sonra dur. Ne yaptığını, hangi dosyaya dokunduğunu ve neden öyle yaptığını kısa ve Türkçe anlat. Burak "devam" demeden bir sonraki milestone'a geçme.
2. **Önce anlat, sonra yaz.** Yeni bir kavram (Astro island, content collection, ters kinematik, kritik sönümlü yay, durum makinesi) ilk geçtiğinde 3–5 cümleyle ne olduğunu ve neden gerektiğini açıkla. Temel programlama bilgisini tekrar anlatma.
3. **Kod yorumları Türkçe**, değişken ve fonksiyon adları İngilizce olabilir ama tutarlı olsun. Algoritma dosyalarında her fonksiyonun üstünde ne hesapladığını matematiksel olarak yaz.
4. **Komut verirken:** hangi terminal (PowerShell), hangi klasör, tek komut. 20 komutu birden verme. Burak Windows kullanıyor (Node.js kurulu, PowerShell).
5. **Hata olursa önce kök nedeni bul**, tahminle düzeltme. Düzeldiğini kanıtla (test veya build çıktısı).
6. **Her milestone sonunda:** `npm run build` ve testler geçmeli, sonra Burak'a "ne eklenebilir / ne eksik" diye 2–3 soru sor (mühendis ortak gibi davran).
7. **Kişisel bilgi:** Kapsam Elektromekanik stajındaki projelerin adı ve detayı gizlidir. Sitede yalnızca "uzun dönem staj, gömülü sistemler ve mobil" yazar. Başka detay ekleme.
8. **Mavi renk ve soğuk gri kullanma.** (Bkz. §4.) Bu Burak'ın kesin isteği.
9. Commit mesajları Türkçe, kısa: `M2: bant modülü eklendi`.
10. **Her adımın sonunda ekran görüntüleri** `C:\Users\asus\Projects\_gorseller\` klasörüne kaydedilir (repo dışında; ad: `<milestone>-<adım>-<ne>.png`, ör. `m2-1-yedek-koyu-1440.png`). Burak oradan bakar (2026-11-23).

---

## 1. Proje özeti

- **Ne:** Burak'ın kendini, projelerini, stajlarını, yetkinliklerini ve belgelerini anlatan kişisel portfolyo sitesi.
- **Kimin için:** Genel portfolyo (işverenler, staj/burs başvuruları, LinkedIn ziyaretçileri).
- **Fikir (konsept 2026-11-23'te değişti):** Site koyu yeşil bir **devre kartıdır (PCB)** ve kartın üstünden, **eğik bir kamerayla** (drone gibi, §5.8) gezilir. Ziyaretçi, bakır bir yolda (**ana hat**) ilerleyen bir sinyaldir: kaydırdıkça (tekerlek, dokunma, klavye) kamera ana hat boyunca ilerler.
  - Ana hattın başında **Hakkımda**: yolun sağında dik duran, kameraya dönük pano (isim, unvan, üç satır tanıtım, iletişim; §3.3). M3'ten beri HTML panel yok.
  - Ana hattan sırayla **sapaklar** ayrılır: Projeler (sol), Stajlar (sağ), Yetkinlikler (sol), Belgeler (sağ). Her sapağın başında turuncu bir **tabela** durur. Tabelaya tıklayınca kamera o yöne döner ve sapağa girer; "Ana hatta dön" ile geri gelir.
  - Sapakta her öğe (proje, staj, yetkinlik alanı, belge) sapaktan ayrılan küçük bir yolun ucundaki **küçük bir çiptir**. Sapakta da kaydırarak ilerlenir.
  - Sağ üstte sırayla **Rehber** (tanıtım turu), **Terminal**, **Mühendis**, **Fener**, **Kuş bakışı** (§3.5). Sol altta **Şema görünümü** (tek sayfa, CV indir; §3.4). Açılışta **"Kartı çalıştır"** hareketi (§5.9).
  - Ekranın üstündeki tavan rayına asılı **gantry robot kol** imleci izler. Bir çipe tıklayınca kartı çekip ekranın ortasına getirir (**detay kartı**); tekrar tıklayınca ya da ← → ile kartı yerine bırakıp diğerini alır; boştayken katlanır. Kol, Burak'ın bitirme projesinin (uç değiştirebilen robot kol) dijital ikizidir.
- **İptal edilen konsept:** "üst üste pafta destesi + yürüyen bant" (M1–M2'de yapıldı). M3'te yedek sayfadaki deste, bant ve özet menüsü de kaldırıldı; yedek sayfa artık **şema görünümü** (§3.4).
- **Diller:** Türkçe (varsayılan) ve İngilizce.
- **Barındırma (2026-12-04'ten beri): Vercel** (Hobby, ücretsiz) → `https://burakerensimsek.vercel.app`. Vercel GitHub'daki `main` dalını izler: **main'e her push otomatik yayına çıkar.** Bu yüzden değişiklikler önce ayrı dalda yapılır (Vercel her dal için önizleme adresi verir), kontrol edilip onaylanınca main'e alınır. Neden: `*.pages.dev` Türkiye'de TFF kararıyla erişime kapalı (Burak açamadı). Cloudflare Pages (`npm run yayinla`) artık kullanılmıyor. Kalıcı alan adı (is-a.dev ya da satın alınacak bir alan adı) Vercel'e bağlanacak.

---

## 2. Teknoloji ve altyapı

| Konu | Karar |
|---|---|
| Site üretici | **Astro** (güncel kararlı sürüm), TypeScript |
| Etkileşim | Astro **island** mimarisi. 3D PCB sahnesi Three.js; robot kol 2D **SVG** katmanı (§5.5). Mantık (yerleşim, yol, kaydırma, kamera ve kol durum makineleri, kinematik) DOM'suz ve Three.js'siz saf TypeScript. React vb. framework yok |
| 3D | **Three.js**, yalnızca `WebGLRenderer` (WebGL2). Tam sürüm sabit (`npm install -E`, en az ~1 haftalık sürüm). Model ya da doku dosyası indirilmez: geometri ve yazı dokuları kodla üretilir. Yalnızca `src/pcb/sahne3d/` Three.js içe aktarır |
| Stil | Saf CSS + CSS değişkenleri (tasarım token'ları). Tailwind yok |
| İçerik | Astro **content collections** + Zod şeması |
| Test | **Vitest** (algoritmalar ve durum makinesi için birim testleri); uçtan uca **Playwright** (`playwright-core`, sistemdeki Chrome; tarayıcı indirmez) |
| CV | Tarayıcıda üretilir: PDF **pdfmake 0.2.23** (kendi Roboto'su, Türkçe harfler tam), Word **docx 9.16.0**; ikisi de yalnızca tıklanınca `import()` (§3.6) |
| Yayın | `npm run yayinla` → Cloudflare Pages (`wrangler pages deploy`, bkz. §2.1). GitHub Actions **yok** |
| Repo | `simsekerenburak/portfolyo`: yalnızca kod yedeği, barındırma Cloudflare'de. Yerel klasör şimdilik eski adıyla (`simsekerenburak.github.io`) kalıyor, değiştirilmedi |
| Alan adı | Şimdilik `https://burakerensimsek.vercel.app` (`site` değeri). Kalıcı alan adı gelince değişir |

### 2.1 Yayın (`npm run yayinla`)

Site Burak'ın bilgisayarında üretilir ve `wrangler` ile Cloudflare Pages'e doğrudan yüklenir (direct upload). `.github/workflows/` ve `public/CNAME` **yok**.

| Ayar | Değer |
|---|---|
| Cloudflare Pages projesi | `burakerensimsek` → `https://burakerensimsek.pages.dev` |
| Üretim dalı | `main`. `--branch main` açıkça verilir: klasör git reposu olmasa da yükleme üretime gider |
| `wrangler` | devDependency, tam sürüm sabit (`npm install -D -E`); en az ~1 haftalık sürüm seçilir |

`package.json` betikleri:

```json
"kontrol": "node scripts/kontrol.mjs",
"yayinla": "npm test && npm run build && npm run kontrol && wrangler pages deploy dist --project-name burakerensimsek --branch main"
```

- Sıra: **test → build → kontrol → yayın**. `kontrol` `dist/` içindeki HTML/CSS'i okur, bu yüzden build'den sonra gelir.
- `&&`: önceki komut sıfırdan farklı çıkış koduyla biterse zincir durur, `wrangler` hiç çalışmaz → site son sağlam sürümde kalır. npm, Windows'ta betikleri `cmd.exe` ile çalıştırır; `&&` orada da aynı anlamdadır.
- İlk kurulum (bir kez, **2026-11-22'de yapıldı**): `npx wrangler login`, `npx wrangler pages project create burakerensimsek --production-branch main`.
- **Ajan tuzağı:** wrangler 4.16x, komutu bir yapay zekâ ajanı çalıştırınca ve proje henüz yoksa `pages project create`/`pages deploy`'u "Workers'ın parçası olan yeni Pages"e (`*.workers.dev`) yönlendirir (`maybeDelegatePagesToWorkers`). Klasik Pages projesi bu yüzden bir kez `--force` ile oluşturuldu. Proje artık var; sonraki komutlar yönlendirilmez, `--force` gerekmez.

`astro.config.mjs`: `site: 'https://burakerensimsek.is-a.dev'`, i18n: `defaultLocale: 'tr'`, `locales: ['tr', 'en']`, `prefixDefaultLocale: false` (TR `/`, EN `/en/`), `trailingSlash: 'always'` + `build.format: 'directory'`.

**Cloudflare Pages ile uyum:**
- Pages `en/index.html` dosyasını `/en/` adresinde sunar, `/en/index.html` isteğini `/en/`'e yönlendirir. `directory` çıktısı + `always` ile sitedeki tüm linkler zaten `/` ile biter → ziyaretçi yönlendirme yaşamaz. (`format: 'file'` → `en.html` olsaydı Pages adresi `/en` yapardı; `always` ile çelişirdi.)
- **`src/pages/404.astro` zorunlu.** Kökte `404.html` yoksa Pages siteyi tek sayfalık uygulama (SPA) sanar ve bilinmeyen her adrese ana sayfayı döndürür: kırık linkler gizlenir, aynı içerik sayısız adreste görünür. `kontrol.mjs` `dist/404.html`'in varlığını denetler.
- **Canlı ölçüm (2026-11-22, `burakerensimsek.pages.dev`):** `/` → 200 · `/en` → **308** → `/en/` → 200 · `/en/` → 200 · `/olmayan-adres/` → **404** (bizim 404 sayfası) · `/en/olmayan/` → 404 (kökteki 404'e düşer) · `/en/index.html` → 308 → `/en/`. Kalıcı yönlendirme 308 (301'in yöntemi koruyan hâli); sitedeki linkler `/` ile bittiği için ziyaretçi bunu görmez.

**Türkiye'den erişim sorunu (2026-11-22):** Burak'ın bağlantısında `*.pages.dev` üç katmanda engelli: sağlayıcı DNS'i sahte adres veriyor (213.14.227.50, Türk Telekom aralığı; gerçek: 172.66.44.144 / 172.66.47.112), doğru IP'ye TLS'te SNI görülünce bağlantı sıfırlanıyor, düz HTTP'de `Host` başlığında kesiliyor. Site çalışıyor: ölçüm, Chrome'da DoH + **ECH** (alan adı şifreli; dış ad `cloudflare-ech.com`) ile yapıldı. `is-a.dev` aynı bağlantıdan açılıyor. Sonuç: Türkiye'deki ziyaretçiler için **kalıcı adres (M7) şart**; `pages.dev` adresi paylaşılmamalı. M7'de dikkat: DNS cevabındaki CNAME zinciri `pages.dev`'i ele verirse sağlayıcı DNS'i özel alan adını da engelleyebilir → M7 bitince Türkiye bağlantısından ECH'siz düz `curl` ile test edilecek.

### 2.2 Performans bütçesi ve yükleme (3D)

**Yükleme sırası: yedek sayfa önce, 3D sonra.**
1. Sunucudan **yedek sayfa** gelir (tam HTML, §3.4): ilk boyama ve LCP onunla olur, içerik hemen okunur.
2. Küçük **giriş betiği** (`src/pcb/giris.ts`, ≤ 5 KB gz) 3D koşullarını denetler: JS var; `prefers-reduced-motion: reduce` değil (ya da ziyaretçi "3D'yi yine de aç"ı seçmiş); ziyaretçi "Düz görünüm"ü seçmemiş (iki seçim de localStorage'da, try/catch; "Düz görünüm" 3D'de sayfanın en altında küçük bir bağlantıdır, §3.5); WebGL2 bağlamı kurulabiliyor; `navigator.connection.saveData` değil.
3. Koşullar tutarsa 3D parçası tarayıcı boşalınca (`requestIdleCallback`, yoksa `setTimeout`) **dinamik `import()`** ile iner. Bu sırada sayfa kullanılabilir; ince bir "devre kartı yükleniyor" çizgisi görünür.
4. İlk 3D kare hazır olunca sahne yumuşakça belirir. Hakkımda paneli iki görünümde aynı yerde durduğu için içerik zıplamaz (CLS).
5. Herhangi bir adım başarısız olursa (indirme hatası, istisna, `webglcontextlost`) yedek sayfada kalınır; konsola tek satır uyarı.

**Bütçe.** `kontrol.mjs` build sonrası gz boyutlarını denetler; sınır aşılırsa yayın durur.

**Uygulama (M2 3. adım, 2026-11-23):** durum `<html data-gorunum="yukleniyor|3d|yedek">` (JS yoksa hiç konmaz); seçim localStorage `gorunum` = `duz` | `3d`; karar saf fonksiyon `ucBoyutKarari` (sıra: düz seçimi → hareket azaltma → veri tasarrufu → ada bozuk → WebGL2; WebGL denemesi `failIfMajorPerformanceCaveat` ile ve en son). Yedek sayfada "3D görünüm" / "3D'yi yine de aç" düğmesi yalnızca düz seçimi ve hareket azaltmada çıkar. Her açma denemesi yeni bir `<canvas>` kullanır, "Düz görünüm" bağlamı bırakır (`forceContextLoss`). `kontrol.mjs` bütçeyi şöyle ölçer: sayfanın satır içi betikleri + `<script src>` + statik import zinciri = "hemen"; dist'teki geri kalan `.js` (yalnızca `import()` ile inen) = 3D parçası. İlk ölçüm: hemen 4,0 KB gz, 3D parçası 131,8 KB gz. Uçtan uca: `npm run uctan-uca -- <site> [görüntü klasörü] [önek]` (`scripts/uctan-uca.mjs`).

**Ölçüm (M2 0. adım, 2026-11-23; three 0.187.0, projenin Vite 8 / Rolldown derleyicisi, küçültülmüş):** en küçük sahne (renderer + kamera + tek kutu + ışık) 518 KB → **126,8 KB gz** (brotli 104,1): Three.js'in taban maliyeti budur, `WebGLRenderer` çekirdeğin çoğunu çeker. Prototip sahne (§3.1 ölçüleri: tahta, ana hat, Hakkımda çipi, 4 kavşak + tabela + bölüm çipi, via'lar, ızgara, gölge, `RoomEnvironment`, canvas yazı dokuları) **132,8 KB gz** (brotli 109,1): sahne kodu yalnızca ~6 KB ekliyor. Prototip 79 çizim çağrısı, ~29 bin üçgen; entegre Intel UHD'de (D3D11) headless ortalama kare 7,4 ms, en kötü %1 12,3 ms (gerçek ölçüm tarayıcıda M2 6. adımda).

**Ölçüm (M2 6. adım, 2026-11-23; `npm run uctan-uca`, headless Chrome, Intel UHD / D3D11, 1440×900, Yüksek kademe):** hemen inen JS 4,1 KB gz · 3D parçası 139,8 KB gz · 3D hazır ~1,0 sn (ortam ışığının üretimi ~0,8 sn'sini alıyor) · CLS 0 · LCP 184 ms (yerel, kısıtlamasız) · kare ortalama 9,3 ms, en kötü %1 9,8 ms (headless rAF 60 Hz'e kilitli değil) · kare başına JS ortalama 0,5 ms, en çok 3 ms · 49 çizim çağrısı, ~49 bin üçgen · GPU doku belleği tahmini 23,6 MB (ilk hâli 58 MB: bölüm çipi yazı dokuları 1024 px genişlikteydi, gölge haritası 2048²; 512/256 px ve 1024² ile düştü). Telefon ve gerçek tarayıcı ölçümü M5'te. Lighthouse çalıştırılmadı (çevrimdışı ortam).

**Ölçüm (M3, 2026-11-30; `npm run uctan-uca`, başsız Chrome, Intel UHD / D3D11, 1440×900):** hemen inen JS 6,5 KB gz (şema betiği + giriş betiği) · 3D parçası ≈ 156 KB gz · isteğe bağlı CV parçası ≈ 1 070 KB gz (pdfmake + Roboto; yalnızca "PDF/Word indir"de iner, `kontrol.mjs` ayrı ölçer, sınır 1 500 KB) · ana hatta ilerlerken kare ortalama 14,5 ms, %90'lık 18,4 ms (Yüksek kademe, gölgeli) · kare başına JS ortalama 2,8 ms, en çok ~7 ms · ~57 çizim çağrısı, ~50 bin üçgen. Bloom (son işlem) kullanılmaz: vinyet CSS radyal gradyanı, parıltılar toplamalı nokta sprite'ları (telefonda ucuz, bütçe küçük).

| Ölçüt | Hedef | Sınır |
|---|---|---|
| Yedek sayfanın JS'si (tema, dil, kart destesi, giriş betiği) | ≤ 15 KB gz | 25 KB gz |
| 3D parçası (Three.js + sahne kodu; ölçülen taban 126,8 KB gz) | ≤ 170 KB gz | 200 KB gz *(Burak, 2026-11-23)* |
| İndirilen model/doku dosyası | 0 | 0 |
| LCP (yedek sayfa, 4G orta telefon) | ≤ 2,5 sn | — |
| CLS (3D geçişi dahil) | ≤ 0,05 | 0,1 |
| INP | ≤ 200 ms | — |
| 3D'nin hazır olması (masaüstü, geniş bant, sayfa yüklendikten sonra) | ≤ 2 sn | — |
| Kare hızı, masaüstü (entegre GPU, 1440×900) | 60 fps | en kötü %1 kare ≤ 25 ms |
| Kare hızı, telefon (iPhone 12 sınıfı) | 60 fps | 30 fps |
| Kare başına JS (mantık + çizim hazırlığı) | ≤ 4 ms | 8 ms |
| Çizim çağrısı / üçgen | ≤ 100 / ≤ 150 bin | — |
| GPU doku belleği | ≤ 32 MB | — |
| Lighthouse mobil: performans / erişilebilirlik | ≥ 90 / ≥ 95 | — |

**Çizim ilkeleri:** tekrarlayan parçalar (pad, via, yol parçaları) `InstancedMesh`; tek sıcak yönlü ışık + sıcak ortam ışığı; gölge Yüksek kademede tek gölge haritası, diğerlerinde çiplerin altında hazır yumuşak leke; `devicePixelRatio` en fazla 2 (kademeye göre 1–2); **isteğe bağlı çizim**: kamera, kol ya da vurgu değişmiyorsa kare çizilmez (pil); sekme gizliyken ve sahne ekranda değilken döngü durur. Kalite kademeleri §8'de.

---

## 3. Bilgi mimarisi ve gezinme

### 3.1 PCB yerleşimi

| Sıra | Durak | Adres | Yeri |
|---|---|---|---|
| 01 | Hakkımda (BES-MCU çipi + dik pano) | `/` | Ana hattın başı (z = 10) |
| 02 | Projeler | `#projeler` | 1. sapak, **sol** (+x) |
| 03 | Stajlar | `#stajlar` | 2. sapak, **sağ** |
| 04 | Yetkinlikler | `#yetkinlikler` | 3. sapak, **sol** |
| 05 | Belgeler | `#belgeler` | 4. sapak, **sağ** |
| 06 | İletişim (konnektör çipi + dik pano) | — | Ana hattın sonu |

- Öğe çiplerinin adresi `#<sapak>-<öğe>` (ör. `#projeler-yildiz-takip`, `#stajlar-dogaka`). Şema görünümündeki `<article id>` aynı (kontrol.mjs denetler); paylaşılan link iki görünümde de aynı yeri açar.
- **Yerleşim içerikten hesaplanır** (`src/pcb/duzen.ts`, saf, testli): prototipin ölçüleri, öğe sayısına göre uzar. Yollar yalnızca 0° / 45° / 90°. Kurallar (test): sapaklar sol/sağ dönüşümlü; çipler, tabelalar ve yollar çakışmaz; farklı sapakların yolları kesişmez; tahta bütün yerleşimi kapsar; aynı girdi → aynı yerleşim.

**Ölçüler (M3, prototip; birim ≈ metre, ana hat +z yönünde, kamera +z'ye bakarken ekranın solu +x):**
- **Ana hat:** x = 0, z = −9 … zSon, genişlik 1,1; iki yanında x = ±1,2'de 0,35'lik koyu yollar. zSon = Z0 + 20·(sapak sayısı) + 16 (4 sapakta 106). Başta (z = −10,2) güç konnektörü, BES-MCU çipi z = 10'da (yarı en 1,6); yanında PWR/HB/CLK LED'leri ve 16 MHz kristal.
- **Hakkımda panosu:** prototipte x = −6,4, y = 2,8, z = 10, 9 × 4,9. **M3 son tur (Burak, 2026-12-03): yeri ve boyu ekran boyutundan seçilir** (`src/pcb/pano.ts`, saf, testli): başlangıç kamerasında ekrana kenarlardan 16 px pay bırakarak sığar, üst ve alt düğme şeritlerinin arasında kalır ve **hiçbir tabela/etiketi örtmez**; adaylar büyükten küçüğe boy, prototipin yerine yakınlıkla denenir (1440 × 900'de x = −6,4, y = 2,4, %85; 390 × 844'te x = −2,8, z = 12, %80). Yürürken bir etiket panonun arkasına düşerse pano soluklaşır (opaklık 0,12; ekran uzayında kutu kesişimi).
- **Kavşaklar:** zb = Z0 + 20·(k + 1) − 4 → **26 / 46 / 66 / 86**; kavşakta 0,7'lik via.
- **Sapak k:** K = (0, zb) → 45° ile D = (±3, zb + 3) → düz E = (±uz, zb + 3), **uz = 7 + 6·n + 3** (n öğe; 8 projede 58). Ucunda bölüm çipi (yarı en 2,6), adı yukarıda kameraya dönük etikette.
- **Öğe i:** x = ±(7 + 6·i), z = zl ∓ 3,4 (sırayla iki yanda), kısa bağ yolu (0,55) + via (0,38) + pad + küçük çip (yarı en 0,85). Etiket çipin üstünde havada: projede **canlı mini ekran** (3,4 × 2,26), yetkinlikte seviye LED'li krem etiket, diğerlerinde krem etiket.
- **Tabela:** kavşağın 3,4 yanında, 2 gerisinde; 1,5'lik direk üstünde 3,4'lük yuvarlak levha (bölüm adı, büyük sayı, birim); her zaman kameraya döner.
- **İletişim:** zSon + 3'te konnektör çipi (yarı en 3) ve üstünde 8 × 3,3 pano (e-posta, GitHub).
- **Tahta:** en az 104 birim (prototip), yerleşim taşarsa simetrik büyür (8 projede ≈ 142); z = −19 … zSon + 14. 5 birimlik serigrafi ızgarası.
- **Kart dekoru** (`src/pcb/dekor.ts`, saf, deterministik: mulberry32, tohum 20261123; çakışma denetimi ızgara dizinli): 10 büyük QFP (model adlı), 12 elektrolitik kondansatör, 34 ikincil bakır yol (düz → 45° → düz), ~600 SMD direnç/kondansatör, 2 pin header (2 × 20), USB-C, serigrafi referans etiketleri (U3, C12, R47, "BES-PCB rev 1.0"; yere yatık süs), tahtanın iki yanında sisin içinde 14 silüet. Hepsi InstancedMesh; yazılar tek atlas dokusu. Dekor alanı tahtanın içinde (prototipte kenardan taşıyordu).
- **Yazı kuralı:** anlam taşıyan bütün yazılar dik ve kameraya dönük (Sprite + canvas dokusu); yere yatık yazı yalnızca süs.

### 3.2 Gezinme

Saf durum makinesi `src/pcb/gezinti.ts` (testli): **ana hat / sapak / kuş bakışı**.
- **Kaydırma yönü (Burak, 2026-11-30): tekerlek YUKARI = İLERİ** (ters kaydırma; bir çentik ≈ 4 birim, 2026-12-07). Dokunmada parmağı aşağı çekmek ileri. Klavye: ↑ / PageUp / Space ileri, ↓ / PageDown / Shift+Space geri (adım 6).
- **Ana hatta:** kaydırma s'yi değiştirir (s ∈ [−2, zSon − 4]); kavşakların önünden geçilir. Sapağa **tabelayla** girilir (tıklama, dokunma, Enter). Tabela ya da bölüm üstüne gelince o sapağın yolu turuncu yanar ve sinyaller akar.
- **Sapakta:** kaydırma u'yu değiştirir (u ∈ [0, uz − 2]). **Sapağın başında (u = 0) geri kaydırmaya devam edince (≥ 4 birim) ana hatta dönülür** (kavşağın 6 gerisine). "← Ana hatta dön" düğmesi ve Esc de aynı yere götürür. Sapaktayken o sapağın tabelası gizlenir (gizli nesne tıklanmaz).
- **Çipe tıklama:** kol kartı getirir (§5.4). Başka sapaktaki ya da ana hattan görülen çipe tıklanınca önce o sapağa girilir, 0,9 sn sonra kol alır.
- **Kart açıkken ya da imleç kartın / terminalin üstündeyken** tekerlek ve dokunma sahneyi oynatmaz (kartın kendisi kayar). ✕, Esc ya da boş sahneye tıklama kartı yerine bırakır; ← → komşu karta geçer (kol önce bırakır, sonra komşuyu alır).
- **Kamera hareketi:** hedef poz durumdan hesaplanır (`src/pcb/kamera.ts`), kamera ona **üstel yaklaşır** (oran 3,5/s; kuş bakışı 2,2; açılış 1,4; kare hızından bağımsız). Prototipteki gibi ana hattan sapağa kendiliğinden kavisle döner. (Eski plandaki "üç parçalı 2,1 sn'lik geçiş" yerine onaylanan prototip hareketi.)
- **Kuş bakışı:** düğme "Kuş bakışı" ↔ "↓ Yola dön". Kartın sınır kutusu kadraja sığar (dar ekranda daha yüksek). Etiketler büyür. Tabelaya / çipe tıklayınca oraya inilir; düğme ya da Esc girilmeden önceki yere döndürür (sapak dahil; prototipte hep ana hat).
- **Adres:** ana hatta `/`, sapakta `#<sapak>`, kart açıkken `#<sapak>-<öğe>`; `history.replaceState` (Geri siteden çıkar). `hashchange` dinlenir. **Derin link** açılış hareketi olmadan doğrudan oraya konur; öğe adresinde kart açılır.
- **Hareket azaltma + "3D'yi yine de aç":** kamera geçişleri anında, açılış hareketi yok.

### 3.3 Hakkımda ve detay kartı

- **Hakkımda (M3):** 3D'de yalnızca yolun sağındaki dik pano (canvas dokulu sprite: "Hakkımda", ad, unvan, üç satır, iletişim satırı). M2'deki sönen HTML panel ve "panel söner, pano belirir" sırası kaldırıldı (iki yazı hiçbir zaman üst üste binmez: tek yazı var). Ekran okuyucu için 3D katmanında görünmez bir `<h1>` var; asıl metin şema görünümünde.
- **Detay kartı:** HTML (`<section>`, okunur, seçilebilir). Üst satır (turuncu, "Bölüm · üst satır"), başlık, açıklama, varsa seviye hapı ("İleri ●●●"), etiket hapları, varsa eylem düğmesi, ipucu satırı ("← → diğer kart · Esc ya da ✕ kapat"). Kolun tutucusunun altında durur, ekrana sığar (en çok 62vh, kendi içinde kayar).
- **Eylem düğmeleri:** Yıldız Takip → "Simülasyonu aç ↗" (https://claude.ai/artifact/EwRFr91qokqkKHa9dAEY6E, yeni sekme); Robot Kol → "Kolu sen yönet" (deneme alanı, §5.10); Özgeçmiş → "Özgeçmişi aç" (şema görünümü).
- **Tek kaynak (M3):** content collections → `src/icerik/site.ts` (`SiteVerisi`) → hem şema görünümü (HTML) hem 3D'nin JSON adası (`src/pcb/veri.ts`, `<script type="application/json" id="pcb-veri">`) hem CV (`src/cv/veri.ts`). 3D kart metnini adadan alır (eski "metni `<article>`'dan oku" kuralının yerine); `kontrol.mjs` adadaki her kimliğin şemada `<article id>` karşılığını denetler.
- Çip, tabela ve pano yazıları canvas dokusu: sitenin fontları (`document.fonts.load` sonrası).

### 3.4 Şema görünümü (yedek sayfa, aşamalı geliştirme)

- **Her zaman** HTML olarak üretilir (`src/components/SemaGorunumu.astro`): prototipin **açık kâğıt teması** (krem `#F6F0E4` zemin + ince ızgara, sıcak beyaz kartlar, koyu yeşil başlık, bakır vurgular). Yapışkan üst şerit (ad, bölüm linkleri, CV: TR | EN + "PDF indir" + "Word indir", "PCB görünümü", dil); Hakkımda (h1, unvan, tanıtım, sayılar: 8 proje · 3 staj · 6 sertifika · 1 hackathon, düğmeler, çip çizimi); Projeler (mini ekranlı kartlar), Stajlar (zaman çizelgesi, devam eden parlar), Yetkinlikler (3 LED'lik seviye + kanıt), Belgeler (rozet + doğrulama no + Kopyala), İletişim kutusu. Bölümler arasında bakır ayraçlar.
- **Gösterildiği durumlar:** JS kapalı; `prefers-reduced-motion` (üst şeritte "3D'yi yine de aç", seçim localStorage'da); WebGL2 yok / bağlam kaybı; 3D parçası inemedi; veri tasarrufu; ziyaretçi 3D'de sol alttaki **"Şema görünümü"**ne bastı. Arama motorları tam içeriği buradan okur.
- **3D ↔ şema (M3):** "Şema görünümü" 3D'yi **duraklatır** (bellekte kalır), şemayı açar; "PCB görünümü" (dar ekranda "PCB") kaldığı yerden döner. Seçim kaydedilmez (prototip): sonraki ziyarette yine 3D açılır. 3D açıkken şema `inert` ve görünmez (çift okuma yok).
- JS yokken CV düğmeleri ve Kopyala gizli; mini ekranlar boş; içerik eksiksiz. JS varken mini ekranlar canlı (hareket azaltmada tek kare), ekranın altındaki bölümler kaydırınca belirir.
- Tema düğmesi **kaldırıldı** (M3): şema hep açık, 3D hep koyu.

### 3.5 Arayüz, klavye ve erişilebilirlik (3D görünüm)

- **Üst düğmeler (sırayla, Burak 2026-11-30):** Rehber · Terminal · Mühendis · Fener · Kuş bakışı. Sol üstte dil bağlantısı, "← Ana hatta dön" (sapakta), konum hapı (Ana hat / bölüm / Kuş bakışı). Altta ipucu satırı; sol altta "Şema görünümü · Tek sayfa · CV indir".
- **Telefonda (≤ 600 px, Burak 2026-12-03) üst çubuk tek satır:** solda "EN", "←" (sapakta), konum hapı; sağda Kuş bakışı ve **"⋯"** (Diğer araçlar) menüsü; Rehber, Terminal, Mühendis, Fener menüde alt alta. Dokunma hedefleri ≥ 40 px. Menü dışarı tıklayınca, seçimde ya da Esc'te kapanır. Hover kenarlığı yalnızca fareli cihazlarda.
- **Rehber:** ilk ziyarette açılıştan 0,6 sn sonra kendiliğinden açılan 5 adımlık tur (localStorage `pcbTur`); kol her adımda hedefi gösterir (Hakkımda panosu, yol, ilk tabela, ilk çip, Kuş bakışı düğmesi), hedefte nabız halkası. Atla / Geri / İleri, Esc, → ve Enter.
- **Terminal:** ~ ya da ` (Türkçe Q klavyede " tuşu) ya da düğme. Komutlar (Türkçe + İngilizce takma adlar, Türkçe harfler sadeleşir): help, hakkimda, projeler, stajlar, yetkinlikler, belgeler, `ac <bölüm> [no]` (kamera oraya gider, kol kartı getirir), `demo kol | yildiz`, muhendis, kus, sema (cv, duz, klasik takma adları), iletisim, clear, exit, sudo (şaka). ↑ ↓ geçmiş. Dar ekranda (< 620 px) kısa yardım. Açıkken sahne tuş ve tekerlek almaz. Saf çözücü `src/pcb/terminal.ts` (testli).
- **Mühendis:** kolun üstüne erişim yayı (L1 + L2), hedef artısı, θ1/θ2 yayları ve değerleri; sol altta panel: kol durumu, θ1, θ2, direk boyu, taşıyıcı x, erişim, kamera modu, konum, aktif sinyal, FPS, çizim çağrısı, üçgen.
- **Fener:** imlecin altındaki zemine sıcak nokta ışığı, ortam kararır.
- **Tıklanabilir nesneler DOM düğmesidir:** her tabela, bölüm etiketi ve öğe için şeffaf `<button>` (erişilebilir ad: "Projeler: 8 proje", "Otonom Yıldız Takip Sistemi, 2026 · takım projesi"), kamera değişince nesnenin izdüşümüne taşınır. Fare, dokunma, klavye ve ekran okuyucu aynı düğmeyi kullanır (ışın izleme yok). Gizli nesnenin düğmesi gizli; ekran dışındaki düğme odaklanınca kamera oraya gider. Üst üste binince tabela > bölüm > öğe. Sapağa girişte `aria-live` duyurusu; kart klavyeyle açılınca odak kart başlığına.

| Tuş | Ana hatta | Sapakta | Kart açıkken |
|---|---|---|---|
| ↑ / PageUp / Space | ileri | ileri | kartı bırakır, ileri |
| ↓ / PageDown / Shift+Space | geri | geri (başta devam → ana hat) | kartı bırakır, geri |
| Home / End | ana hattın başı / sonu | sapağın başı / sonu | — |
| ← / → | önceki / sonraki kavşak | önceki / sonraki çip | önceki / sonraki kart |
| Tab / Enter | tabela ve çip düğmeleri | aynı | kartın içindeki düğmeler |
| Esc | — | ana hatta dön | kartı bırak |
| ~ / ` | terminal | terminal | terminal |

Alt/Ctrl/Meta'lı basışlar ve yazı alanları tarayıcıya bırakılır (`klavyeEylemi`). Açılış sürerken herhangi bir tuş, tıklama ya da kaydırma açılışı atlatır.

### 3.6 CV indirme (M3, Burak 2026-11-30)

- Şema görünümünün üst şeridinde **TR | EN** seçici + **"PDF indir"** + **"Word indir"**. CV sitedeki içerikten üretilir (`src/cv/veri.ts`, saf, testli): build'de `/cv/tr.json` ve `/cv/en.json` statik uç noktaları yazılır; tarayıcı tıklanınca seçilen dilin verisini alır, PDF'i **pdfmake** (Roboto), Word'ü **docx** ile üretir. Kütüphaneler ve üreticiler yalnızca tıklanınca `import()` ile iner (ilk yüke girmez).
- Dosya adları: `Burak-Eren-Simsek-CV.pdf/.docx`, İngilizce `Burak-Eren-Simsek-CV-EN.pdf/.docx`.
- İçerik: başlık (ad, unvan, e-posta, GitHub, LinkedIn, "Hatay · Sivas"), Profil, Eğitim (**"4. sınıf · devam ediyor"**, mezuniyet yılı yok), Deneyim (stajlar; devam eden **"– devam" / "– present"**, ok işareti yok), Projeler (8), Yetkinlikler (seviye + araçlar + kanıt), Sertifikalar ve etkinlikler (Özgeçmiş kartı hariç). İki sayfaya sığdırma zorlaması yok. Renkler sıcak (nötr griler sıcak grilerle değişti).
- `public/cv/` PDF'leri artık gerekmiyor (eski "Yakında" mantığı kaldırıldı).

## 4. Tasarım sistemi

### 4.1 Görsel dil
Modern ve premium (ürün fotoğrafı stüdyosu hissi): tek yumuşak ışık kaynağı, derinlik, yumuşak gölgeler, metal malzeme hissi, büyük ve rahat tipografi, bol boşluk. **2026-11-23'ten beri sahnenin kendisi bir PCB'dir:** lehim maskesi koyu yeşil, bakır yollar, krem serigrafi yazıları, sıcak grafit çip gövdeleri; stüdyo hissi korunur (tek sıcak ışık, yumuşak gölge, sade). Zeminde ince serigrafi ızgarası (5 birim) ve dağınık via noktaları var (prototip); kod dokusu yok. Yedek sayfada doku yok.

### 4.2 Renkler — yeşil %60 · turuncu %30 · krem %10
Mavi ve soğuk gri **yasak**. Tüm griler sıcak (kahverengiye çalan) olmalı.

Kaynak dosya: `src/styles/tokens.css`. Gradyanlar renk durağı token'larından kurulur (`--pafta-1`/`-2`, `--kart-on-1`/`-2`, `--krem-kutu-1`/`-2`, `--zemin-isik`), böylece testler her durağı ayrı ölçer.

| Token | Koyu tema | Açık tema |
|---|---|---|
| `--zemin` | `#0B241B` (radyal: `#2C6A50` → `#0B241B`) | `#BFD0B6` (radyal: `#E6EEDF` → `#BFD0B6`) |
| `--pafta` | `linear-gradient(160deg,#18503C,#0E3326)` | `linear-gradient(170deg,#E4ECDC,#D5E2CC)` |
| `--pafta-arka-1` / `-2` | `#12392B` / `#0F3427` | `#C6D6BD` / `#B3C6A9` |
| `--kart-on` | `linear-gradient(170deg,#1E5C45,#164A37)` | `linear-gradient(170deg,#F4F7EF,#E6EEDD)` |
| `--kart-orta` / `-arka` | `#154434` / `#12392B` | `#D3E0CA` / `#C9D8BF` |
| `--metin` | `#F3EBDD` | `#0F2E22` |
| `--metin-2` | `#C9D2BC` | `#2E4A3A` |
| `--metin-3` | `#BFCABB` *(eski `#A9B7A3`, kontrast)* | `#43594A` *(eski `#4D6655`, kontrast)* |
| `--turuncu` | `#FF7A1A` — **yalnızca dolgu** | `#FF7A1A` — **yalnızca dolgu** |
| `--turuncu-cizgi` | `#FF7A1A` (seçili kutu çerçevesi, aktif pafta göstergesi) | `#C2410C` *(`#FF7A1A` açık paftada ~2:1 kalıyordu)* |
| `--turuncu-yazi` | `#FF8A3D` — yalnızca büyük metin/simge | `#973308` *(eski `#9A3408`, her yüzeyde ≥ 4.6)* |
| `--turuncu-ustu` | `#2A0E02` (turuncu dolgu üstündeki yazı) | aynı |
| `--led` | `#FFF1D6` | `#FF7A1A` |
| `--hap-zemin` | `rgba(243,235,221,0.08)` | `rgba(15,46,34,0.07)` |
| `--hap-metin` | `#DCE3D2` (hap, dil/tema düğmesi) | `#1F3D2F` |
| `--etiket-zemin` | `rgba(255,122,26,0.18)` | `rgba(234,90,20,0.14)` |
| `--sekme-zemin` | `rgba(255,122,26,0.2)` (aktif sekme) | `rgba(234,90,20,0.16)` |
| `--vurgu-metin` | `#FFD2B0` (etiket, aktif sekme yazısı) | `#973308` |
| `--menu-zemin` / `--menu-cizgi` | `rgba(255,122,26,0.08)` / `…0.25` | `rgba(234,90,20,0.08)` / `…0.25` |
| `--krem-kutu` | `linear-gradient(180deg,#FBF7EE,#EFE7D6)` | aynı |
| `--kutu-metin` | `#0F2E22` (krem kutu yazısı) | aynı |
| `--bant` | `#0A1E16` | `#13110F` |

Kural: Yeşil = zemin/kartlar. Turuncu = etkileşim (kolun metali, ana düğme, alt başlık, aktif sekme, seçili kutu, pafta göstergesi, sayılar). Krem = yazı, kutular, LED'ler.

**Renk kuralları (2026-11, `tests/renk.test.ts` denetler):**
- **"Mavi yok" tanımı (ton bandı):** (a) kroma ≥ 5 olan her rengin HSV tonu **170°–270° dışında** olmalı (camgöbeği → mavi → mavi-mor yasak; paletin en mavimsi yeşili 160°). (b) Kroma < 5 (neredeyse gri) ise **R > B** olmalı (sıcak gri). Kanal farkı (B − R) kullanılmaz: onaylı koyu yeşillerde B − R = 16…39 ve eşik yükseltilirse slate griler kaçar.
- **Kontrast (WCAG):** büyük metin (≥ 24px veya ≥ 18.66px ve kalınlık ≥ 700) **3:1**, diğer metin **4.5:1**, anlam taşıyan simge (ok, düğme glifi) ve durum çizgisi (seçili kutu, gösterge) **3:1**. Yarı saydam yüzeyler (hap, etiket, sekme, menü kutusu) alttaki yüzeyle kompozit edilerek ölçülür. Gradyanın iki ucu ayrı ölçülür. Ölçülen yüzeyler: pafta (iki uç), kart-on (iki uç), kart-orta, kart-arka, zemin; `zemin` ışık merkezi ve `pafta-arka-*` hariç (üstlerinde metin yok). Hangi metnin nerede durduğu testteki **kullanım tablosunda**; bileşenler ona uyar.
- **Turuncu üç rolde, üç token:** metin → `--turuncu-yazi` (büyük sayılar dahil; taslakta açık temadaki `#FF7A1A` sayı ~2.2:1 idi), durum çizgisi → `--turuncu-cizgi`, dolgu → `--turuncu` (ana düğme, nokta). Koyu temada `--turuncu-yazi` küçük metinde **kullanılmaz** (pafta üstünde ~3.98); küçük turuncu vurgu için `--vurgu-metin`.
- **Hakkımda unvanı 24px / 500** (taslakta 22px): koyu temada `--turuncu-yazi` pafta üstünde 3.98; 24px'te büyük metin sayılır (3:1).
- **Kart üst satırı** (mono, 13px): `--metin-2`, önünde **6px `--turuncu` nokta** (turuncu yazı değil).

**3D sahne renkleri (2026-11-23):** lehim maskesi = zemin yeşilleri (`#0B241B` … `#18503C`); bakır yollar `#D9893F` civarı (ton ~29°); tabela ve vurgu `--turuncu` `#FF7A1A`, tabela yazısı `--turuncu-ustu`; serigrafi krem `#F3EBDD`; çip gövdeleri sıcak grafit (R > B); pad'ler bakır/altın. Değerler `src/pcb/renkler.ts`'te tek yerde; `tests/renk.test.ts` "mavi yok" kuralını onlara da uygular. Işıklar da sıcak renkli (soğuk/mavi ortam ışığı yok). **Bakır yollar mat** (Burak, 2026-11-23: kameraya yakın yerde beyaza dönmesin): `metalness ≈ 0,35`, `roughness ≈ 0,7`, `envMapIntensity ≈ 0,6`; ton eşleme **`NeutralToneMapping`** (Khronos PBR Neutral: marka renklerini korur). Prototipte ölçüldü: ACES + parlak metalde ana yol ekranda açıklık %69–86 (beyaza yakın); Neutral + mat bakırda ton 28–29°, açıklık %47–52 (hedef `#D9893F`: 29°, %55). Uçtan uca denemede ana yolun ekran rengi ölçülür: ton 29° ± 6°, açıklık %40–62. Işık, speküler parlama ve ton eşleme (tone mapping) rengi kaydırabilir; bu yüzden uçtan uca denemede 3D ekran görüntüsünün pikselleri sayılır: kroma ≥ 5 olan piksellerin en fazla %0,1'i 170°–270° bandında olabilir. **3D her zaman koyu** (Burak, 2026-11-23): açık tema yalnızca yedek sayfada. 3D etkinken tema düğmesi gizlenir ve 3D kabı `color-scheme: dark` zorlar; böylece `light-dark()` token'ları DOM katmanlarında (Hakkımda paneli, detay kartı) koyu değerleri verir.

**M3 (2026-11-30):** tablo ve token'lar yeniden düzenlendi: `tokens.css` artık iki küme taşır, **şema görünümü (açık kâğıt)** ve **3D arayüzü (koyu)**; `light-dark()` ve tema düğmesi kaldırıldı. Prototipin küçük yazıda WCAG'yi geçmeyen tonları koyulaştırıldı: ana düğme `#D9601A` → `--turuncu-dolgu #C24E12` (beyaz yazıyla 4,8:1), mono gri `#7A857E` → `--metin-3 #5F6B63`, turuncu metin `--bakir #A8420F`, kart üst satırı (3D) `#FF9A4A` → `--uc-turuncu-yazi #FFB27A`, kart ipucu `#8FA898` → `--uc-metin-3 #B5C7B6`. "Beyaz" kart `#FFFDF9` (saf beyaz nötr gri sayılır). `tests/renk.test.ts` kontrast tablosunu yeni kullanımlara göre ölçer ve **bütün kaynak dosyalardaki** (`src/**/*.{ts,astro,css}`) her renk değişmezine (#hex, rgb(), 0x…) "mavi yok" kuralını uygular. 3D sahne paleti prototipinki (`renkler.ts`: tahta `#1A5A3C`, arka plan/sis `#1B3D2E`, bakır `#C77A36`; mavimsi koyu griler sıcaklarıyla değişti). **Renk yönetimi kapalı + doğrusal çıkış** (prototipin r128 davranışı: hex ekranda aynen); ışıklar prototipin değerleri (gök 0,62, güneş 1,25) × 2, ortam yansıması 0,45: prototip ekran görüntüsüyle aynı noktalarda piksel ölçülerek seçildi (tahta (47,105,73) ↔ (46,109,74)). Bakır `envMapIntensity` 0,1 (beyaza kaçmasın). Vinyet koyuluğu 0,85 (CSS).

Tema (M1–M2, M3'te kaldırıldı): varsayılan cihaz ayarı (`prefers-color-scheme`), üstteki düğmeyle değiştirilir, seçim `localStorage`'da (try/catch ile) saklanır. `<html data-theme="koyu|acik">`. Uygulama: her renk `light-dark(AÇIK, KOYU)` ile tek satırda; `:root { color-scheme: light dark }` cihaza uyar, `[data-theme]` `color-scheme`'i zorlar (JS kapalıyken de cihaz ayarı çalışır). **Yapıldı (2026-11-22):** mantık `src/tema/tema.ts` (anahtar `tema`); kayıtlı seçim `<head>`'deki satır içi `ILK_BETIK` ile ilk boyamadan önce uygulanır (meta `color-scheme` de güncellenir), kayıt yoksa `data-theme` konmaz; `TemaDugmesi.astro` JS'siz gizli (`hidden`), simge hedef temayı gösterir (koyuda güneş, açıkta ay).

### 4.3 Tipografi
- Başlıklar: **Inter Tight** 600, `letter-spacing: -0.02em`. İsim 76px, pafta başlığı 52px, kart başlığı 27px. Hakkımda unvanı 24px / 500 (`--turuncu-yazi`, bkz. §4.2).
- Gövde: **Inter** 400/500, 15–17px, satır yüksekliği 1.55–1.6.
- Sayılar/telemetri/tarih: **JetBrains Mono** 12–13px.
- Google Fonts, `display=swap`, mümkünse self-host.

### 4.4 Robot kolun görünüşü
- Tavan rayı: alüminyum (dikey gradyan), sahnenin üst kenarı boyunca.
- Taşıyıcı: koyu grafit blok, rayda kayar.
- Teleskopik direk: 3 iç içe segment (metalik yatay gradyan).
- İki link: **turuncu eloksal** (`#FF9A4D → #C2410C → #EA6A1F` çapraz gradyan), uçları yuvarlak.
- Eklemler: turuncu radyal gradyan, ortada sıcak beyaz LED (`#FFF1D6`) + hafif bulanık hale.
- Gripper: koyu gövde + iki metalik parmak; açıklık 0..1 arasında animasyonlu.
- Zemine yumuşak eliptik gölge.
- **M3:** prototipteki sade çizim uygulandı (`src/kol/kol.ts`, 2D canvas): yeşil-gri ray ve taşıyıcı, turuncu iki bağlantı (`#FF7A1A`, `#F09A55`), krem eklemler, krem iki parmaklı tutucu; taşınan çip tutucunun altında. Gradyanlı eloksal ve LED hâlesi (yukarıdaki maddeler) ileride.

---

## 5. Hareket: robot kol, kamera ve kaydırma

Bu bölüm sitenin mühendislik kalbi. Kod `src/kol/`, `src/pcb/` ve `src/hareket/` altında, **DOM'dan ve Three.js'ten bağımsız saf fonksiyonlar** olarak yazılır (test edilebilsin). Three.js yalnızca `src/pcb/sahne3d/` içinde çizer; kolun SVG'sini `src/kol/ciz.ts` günceller.

### 5.1 Mekanizma (kartezyen gantry + 2 eklemli kol)
Serbestlik dereceleri: taşıyıcı X (prizmatik), direk Z (prizmatik, teleskopik), omuz θ₁ ve dirsek θ₂ (dönel). Hedef 2 boyutlu, sistem 4 serbestlik dereceli → **fazlalık (redundancy) şu kurallarla çözülür:**

1. Taşıyıcı hedef x'i bir **ofsetle** takip eder: `xTaşıyıcı* = clamp(hedef.x − 55, sınırlar)` (kol hep hafif açılı dursun, tekil konuma girmesin).
2. Direk, kolu "rahat mesafede" tutacak kadar uzar: `d* = 0.72·(L1+L2)`, `z* = hedef.y − y0 − sqrt(max(d*² − dx², 0))`, `clamp(zMin, zMax)`.
3. Kalan 2B hedefe analitik **2-link IK** (aşağıda).

Varsayılan oranlar: `L1 = 95`, `L2 = 85` birim (ekran boyutuna göre ölçeklenir). Bitirme projesindeki gerçek kolun oranları belli olunca buraya işlenecek.

### 5.2 Ters kinematik (2 link, kosinüs teoremi)

```ts
// Taban (bx,by)'den hedef (tx,ty)'ye. Dirsek "aşağı" konfigürasyon (θ2 < 0).
// d erişim aralığına sıkıştırılır: |L1−L2| < d < L1+L2 (erişim dışı hedefte kol tam uzanır, patlamaz).
export function ik2(bx, by, tx, ty, L1, L2) {
  let dx = tx - bx, dy = ty - by;
  const d0 = Math.hypot(dx, dy) || 1;
  const d = clamp(d0, Math.abs(L1 - L2) + 1, L1 + L2 - 0.5);
  dx *= d / d0; dy *= d / d0;
  const c2 = clamp((d*d - L1*L1 - L2*L2) / (2*L1*L2), -1, 1);
  const t2 = -Math.acos(c2);
  const t1 = Math.atan2(dy, dx) - Math.atan2(L2*Math.sin(t2), L1 + L2*Math.cos(t2));
  const ex = bx + L1*Math.cos(t1), ey = by + L1*Math.sin(t1);          // dirsek
  const fx = ex + L2*Math.cos(t1+t2), fy = ey + L2*Math.sin(t1+t2);    // uç
  return { t1, t2, ex, ey, fx, fy, ulasildi: d0 <= L1 + L2 };
}
```

### 5.3 Hareket: kritik sönümlü yay
Her eksen (taşıyıcı x, direk z, hedef noktanın x ve y'si, gripper açıklığı) bağımsız bir yay-sönüm sistemiyle hedefe gider. Kol imlece yapışmaz, gerçek motor gibi gecikmeli gelir.

```ts
// ẍ = k(hedef − x) − c·ẋ ,  c = 2√k  (kritik sönüm: salınım yok, en hızlı oturma)
// Adım, denklemin TAM çözümüyle atılır (e = x − hedef, ω = √k, B = v + ω·e):
//   e(t) = (e + B·t)·e^(−ωt),  v(t) = (v − ω·B·t)·e^(−ωt)
export function yay(x, v, hedef, k, dt) {
  const w = Math.sqrt(k), e = x - hedef, B = v + w * e, s = Math.exp(-w * dt);
  return [hedef + (e + B * dt) * s, (v - w * B * dt) * s];
}
```
*(2026-11-23, M2 2. adım: ilk taslaktaki yarı örtük Euler kare hızına bağlıydı; 30 fps'te `k=12` yayı 2 sn'de hedefin %1'ine giremiyordu. Denklem ve sertlikler aynı, yalnızca integrasyon tam çözüm: her kare hızında aynı yol, hiçbir dt'de kararsızlık yok.)*
Sertlikler: taşıyıcı `k=18` (en ağır, en yavaş), direk `k=30`, uç nokta `k=70`, gripper `k=40`. `dt` en fazla 0,033 s ile sınırlanır.
Dosya `src/hareket/yay.ts`: kol ve kamera aynı yayı kullanır. Kamera sertlikleri M2'de denenip buraya yazılacak (başlangıç: ilerleme `k=12`, bakış yönü `k=20`).

### 5.4 Kol durum makinesi (M3: prototipin taşıma evreleri)

Saf modül `src/kol/durum.ts` (testli). Taşıma dört evreden geçer; taşıma yokken kol imleci izler.

| Evre / durum | Ne olur | Geçiş |
|---|---|---|
| `TAKIP` | Kol imleci izler, tutucu açık | 1,3 sn hareketsizlik → `KATLANIYOR`; çipe tıklama → `git` |
| `KATLANIYOR` | Direk kısalır, kol olduğu yerde katlanır, nefes alır gibi hafif oynar | hareket → `TAKIP` |
| `git` (KAVRAMAYA_GIT) | Açık tutucuyla çipe uzanır | uç çipe < 12 px → `kaldir` |
| `kaldir` (TASIMA) | Tutucu kapanır, çip ekranın ortasına (W/2, 0,38·H) taşınır | uç ortaya < 10 px → `tut`, kart görünür |
| `tut` (GOSTERIM) | Kart tutucunun altında | ✕ / Esc / sahneye tıklama → `don`; ← → → `don` (sonra komşu) |
| `don` (GERI_TASIMA) | Kart çipine geri taşınır | çipe < 12 px → biter; komşu seçildiyse onu almaya `git` |
| `ACILIS` / `TANITIM` | Açılışta raydan iner / rehberde hedefi gösterir | — |

Geçiş evrelerinde (`git`, `kaldir`, `don`) ← → yok sayılır (kuyruk yok). Kart alınmadan bırakılırsa taşıma iptal.

**Dinlenme ve ray (M3 son tur, Burak 2026-12-03):** dinlenmede taşıyıcı yerinde kalır, direk kısalır, kol **yukarı, rayın içine katlanır** (tabelaların ve panonun önüne düşmez; dirsek tam yukarı baksın diye uç tabandan −107,6° yönünde 22 px öteye hedeflenir). Kol çizimi rayın üstünde kırpılır. İmleci izlerken kol 0,85 opak. **Telefonda tavan rayı üst çubuğun altına iner** (`Kol.rayY` = çubuğun alt kenarı + 22 px), kol düğmelerin üstüne binmez.

### 5.5 Kolun sayfayla etkileşimi
- **Kol 2D katmandır** *(Burak onayladı, 2026-11-23; M3: SVG yerine 2D canvas, prototip)*: 3D sahnenin üstünde, ekran koordinatlarında, `pointer-events: none`. Gerekçe: (1) ray "ekranın üstünde" sabittir, dünyayla birlikte hareket etmez; (2) IK ve yay ekran pikseliyle çalışır, §4.4 görünüşü ve testler aynen kalır; (3) taşınan detay kartı HTML'dir, kol onu ekran düzleminde tutar; (4) 3D kol modeli, ışığı ve perspektifli IK işi ve bütçeyi büyütür.
- Bağlantı: çipin 3D konumu her karede ekrana izdüşürülür (`Vector3.project`) ve kolun hedefi olur. Derinlik hissi için gripper'ın altına, PCB düzleminde yumuşak bir gölge lekesi düşer (ekran noktasından tahta düzlemine ışın).
- Kol bir metnin ya da kartın üstünden geçerken yarı saydam olur (`opacity ≈ 0.85`). *(Açık karar 1.)*
- Telefonda: dokunulan noktaya uzanır, parmak kalkınca katlanır (kart açık değilse).

### 5.6 Telemetri ve Mühendis modu
- Küçük telemetri hapı: `durum · θ₁ · θ₂ · x` (JetBrains Mono, canlı); kamera için `s` ve bulunulan yer (ana hat / sapak).
- **Mühendis modu** düğmesi: kolun üstüne L₁/L₂ ölçü çizgileri, θ açı yayları, erişim sınırı (`r = L1+L2`) ve rahat mesafe (`d*`) çemberleri; 3D'de kamera yolu ve ileri bakış noktası çizilir.

### 5.7 Kamera

- Durum `src/pcb/gezinti.ts`'te (§3.2), hedef poz ve yaklaşma `src/pcb/kamera.ts`'te (testli): ana hatta s'nin 9 gerisi, 6,2 yukarısı, 12 ilerisine bakış; sapakta eksende xc = ±(4 + u), 10 geri, 8 ileri; kuş bakışında `kusPozu` (kutu kadraja sığar). s ve u önce kendi hedeflerine (oran 5/s), kamera hedef poza (oran 3,5/s) üstel yaklaşır; yuvarlanma ve sallanma yok.
- Sis kamera yüksekliğiyle uzar (yakın 30 + y, uzak 110 + 1,6·y). Güneş kamerayı izler (hedefin 22 solunda, 30 yukarısında, kameranın 26 gerisinde), gölge kutusu ±28.
- Kol taşırken kamera durmaz ama tekerlek ve dokunma sahneyi oynatmaz (§3.2).

### 5.8 Kaydırma

- `src/pcb/kaydirma.ts` (saf, testli): tekerlekte `deltaMode` (piksel / satır / sayfa) piksele çevrilir, tek olay en çok ±240 px (ışınlanma yok), **dy = −deltaY · 0,04** (yukarı = ileri). Dokunma: dy = Δy · 0,09 (aşağı çekmek ileri). Klavye adımı 6.
- Sayfanın kendisi kaymaz (3D'de `overflow: hidden`, `touch-action: none`); tekerlek olayı yalnızca 3D etkinken `preventDefault` edilir, kartın ve terminalin üstünde hiç edilmez (onlar kendi içinde kayar).
- (M2'deki atalet ve "hedef kameranın en çok 12 önünde" sınırı prototip davranışıyla değişti: kamera üstel yaklaşma sayesinde yumuşak.)

### 5.9 Açılış hareketi "Kartı çalıştır" (M3'te yapıldı)

Saf zaman çizelgesi `src/pcb/acilis.ts` (testli): 0–0,5 sn karanlık + "BES-PCB rev 1.0 · güç veriliyor…"; 0,4 sn'den itibaren konnektörden giren turuncu sinyal bakır yolları sırayla yakar (cephe 70 birim/s; parça parlaklığı max(0, 3,2 − (cephe − d0)/9)); 0,5–1 sn perde açılır; 0,7–2,3 sn ışıklar ve arka plan yükselir; 1,4 sn'de kol raydan belirir; 2,4 sn'de LED'ler yanar; 3,2 sn'de biter. Kamera bu sürede kuş bakışından Hakkımda'nın önüne iner (oran 1,4). Tıklama / tuş / kaydırma hemen atlatır; hareket azaltmada ve derin linkte yok; aynı oturumda ikinci açılışta 2 kat hızlı (sessionStorage `pcbGiris`).

### 5.10 Robot kol deneme alanı ("Kolu sen yönet")

Robot Kol kartındaki düğme ya da terminalde `demo kol`. Tam ekran tuval (`src/kol/demo.ts`): fare/parmakla hedef, kol ters kinematikle uzanır; Tutucu / Kalem ucu, Dirsek yukarı / aşağı (IK'nın iki çözümü), L1 / L2 kaydırıcıları, üç kutu taşıma, kalemle çizim, Temizle, Esc / Kapat. Canlı bilgi: θ1, θ2, mesafe, erişim, uç. Açıkken 3D döngüsü çizmez.

## 6. Dosya yapısı (M3 sonu)

```
/
├─ CLAUDE.md, astro.config.mjs, package.json
├─ public/favicon.svg
├─ scripts/
│  ├─ kontrol.mjs        (dist denetimi: TR/EN, kırık link, 404, fontlar, JS bütçesi: hemen / 3D / isteğe bağlı CV, ada ↔ <article id>)
│  └─ uctan-uca.mjs      (Playwright: masaüstü + telefon, görüntüler, CV indirme, yedeğe düşme, mavi piksel, konsol)
├─ src/
│  ├─ content.config.ts, content/{projeler/{tr,en}/*.md, stajlar, yetkinlikler, belgeler}/{tr,en}.json
│  ├─ icerik/  sema.ts (Zod) · site.ts (SiteVerisi: tek veri yapısı) · koleksiyonlar.ts · bicim.ts (staj tarihi) · kalip.ts
│  ├─ cv/      veri.ts (saf) · indir.ts · pdf.ts (pdfmake) · word.ts (docx) · kutuphaneler.d.ts
│  ├─ pages/   index.astro, en/index.astro, 404.astro, cv/[dil].json.ts
│  ├─ components/ SemaGorunumu.astro (yedek sayfa) · Pcb.astro (3D kabuğu) · DilDugmesi.astro
│  ├─ sema/sema.ts         (şema betiği: mini ekranlar, kopyala, CV, belirme)
│  ├─ hareket/yay.ts       (kritik sönümlü yay)
│  ├─ kol/     kinematik.ts · durum.ts (saf) · kol.ts (2D canvas) · demo.ts (deneme alanı)
│  ├─ pcb/     duzen.ts · dekor.ts · gezinti.ts · kamera.ts · bakis.ts · kaydirma.ts · acilis.ts · terminal.ts · veri.ts ·
│  │           kalite.ts · geometri.ts · renkler.ts · ekranlar.ts (canlı ekran çizimleri) (saf, testli) ·
│  │           giris.ts (koşullar + dinamik import + şema ↔ PCB) · arayuz.ts (3D'nin DOM arayüzü)
│  │  └─ sahne3d/ (Three.js yalnızca burada) kur.ts · kart.ts · etiketler.ts · canli.ts · malzeme.ts · yazi.ts
│  ├─ i18n/{tr,en}.json, index.ts, adres.ts · kisi.ts · layouts/Duzen.astro · styles/{tokens,temel,fontlar}.css
└─ tests/ adres, bakis, duzen (+dekor), fontlar, gezinti (+kamera, kaydırma, açılış), giris, i18n, icerik, kalite,
          kol (kinematik + durum), kontrol, renk, site (+CV), terminal (+ada), yay, yedek-font
```

M3'te silinenler: `src/pafta/*`, `src/sahne/klavye.ts`, `src/tema/tema.ts`, eski yedek sayfa bileşenleri (Pafta, Deste, Bant, OzetMenu, Hakkimda, Projeler…, TemaDugmesi, YedekSayfa), `src/pcb/{yol,hakkimda}.ts`, M2 sahne3d modülleri (tahta, yollar, cipler, panolar, tabelalar, siluetler, isik, leke, dongu).

## 7. İçerik (M3: prototipin D verisi + CV_EN; EN M6'ya kadar `taslak`)

Metinler prototipten aynen (kesme işareti tipografik ’). Kaynak dosyalar `src/content/**`, arayüz metinleri `src/i18n/{tr,en}.json`.

### Hakkımda
- Ad **Burak Eren Şimşek**, unvan **Bilgisayar Mühendisliği Öğrencisi**.
- Pano satırları: "Sivas Cumhuriyet Üniversitesi, 4. sınıf." / "STM32 ve ESP32 ile gömülü sistemler," / "yapay zekâyla buluşan projeler." Şemada + "Şu an Kapsam Elektromekanik’te uzun dönem stajdayım."
- İletişim: GitHub `github.com/simsekerenburak` · LinkedIn `linkedin.com/in/burak-eren-şimşek-` · `burakerensimsek59@gmail.com`. Şema sonu: "Birlikte çalışalım".

### Projeler — 8 (bu sırayla; şema: proje = başlık, kısa ad, üst satır, açıklama, etiketler, ekran, demo, sıra)
1. **Otonom Yıldız Takip Sistemi** (Yıldız Takip) · 2026 · takım projesi · ekran `yildiz` · "Simülasyonu aç ↗"
2. **Şimşek** · 2026 · tek kişilik · `ses`
3. **MediTrack** · tek kişilik · `lcd`
4. **Robot Kol** · Bahar 2027 · yapım aşamasında · `kol` · "Kolu sen yönet"
5. **MAMA Streetfood Hall** (MAMA) · 2026 · takım projesi · web · `menu` (**rol bilgisi yok**, uydurulmaz)
6. **Green Whisper** · takım projesi · rolüm: mobil uygulama · `bitki`
7. **Müşteri Ayrılma Tahmini** (Ayrılma Tahmini) · Türkiye Yapay Zeka Akademisi · ML bitirme ödevi · `grafik`
8. **İK Personel Veritabanı** (İK Veritabanı) · DOĞAKA stajı · Ağu–Eyl 2026 · `tablo`

### Stajlar — 3 (üst satır tarihten: "Eylül 2026 → · Sivas"; CV'de "– devam")
1. **Kapsam Elektromekanik** · Eylül 2026 → · Sivas — "Uzun dönem staj: gömülü sistemler ve mobil." (**başka ayrıntı yok**, `tests/site.test.ts` sabitler)
2. **DOĞAKA** · Ağu–Eyl 2026 · **Hatay** (prototip; M2'de "Antakya" yazıyordu) — "İK için personel veritabanı web uygulaması." (EN: "DOĞAKA (Eastern Mediterranean Development Agency)")
3. **Demircan İnşaat Elektrik** · Tem–Ağu 2026 · Antakya — "Trafo ve kısa devre hesaplarını otomatikleştiren Python aracı."

### Yetkinlikler — 5 (seviye 1 Temel · 2 Orta · 3 İleri + kanıt; yüzdelik çubuk yok)
Gömülü sistemler (İleri) · Yazılım (Orta) · Backend ve bulut (Orta) · Mobil (Temel) · Yapay zekâ (Temel); kanıt metinleri prototipteki SEV.

### Belgeler — 7 (bu sırayla; BTK ve TYZA 2026-12-07'de LinkedIn'den eklendi)
1. **NASA Space Apps Challenge 2026** · Sivas · teknik ekip · 14–15 Kasım 2026 — "Yarışmacılara teknik destek verdim. Sertifika: Galactic Team Member." (yarışmacı DEĞİL; sertifikadaki unvan aynen)
2. **Özgeçmiş** · PDF · Word — sitedeki bilgilerden üretilir (§3.6)
3. **Yapay Zekâ ile İçerik Üretimi** · BTK Akademi · Kas 2026 · yeterlilik kimliği 912010295
4. **Yapay Zeka için Python** · Türkiye Yapay Zeka Akademisi · Eyl 2026 · TYZA-72DFC55BCD
5. **Yapay Zekaya İlk Adım** · AI Business School · Eyl 2026 · doğrulama CERT-094BCBC0
6. **Data Science & ML Bootcamp** · Huawei · Ağu 2026 · katılım belgesi
7. **Flutter & Dart** · Udemy · Tem 2026 · 25,5 saatlik eğitim · doğrulama UC-593389b9-5056-430c-9ac2-48217381e84d

## 8. Telefon görünümü (390px)
- **Önce tam hâl** (aynı 3D sahne) gerçek iPhone'da denenir, ölçülür, sonra sadeleştirilir (Burak'ın kararı, 2026-11-23). Ölçülenler: 3D'nin hazır olma süresi, ortalama ve en kötü %1 kare süresi, 2 dakikada ısınma/kısılma, bellek.
- **Kalite kademeleri** (`src/pcb/sahne3d/kalite.ts`): Yüksek (gölge haritası, pixelRatio ≤ 2) · Orta (gölge haritası yok → hazır yumuşak lekeler, pixelRatio 1,5) · Düşük (pixelRatio 1, daha az ayrıntı). Başlangıç kademesi ekran boyutundan tahmin edilir, ilk 2 sn'nin kare sürelerine göre ayarlanır. Düşük kademede de sürekli < 24 fps → "Düz görünüm" önerilir.
- **Uygulama (M2 5. adım, 2026-11-23):** karar saf `src/pcb/kalite.ts` (testli), uygulama `src/pcb/sahne3d/` (`isik.ts`, `leke.ts`). Başlangıç: dokunmatik (`pointer: coarse`) → Orta; çizilecek piksel (en·boy·min(dpr,2)²) > 5,5 M → Orta; diğer → Yüksek. Ölçüm yalnızca kamera hareket ederken çizilen karelerden: 60 karede %90'lık kare süresi > 22 ms → bir kademe düş (yükseltme yok, gidip gelmesin); Düşük'te ortalama > 41,7 ms (24 fps) → `data-duz-oner` işareti (öneri arayüzü M5). Düşük kademe ızgarayı, dağınık via'ları ve ufuk silüetlerini çizmez. Güneş kamerayı izler (odak noktasının 9 solunda, 17 yukarıda, 15 arkasında): kameraya dönük çip yüzleri aydınlık, gölgeler ileri düşer. Masaüstü ölçümü: 49 çizim çağrısı, ~49 bin üçgen.
- **M3:** dikey ekranda görüş açısı genişler (`dikeyFov`: 48° + 45·(1 − en/boy), en çok 72°), Hakkımda panosu yola yaklaşır ve küçülür; üst beş düğme tek satır (390 px'te), konum hapı altında; deneme alanında bilgi kutusu akışta. Uçtan uca telefon denemesi 390 × 844'te (dokunma, kart sığması, kısa yardım, yatay kayma yok).
- **Dokunma:** dikey sürükleme = ilerleme (M3: ataletsiz, parmak aşağı = ileri); tabela/çipe dokunma = tıklama; kol dokunulan noktaya uzanır, parmak kalkınca katlanır.
- Detay kartı tam genişlik; Hakkımda paneli ekranın alt yarısında; dokunma hedefleri en az 44px; yatay sayfa kayması yok.
- Sadeleştirme adayları (ölçüme göre karar): gölge haritası, ileri bakış mesafesi, aynı anda çizilen sapak sayısı, serigrafi doku çözünürlüğü, kol ayrıntısı.

---

## 9. Yol haritası (milestone'lar)

Her milestone sonunda site canlıya çıkabilir durumda olmalı (3D hazır değilse yedek sayfa yayında kalır).

| # | Hedef | Kabul kriteri |
|---|---|---|
| **M1 İskelet** ✅ 2026-11-22 | Astro + TS, token'lar, iki tema, TR/EN, 5 bölüm statik HTML (JS'siz düz hâl), `npm run yayinla`, `kontrol.mjs`, `404.astro` | Build + test yeşil; site açılıyor; tema ve dil değişiyor; JS kapalıyken tüm içerik okunuyor |
| ~~M2 Deste ve bant~~ ✅ 2026-11-23, **iptal** | Pafta destesi + sekmeler + hash + klavye yapıldı ve yayınlandı; konsept PCB'ye dönünce iptal edildi | Kart destesi + bant yedek sayfada kalır, pafta destesi yeni M2'de silinir |
| **M2 PCB sahnesi + kaydırma** | 0) boş Three.js sahnesinin boyutunu ölç, §2.2 bütçesini kesinleştir · 1) eski pafta destesini kaldır, yedek sayfayı sadeleştir · 2) saf modüller: `duzen.ts`, `yol.ts`, `kaydirma.ts`, `hareket/yay.ts` · 3) giriş betiği, dinamik import, yedeğe düşme, "Düz görünüm" düğmesi · 4) tahta, ana hat, Hakkımda çipi + HTML paneli, sapaklar ve tabelalar (henüz girilemez), serigrafi · 5) ışık, bakır malzeme, gölge, kalite iskeleti · 6) ölç ve yayınla | duzen/yol/kaydirma/yay testleri yeşil; masaüstünde 60 fps; 3D parçası bütçe içinde (`kontrol.mjs`); JS kapalı / reduced-motion / WebGL yok → yedek sayfa; 3D ekran görüntüsünde mavi piksel yok; CLS ≤ 0,05 |
| **M2 ek (2026-11-23 akşam, Burak)** | Eğik kamera (`bakis.ts`), dik Hakkımda/İletişim panoları, kameraya dönük etiketler, Kuş bakışı + "Düz görünüm" en alta, kart dekoru (`dekor.ts`), yeni içerik (İK Personel Veritabanı, NASA Space Apps) | bakis/kusBakisi/dekor testleri yeşil; uçtan uca: kuş bakışına çık/in, etiketler okunur, yazı çakışması yok, bütçe içinde |
| **M3 Prototipi siteye taşı** ✅ 2026-11-30 | İçerik (8 proje, TR+EN, Zod), şema görünümü (açık kâğıt) + CV (PDF/Word), 3D sahne (eğik kamera, sapaklar, dekor, canlı ekranlar, açılış), robot kol + kart taşıma, Rehber / Terminal / Mühendis / Fener / Kuş bakışı, deneme alanı, Playwright uçtan uca | Birim testleri + uçtan uca yeşil; 3D parçası ≈ 156 KB gz; konsolda hata yok; yayında |
| ~~M3 Sapaklar + kamera geçişleri~~ (M3 içinde yapıldı) | Kamera durum makinesi (§5.7), tabela → dönüş ve giriş, sapakta kaydırma, öğe çipleri (B seçeneği, §3.1), konnektör çipi, "Ana hatta dön", etkileşim düğmeleri (fare/klavye/ekran okuyucu), adres ↔ konum, odak yönetimi, `aria-live` | kamera.test her geçiş; tüm içerik yalnızca klavyeyle gezilebiliyor; `/#stajlar` ve `/#stajlar-dogaka` doğrudan açılıyor |
| **M4 Kol cilası** (kalan) — kolun gradyanlı eloksal görünüşü ve LED hâlesi (§4.4), ses efektleri (açık karar 2), telemetri hapı. *(Kol, kart taşıma ve açılış M3'te yapıldı.)* Eski satır: **M4 Kol + kart taşıma** | `kinematik.ts`, kol SVG katmanı, imleç takibi, katlanma, kol durum makinesi (§5.4), detay kartı (HTML, içerik yedek sayfadan), ← → ile değiştirme, telemetri, mühendis modu · **son iş: açılış hareketi "Kartı çalıştır"** (Burak, 2026-11-23; kol ve sapaklar hazır olunca): ekran karanlık; kart kenarındaki konnektörden giren parlak turuncu sinyal bakır yolları sırayla yakar (ana hat → sapaklar), LED'ler yanar, robot kol raydan açılır, kamera kuş bakışına yakın yüksekten Hakkımda'nın önündeki eğik görünüme iner. En fazla ~3 sn; tıklama/tuş/kaydırma hemen atlatır; `prefers-reduced-motion`'da yok; aynı oturumda ikinci açılışta kısaltılmış (`sessionStorage`, try/catch). Saf zaman çizelgesi (`src/pcb/acilis.ts`, testli) | kinematik/yay/durum testleri (§10); kol + sahne 60 fps; kart içeriği yedek sayfayla aynı (tek kaynak) |
| **M5 Telefon + erişilebilirlik** | Gerçek iPhone'da ölçüm, kalite kademeleri, dokunma, sadeleştirme (§8); ekran okuyucu turu (NVDA + VoiceOver), odak sırası | Lighthouse erişilebilirlik ≥ 95 (iki görünümde); iPhone'da ≥ 30 fps (hedef 60) ya da kendiliğinden yedek sayfa |
| **M6 İçerik + EN** | Proje detay sayfaları (md gövdeleri hazır), İngilizce çevirilerin Burak tarafından onayı (`taslak` kalkar), görseller, `kontrol.mjs`'te `TASLAK_HATA = true`. *(CV M3'te tarayıcıda üretiliyor, §3.6.)* | TR/EN eşleşme kontrolü yeşil |
| **M7 Alan adı** *(is-a.dev PR #62488 Burak tarafından açıldı, 2026-11-23, incelemede; onaylanınca Cloudflare'e özel alan adı bağlanacak, o zamana kadar beklenir)* | is-a.dev'e `domains/burakerensimsek.json` (CNAME → `burakerensimsek.pages.dev`) başvurusu + Cloudflare Pages'e özel alan adı | `https://burakerensimsek.is-a.dev` açılıyor, HTTPS geçerli; Türkiye bağlantısından ECH'siz `curl` ile açılıyor |

**Durum (2026-11-30):** M3 bitti ve yayınlandı (ayrıntı ve açık sorular: `C:\Users\asus\Projects\_gorseller\ozet-m3.md`). Sırada: Burak'ın geri bildirimi, M5 (gerçek iPhone ölçümü, ekran okuyucu turu), M6 (EN çeviri onayı, proje detay sayfaları), M7 (is-a.dev).

---

## 10. Test ve doğrulama

- **Birim (Vitest, `npm test`):** `icerik` (şemalar: tek bozma → tek hata; dosyalar şemadan geçer; TR/EN eşleşmesi; 8 proje sırası, ekranlar, demolar, MAMA'da rol yok, belgeler, tipografik kesme) · `site` (SiteVerisi, staj tarihi, Kapsam gizliliği, yetkinlik ve belge metinleri, CV: dosya adları, mezuniyet yılı yok, "→" yok) · `duzen` (prototip ölçüleri, açılar, çakışmazlık, determinizm; dekor: dolu kart, çakışmazlık, 0/45/90, tahtanın içinde) · `gezinti` (ana hat, sapak, başta geri → ana hat, kuş bakışı ve dönüş, adres ↔ durum, kamera pozları, kuş bakışı her en-boyda sığar, üstel yaklaşma kare hızından bağımsız, kaydırma yönü ve sınırları, açılış çizelgesi) · `kol` (IK: uç hedefte 1e-6, bilinen açı, erişim dışı ve tabana yakın hedefte NaN yok; taşıma evreleri, ← →, iptal) · `terminal` (komutlar, takma adlar, Türkçe harfler, geçmiş; JSON adası gidiş-dönüş ve bozuk ada) · `renk` (token kontrastı + bütün kaynaklarda mavi yok) · `kontrol` (dist kuralları, bütçe: 3D / isteğe bağlı ayrımı, ada ↔ `<article id>`) · `bakis`, `giris`, `i18n`, `kalite`, `yay`, `fontlar`, `yedek-font`, `adres`.
- **Build sonrası (`npm run kontrol`):** 404, kırık link, TR/EN eşleşmesi, fontlar, JS bütçesi (hemen ≤ 15 KB hedef; 3D ≤ 170 hedef / 200 sınır; CV parçası ≤ 1 500 KB), ada ↔ şema eşleşmesi.
- **Uçtan uca (`npm run uctan-uca -- <site> [görüntü klasörü] [ek]`, Playwright + sistem Chrome; M3 son tur ek denetimleri: pano hiçbir etiketi örtmüyor (soluk değil), dinlenmede kol rayda, telefonda üst çubuk tek satır ve hedefler ≥ 40 px, kol rayı çubuğun altında, "⋯" menüsü):** masaüstü 1440×900 ve telefon 390×844 (yukarıdaki §3.2 davranışlarının hepsi, CV indirme, yedeğe düşme durumları, derin link); 3D ekran görüntüsünde mavi piksel ≤ %0,1; konsolda hata/uyarı yok.
- Elle (M5): gerçek iPhone (Safari), Firefox, NVDA + VoiceOver turu.

## 11. Açık kararlar (Burak'a sorulacak)
1. Kol yazının ya da kartın üstünden geçerken yarı saydam mı olsun, içeriğin arkasında mı kalsın? (Varsayılan: yarı saydam.)
2. Ses efektleri (sinyal vızıltısı, gripper sesi) varsayılan kapalı, açılabilir: M4 sonrası eklenecek mi?
3. Bitirme kolunun gerçek link oranları (L1/L2).
4. İleride: IK ve durum makinelerini C ile yazıp WebAssembly'ye derleme fikri (gömülü vurgusu için): ilk sürümden sonra.
5. Siteden sonra LinkedIn yetenek listesini §7 Yetkinlikler ile eşitlemek.

6. (M3) DOĞAKA'nın şehri: prototipte "Hatay", M2'de "Antakya" (Burak 2026-11-22). Şimdi prototipteki gibi Hatay.
7. (M3) Şema görünümüne geçiş kaydedilmiyor (prototip): ziyaretçi şemayı seçip sayfayı yenilerse yine 3D açılır. Kalıcı tercih istenir mi?
8. (M3) Telefonda kalite: başsız Chrome'da masaüstü ölçüldü; gerçek iPhone ölçümü M5'te.

PCB konsepti soruları 2026-11-23'te cevaplandı (prototip ölçüleri §3.1, M7 §9, 3D koyu §4.2, konnektör §3.2, kart açıkken kaydırma §3.2, özet §3.3, kol 2D §5.5, reduced-motion §3.4).
