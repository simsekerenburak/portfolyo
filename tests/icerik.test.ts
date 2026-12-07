// İçerik koleksiyonu denetimi: src/icerik/sema.ts (Zod şemaları) ve src/content/** dosyaları.
//   1) Önce ölçüm aleti: şemalar hatalı veriyi gerçekten reddediyor mu? ("tek bozma → tek hata")
//   2) Her dosya şemadan geçiyor mu?
//   3) TR ve EN aynı öğeleri, aynı çevrilmeyen alanlarla taşıyor mu?
//   4) İçerik görevle (prototip-pcb.html → D, CV_EN) ve CLAUDE.md §7 ile uyuşuyor mu?
import { describe, expect, it } from 'vitest';
import {
  KISA_AD_EN_FAZLA,
  belgeSemasi,
  belgelerDosyasiSemasi,
  projeSemasi,
  stajSemasi,
  stajlarDosyasiSemasi,
  yetkinlikSemasi,
  yetkinliklerDosyasiSemasi,
} from '../src/icerik/sema';
import { hamProjeler, jsonIcerik, projeKayitlari, projeler } from './yardimci/icerik';

const DILLER = ['tr', 'en'] as const;

// ─── 1) Şemalar ────────────────────────────────────────────────────────────
const PROJE = {
  baslik: 'Örnek Proje',
  kisaAd: 'Örnek',
  ustSatir: '2026 · takım projesi',
  aciklama: 'Kısa açıklama.',
  etiketler: ['C'],
  sira: 1,
};

describe('proje şeması', () => {
  it('geçerli örnek geçiyor; taslak verilmezse false', () => {
    expect(projeSemasi.parse(PROJE).taslak).toBe(false);
  });

  it.each([
    ['zorunlu alan eksik', { ...PROJE, baslik: undefined }],
    ['boş başlık', { ...PROJE, baslik: '   ' }],
    ['bilinmeyen anahtar (yazım hatası)', { ...PROJE, etiketlr: ['C'] }],
    ['etiket yok', { ...PROJE, etiketler: [] }],
    ['kısa ad etikete sığmıyor', { ...PROJE, kisaAd: 'x'.repeat(KISA_AD_EN_FAZLA + 1) }],
    ['bilinmeyen ekran', { ...PROJE, ekran: 'radar' }],
    ['demo bağlantısı http', { ...PROJE, demo: { tur: 'baglanti', ad: 'Aç', adres: 'http://ornek.dev' } }],
    ['demo bağlantısı javascript:', { ...PROJE, demo: { tur: 'baglanti', ad: 'Aç', adres: 'javascript:alert(1)' } }],
    ['bağlantı demosunda adres yok', { ...PROJE, demo: { tur: 'baglanti', ad: 'Aç' } }],
    ['bilinmeyen demo türü', { ...PROJE, demo: { tur: 'video', ad: 'İzle' } }],
    ['sıra sıfır', { ...PROJE, sira: 0 }],
    ['açıklama çok uzun', { ...PROJE, aciklama: 'x'.repeat(601) }],
  ])('reddediyor: %s', (_, veri) => {
    expect(projeSemasi.safeParse(veri).success).toBe(false);
  });

  it.each([
    ['ekran + bağlantı demosu', { ...PROJE, ekran: 'yildiz', demo: { tur: 'baglanti', ad: 'Aç ↗', adres: 'https://ornek.dev/' } }],
    ['kol demosu', { ...PROJE, ekran: 'kol', demo: { tur: 'kol', ad: 'Kolu sen yönet' } }],
  ])('kabul ediyor: %s', (_, veri) => {
    expect(projeSemasi.safeParse(veri).success).toBe(true);
  });
});

