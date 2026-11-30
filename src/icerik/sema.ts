// İçerik şemaları (Zod). content.config.ts koleksiyonları bunlarla tanımlar; testler de doğrudan bunları
// kullanır. Bu yüzden dosya yalnızca `astro/zod`'a bağlı (o da düz `zod/v4`'ün yeniden dışa aktarımı):
// `astro:content` gibi sanal modüller Vitest'te yok, şema burada durursa test edilebilir.
//
// Zod şeması ne işe yarar? Markdown dosyasının başındaki YAML bloğu (frontmatter) serbest metindir;
// yazım hatası (ör. `etiketlr:`), eksik alan veya yanlış tür sessizce siteye geçebilir. Astro build sırasında
// her dosyayı bu şemadan geçirir: uymayan dosya build'i durdurur. Şemadan ayrıca TypeScript tipi çıkar.
//
// M3 (2026-11-30): alanlar Burak'ın onayladığı prototipin verisine (prototip-pcb.html → D, CV_EN) göre sadeleşti.
// Kartın üst satırı ("2026 · takım projesi") serbest metin: prototipteki gibi aynen yazılır, hesaplanmaz.
import { z } from 'astro/zod';

/** Kısa ad: 3D'deki çip etiketine ve şema görünümündeki gezinmeye sığmalı ("İK Veritabanı", 13). */
export const KISA_AD_EN_FAZLA = 20;

/** Proje çipinin canlı mini ekranı (src/pcb/ekranlar.ts'teki çizimler). */
export const EKRANLAR = ['yildiz', 'ses', 'lcd', 'kol', 'tablo', 'menu', 'bitki', 'grafik'] as const;
export type EkranTuru = (typeof EKRANLAR)[number];

const metin = z.string().trim().min(1);

/** Sayfa içi kimlikte kullanılacak kısa ad: küçük harf, rakam, tire ("dogaka", "ozgecmis"). */
const kimlik = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'id yalnızca küçük harf, rakam ve tire içermeli');

/**
 * Kartın altındaki eylem düğmesi:
 *   baglanti → yeni sekmede açılan https adresi ("Simülasyonu aç ↗")
 *   kol      → robot kol deneme alanı ("Kolu sen yönet")
 *   cv       → şema görünümü, CV indirme ("Özgeçmişi aç")
 * Adres yalnızca https: `javascript:` gibi adresler href'e hiç ulaşamaz.
 */
export const demoSemasi = z.discriminatedUnion('tur', [
  z.object({ tur: z.literal('baglanti'), ad: metin, adres: z.url({ protocol: /^https$/ }) }).strict(),
  z.object({ tur: z.literal('kol'), ad: metin }).strict(),
  z.object({ tur: z.literal('cv'), ad: metin }).strict(),
]);
export type Demo = z.output<typeof demoSemasi>;

/**
 * Bir projenin frontmatter'ı. Her proje iki dosyadır: `projeler/tr/<slug>.md` ve `projeler/en/<slug>.md`.
 * Dil klasörden gelir; çevrilmeyen alanlar (ekran, demo türü/adresi, sira) iki dosyada aynı olmalı
 * (tests/icerik.test.ts denetler). Markdown gövdesi M6'daki proje detay sayfasının uzun metnidir.
 *
 * `.strict()`: şemada olmayan bir anahtar hata verir. Böylece `etiketlr:` gibi bir yazım hatası
 * "opsiyonel alan boş kalmış" diye sessizce geçmez.
 */
export const projeSemasi = z
  .object({
    /** Kart başlığı: "Otonom Yıldız Takip Sistemi" */
    baslik: metin,
    /** 3D çip etiketi ve terminal listesi için kısa ad: "Yıldız Takip" */
    kisaAd: metin.max(KISA_AD_EN_FAZLA),
    /** Kartın üst satırı, aynen: "2026 · takım projesi", "Bahar 2027 · yapım aşamasında" */
    ustSatir: metin,
    /** Kart ve CV açıklaması (uzun metin md gövdesinde) */
    aciklama: metin.max(600),
    /** Teknoloji hapları: "STM32F401RE", "PyQt6" … */
    etiketler: z.array(metin).min(1).max(8),
    /** Çipin üstündeki canlı mini ekran (yoksa düz krem etiket) */
    ekran: z.enum(EKRANLAR).optional(),
    demo: demoSemasi.optional(),
    /** Sapaktaki ve şema görünümündeki sıra (1 = ilk). */
    sira: z.number().int().min(1),
    /** Kaba çeviri mi? EN içerik M6'ya kadar `true` (kontrol.mjs sayfa düzeyinde uyarır). */
    taslak: z.boolean().default(false),
  })
  .strict();

/** Şemadan geçmiş (varsayılanları doldurulmuş) proje verisi. */
export type Proje = z.output<typeof projeSemasi>;

// ─── Ortak parçalar (JSON koleksiyonları) ──────────────────────────────────
// Stajlar, Yetkinlikler ve Belgeler dil başına TEK JSON dosyasıdır: src/content/<ad>/{tr,en}.json.
// Dosya = { taslak, <liste> }; listedeki SIRA sapaktaki sıradır. Her öğenin `id`'si iki dilde aynıdır
// (sayfa içi kimlik ve TR↔EN eşleşmesi için).

/** Ay hassasiyetinde tarih: "2026-09". Bu biçimde metin karşılaştırması tarih karşılaştırmasıdır. */
export const ayTarihi = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'tarih "YYYY-AA" biçiminde olmalı (ör. 2026-09)');