describe('staj, yetkinlik, belge şemaları', () => {
  const STAJ = { id: 'ornek', kisaAd: 'Örnek', ad: 'Örnek A.Ş.', sehir: 'Sivas', baslangic: '2026-07', bitis: '2026-08', aciklama: 'x', etiketler: ['C'] };
  const ALAN = { id: 'gomulu', kisaAd: 'Gömülü', ad: 'Gömülü sistemler', seviye: 3, kanit: 'x', araclar: ['C'] };
  const BELGE = { id: 'b', tur: 'sertifika', kisaAd: 'B', ad: 'Belge', ustSatir: 'Kurum · 2026', aciklama: 'x', rozet: 'B', etiketler: ['Kurs'] };

  it('geçerli örnekler geçiyor; bitişsiz staj (devam eden) da geçiyor', () => {
    expect(stajSemasi.safeParse(STAJ).success).toBe(true);
    const { bitis: _, ...devam } = STAJ;
    expect(stajSemasi.safeParse(devam).success).toBe(true);
    expect(yetkinlikSemasi.safeParse(ALAN).success).toBe(true);
    expect(belgeSemasi.safeParse(BELGE).success).toBe(true);
    const { aciklama: __, ...yalnizNo } = BELGE;
    expect(belgeSemasi.safeParse({ ...yalnizNo, dogrulamaNo: 'CERT-1' }).success).toBe(true);
  });

  it.each([
    ['staj: id büyük harf', stajSemasi, { ...STAJ, id: 'Ornek' }],
    ['staj: tarih biçimi', stajSemasi, { ...STAJ, baslangic: '2026-7' }],
    ['staj: bitiş başlangıçtan önce', stajSemasi, { ...STAJ, baslangic: '2026-09', bitis: '2026-08' }],
    ['staj: bilinmeyen anahtar', stajSemasi, { ...STAJ, tanim: 'yaz stajı' }],
    ['yetkinlik: seviye 4', yetkinlikSemasi, { ...ALAN, seviye: 4 }],
    ['yetkinlik: seviye 0', yetkinlikSemasi, { ...ALAN, seviye: 0 }],
    ['yetkinlik: aynı araç iki kez', yetkinlikSemasi, { ...ALAN, araclar: ['C', 'C'] }],
    ['belge: bilinmeyen tür', belgeSemasi, { ...BELGE, tur: 'diploma' }],
    ['belge: rozet 5 harf', belgeSemasi, { ...BELGE, rozet: 'ABCDE' }],
    ['belge: ne açıklama ne doğrulama', belgeSemasi, { ...BELGE, aciklama: undefined }],
    ['belge: doğrulama numarasında boşluk', belgeSemasi, { ...BELGE, dogrulamaNo: 'CERT 1' }],
  ])('reddediyor: %s', (_, sema, veri) => {
    expect(sema.safeParse(veri).success).toBe(false);
  });
});

// ─── 2) Her dosya şemadan geçiyor ──────────────────────────────────────────
describe('içerik dosyaları şemadan geçiyor', () => {
  for (const dil of DILLER) {
    for (const [slug, ham] of hamProjeler(dil)) {
      it(`projeler/${dil}/${slug}.md`, () => {
        const r = projeSemasi.safeParse(ham);
        expect(r.success, r.success ? '' : JSON.stringify(r.error.issues)).toBe(true);
      });
    }
    it.each([
      ['stajlar', stajlarDosyasiSemasi],
      ['yetkinlikler', yetkinliklerDosyasiSemasi],
      ['belgeler', belgelerDosyasiSemasi],
    ] as const)(`%s/${dil}.json`, (ad, sema) => {
      const r = sema.safeParse(jsonIcerik(ad, dil));
      expect(r.success, r.success ? '' : JSON.stringify(r.error.issues)).toBe(true);
    });
  }
});