/** Listede aynı id iki kez geçmesin (kart kimlikleri sayfada benzersiz olmalı). */
const benzersizIdler = (liste: { id: string }[]) => new Set(liste.map((x) => x.id)).size === liste.length;
const benzersiz = (liste: string[]) => new Set(liste).size === liste.length;

// ─── Stajlar ───────────────────────────────────────────────────────────────

/**
 * Bir staj. Bitiş yoksa staj devam ediyor demektir: üst satır "Eylül 2026 → · Sivas", CV'de "Eylül 2026 – devam".
 * GİZLİLİK (CLAUDE.md §0.7): Kapsam stajında yalnızca "uzun dönem staj: gömülü sistemler ve mobil" yazar;
 * tests/site.test.ts Kapsam kaydının tam içeriğini sabitler.
 */
export const stajSemasi = z
  .object({
    id: kimlik,
    /** 3D çip etiketi: "Kapsam" */
    kisaAd: metin.max(KISA_AD_EN_FAZLA),
    /** Kart başlığı: "Kapsam Elektromekanik" */
    ad: metin,
    /** Üst satırda tarihten sonra: "Sivas" */
    sehir: metin,
    baslangic: ayTarihi,
    bitis: ayTarihi.optional(),
    aciklama: metin.max(240),
    etiketler: z.array(metin).min(1).max(8),
  })
  .strict()
  .refine((s) => s.bitis === undefined || s.bitis >= s.baslangic, {
    message: 'bitis, baslangic’tan önce olamaz',
    path: ['bitis'],
  });

export const stajlarDosyasiSemasi = z
  .object({
    taslak: z.boolean().default(false),
    stajlar: z.array(stajSemasi).min(1).refine(benzersizIdler, 'staj id’leri benzersiz olmalı'),
  })
  .strict();

export type Staj = z.output<typeof stajSemasi>;
export type StajlarDosyasi = z.output<typeof stajlarDosyasiSemasi>;

// ─── Yetkinlikler ──────────────────────────────────────────────────────────

/** Seviye: 1 Temel, 2 Orta, 3 İleri (adları i18n'de). Yüzdelik çubuk YOK; şemada 3 LED'lik gösterge. */
export const SEVIYELER = [1, 2, 3] as const;

export const yetkinlikSemasi = z
  .object({
    id: kimlik,
    /** 3D çip etiketi: "Gömülü" */
    kisaAd: metin.max(KISA_AD_EN_FAZLA),
    /** Kart başlığı: "Gömülü sistemler" */
    ad: metin,
    seviye: z.union([z.literal(1), z.literal(2), z.literal(3)]),
    /** Seviyeyi gösteren işler, serbest metin: "Yıldız Takip, MediTrack ve Robot Kol projeleri · …" */
    kanit: metin.max(300),
    /** Araçlar (kartta hap olarak). */
    araclar: z.array(metin).min(1).max(10).refine(benzersiz, 'aynı araç iki kez yazılmış'),
  })
  .strict();

export const yetkinliklerDosyasiSemasi = z
  .object({
    taslak: z.boolean().default(false),
    alanlar: z.array(yetkinlikSemasi).min(1).refine(benzersizIdler, 'alan id’leri benzersiz olmalı'),
  })
  .strict();

export type Yetkinlik = z.output<typeof yetkinlikSemasi>;
export type YetkinliklerDosyasi = z.output<typeof yetkinliklerDosyasiSemasi>;

// ─── Belgeler ──────────────────────────────────────────────────────────────

/** Belge türü: özgeçmiş (sitedeki veriden üretilir) ya da sertifika / katılım belgesi. */
export const BELGE_TURLERI = ['cv', 'sertifika'] as const;

export const belgeSemasi = z
  .object({
    id: kimlik,
    tur: z.enum(BELGE_TURLERI),
    /** 3D çip etiketi: "YZ İlk Adım" */
    kisaAd: metin.max(KISA_AD_EN_FAZLA),
    /** Kart başlığı: belgenin adı */
    ad: metin,
    /** Üst satır, aynen: "AI Business School · Eyl 2026", "Sivas · teknik ekip · 14–15 Kasım 2026" */
    ustSatir: metin,
    /** Açıklama. Doğrulama numarası ayrı alanda: kartta "Doğrulama: …" + Kopyala düğmesi. */
    aciklama: metin.max(240).optional(),
    /** Yeterlilik / doğrulama numarası: "CERT-094BCBC0", "UC-…" */
    dogrulamaNo: z.string().regex(/^[A-Za-z0-9-]+$/, 'doğrulama numarası yalnızca harf, rakam ve tire').optional(),
    /** Şema görünümündeki rozet: "NASA", "CV", "AI" (en fazla 4 karakter) */
    rozet: metin.max(4),
    etiketler: z.array(metin).min(1).max(6),
    demo: demoSemasi.optional(),
  })
  .strict()
  .refine((b) => b.aciklama !== undefined || b.dogrulamaNo !== undefined, {
    message: 'açıklama ya da doğrulama numarasından en az biri olmalı',
    path: ['aciklama'],
  });

export const belgelerDosyasiSemasi = z
  .object({
    taslak: z.boolean().default(false),
    belgeler: z.array(belgeSemasi).min(1).refine(benzersizIdler, 'belge id’leri benzersiz olmalı'),
  })
  .strict();

export type Belge = z.output<typeof belgeSemasi>;
export type BelgelerDosyasi = z.output<typeof belgelerDosyasiSemasi>;