// ─── 3) TR ↔ EN eşleşmesi ──────────────────────────────────────────────────
describe('TR ve EN aynı öğeleri taşıyor', () => {
  it('aynı proje dosyaları; çevrilmeyen alanlar (sıra, ekran, demo türü ve adresi, etiket sayısı) aynı', () => {
    const tr = projeler('tr');
    const en = projeler('en');
    expect([...en.keys()].sort()).toEqual([...tr.keys()].sort());
    for (const [slug, p] of tr) {
      const e = en.get(slug)!;
      expect({ sira: e.sira, ekran: e.ekran, demoTur: e.demo?.tur, adres: e.demo && 'adres' in e.demo ? e.demo.adres : undefined }, slug).toEqual({
        sira: p.sira,
        ekran: p.ekran,
        demoTur: p.demo?.tur,
        adres: p.demo && 'adres' in p.demo ? p.demo.adres : undefined,
      });
      expect(e.etiketler.length, slug).toBe(p.etiketler.length);
    }
  });

  it.each(['stajlar', 'yetkinlikler', 'belgeler'] as const)('%s: aynı kimlikler aynı sırada', (ad) => {
    const liste = (dil: string) => {
      const d = jsonIcerik(ad, dil) as Record<string, { id: string }[]>;
      return (d.stajlar ?? d.alanlar ?? d.belgeler)!.map((x) => x.id);
    };
    expect(liste('en')).toEqual(liste('tr'));
  });

  it('TR asıl dil: taslak değil; EN M6’ya kadar taslak (kaba çeviri)', () => {
    expect([...projeler('tr').values()].every((p) => !p.taslak)).toBe(true);
    expect([...projeler('en').values()].every((p) => p.taslak)).toBe(true);
  });
});

// ─── 4) İçerik görevle uyuşuyor ────────────────────────────────────────────
describe('içerik (prototip D verisi, 2026-11-30)', () => {
  it('8 proje, bu sırayla', () => {
    expect(projeKayitlari('tr').map((p) => p.veri.kisaAd)).toEqual([
      'Yıldız Takip',
      'Şimşek',
      'MediTrack',
      'Robot Kol',
      'MAMA',
      'Green Whisper',
      'Ayrılma Tahmini',
      'İK Veritabanı',
    ]);
  });

  it('her projenin canlı ekranı var; Yıldız Takip simülasyon bağlantısı, Robot Kol deneme alanı', () => {
    const p = projeKayitlari('tr');
    expect(p.map((x) => x.veri.ekran)).toEqual(['yildiz', 'ses', 'lcd', 'kol', 'menu', 'bitki', 'grafik', 'tablo']);
    expect(p[0]!.veri.demo).toEqual({ tur: 'baglanti', ad: 'Simülasyonu aç ↗', adres: 'https://claude.ai/artifact/EwRFr91qokqkKHa9dAEY6E' });
    expect(p[3]!.veri.demo).toEqual({ tur: 'kol', ad: 'Kolu sen yönet' });
  });

  it('MAMA’da rol bilgisi yok (uydurma rol yazılmaz)', () => {
    for (const dil of DILLER) {
      const mama = projeler(dil).get('mama')!;
      expect(`${mama.ustSatir} ${mama.aciklama}`.toLocaleLowerCase(dil)).not.toMatch(/rol|role/);
    }
  });

  it('belgeler: NASA (teknik ekip, sertifikadaki unvan aynen), Özgeçmiş, BTK, TYZA, YZ İlk Adım, Huawei, Flutter', () => {
    const b = belgelerDosyasiSemasi.parse(jsonIcerik('belgeler', 'tr')).belgeler;
    expect(b.map((x) => x.id)).toEqual(['nasa-space-apps', 'ozgecmis', 'btk-yz-icerik', 'tyza-python', 'ai-business-school', 'huawei', 'udemy-flutter']);
    expect(b[0]!.ustSatir).toContain('teknik ekip');
    expect(b[0]!.aciklama).toContain('Galactic Team Member');
    expect(b[2]!.dogrulamaNo).toBe('912010295');
    expect(b[3]!.dogrulamaNo).toBe('TYZA-72DFC55BCD');
    expect(b[4]!.dogrulamaNo).toBe('CERT-094BCBC0');
    expect(b[6]!.dogrulamaNo).toBe('UC-593389b9-5056-430c-9ac2-48217381e84d');
  });

  it('metinlerde düz kesme işareti yok (tipografik ’)', () => {
    for (const dil of DILLER) {
      for (const [slug, p] of projeler(dil)) expect(`${p.baslik}${p.ustSatir}${p.aciklama}`, slug).not.toContain("'");
      for (const ad of ['stajlar', 'yetkinlikler', 'belgeler']) expect(JSON.stringify(jsonIcerik(ad, dil)), `${ad}/${dil}`).not.toContain("'");
    }
  });
});
