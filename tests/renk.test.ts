// tokens.css renk denetimi:
//   1) ölçüm aletinin (renk matematiği) doğruluğu,
//   2) "mavi ve soğuk gri yok" kuralı (CLAUDE.md §4.2),
//   3) metin/yüzey çiftlerinde WCAG kontrastı (kullanım tablosuna göre, iki temada).
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  SIMGE_ESIGI,
  kompozit,
  kontrast,
  kontrastEsigi,
  renkCoz,
  sogukRenkSebebi,
  tonVeKroma,
  type RGB,
  type RGBA,
} from './yardimci/renk';
import { renkLiteralleri, tokenlariOku, yorumlariSil, type Tema } from './yardimci/tokenlar';

const kokUrl = new URL('../', import.meta.url);
import { RENK_3D } from '../src/pcb/renkler';

// Dosya diskten okunur. (`?raw` içe aktarma KULLANMA: Vitest CSS dosyalarını varsayılan olarak
// boş metne çevirir, testler boş dosyayı ölçüp yanıltıcı sonuç verir.)
const css = readFileSync(new URL('../src/styles/tokens.css', import.meta.url), 'utf8');
const rgb = (r: RGBA): RGB => [r[0], r[1], r[2]];
const tokenlar = tokenlariOku(css);

function tokenRengi(ad: string, tema: Tema): RGBA {
  const t = tokenlar.get(ad);
  if (!t) throw new Error(`tokens.css içinde ${ad} tanımlı değil`);
  return renkCoz(t[tema]);
}

function opakRenk(ad: string, tema: Tema): RGB {
  const r = tokenRengi(ad, tema);
  if (r[3] !== 1) throw new Error(`${ad} (${tema}) opak olmalı, alfa = ${r[3]}`);
  return rgb(r);
}

// ─── 1) Ölçüm aleti ────────────────────────────────────────────────────────
describe('renk matematiği (önce ölçüm aletini doğrula)', () => {
  it('siyah/beyaz 21:1, aynı renk 1:1', () => {
    expect(kontrast([0, 0, 0], [255, 255, 255])).toBeCloseTo(21, 6);
    expect(kontrast([24, 80, 60], [24, 80, 60])).toBeCloseTo(1, 6);
  });

  it('bilinen değer: #767676 beyaz üstünde 4.54:1 (AA sınırını geçen en açık gri)', () => {
    expect(kontrast(rgb(renkCoz('#767676')), [255, 255, 255])).toBeCloseTo(4.54, 2);
  });

  it('kontrast simetrik: sıra önemli değil', () => {
    const a = rgb(renkCoz('#FF8A3D'));
    const b = rgb(renkCoz('#18503C'));
    expect(kontrast(a, b)).toBe(kontrast(b, a));
  });

  it('kompozit: %50 beyaz siyah üstünde orta gri olur', () => {
    expect(kompozit([255, 255, 255, 0.5], [0, 0, 0])).toEqual([127.5, 127.5, 127.5]);
    expect(kompozit([10, 20, 30, 1], [200, 200, 200])).toEqual([10, 20, 30]);
    expect(kompozit([10, 20, 30, 0], [200, 200, 200])).toEqual([200, 200, 200]);
  });

  it('ton: kırmızı 0°, yeşil 120°, mavi 240°; gri kroma 0', () => {
    expect(tonVeKroma([255, 0, 0]).ton).toBe(0);
    expect(tonVeKroma([0, 255, 0]).ton).toBe(120);
    expect(tonVeKroma([0, 0, 255]).ton).toBe(240);
    expect(tonVeKroma([128, 128, 128]).kroma).toBe(0);
  });

  it('renk ayrıştırma: #RGB, #RRGGBB, #RRGGBBAA, rgb(), rgba()', () => {
    expect(renkCoz('#abc')).toEqual([170, 187, 204, 1]);
    expect(renkCoz('#FF7A1A')).toEqual([255, 122, 26, 1]);
    expect(renkCoz('#FF000080')[3]).toBeCloseTo(128 / 255, 6);
    expect(renkCoz('rgb(1, 2, 3)')).toEqual([1, 2, 3, 1]);
    expect(renkCoz('rgba(243, 235, 221, 0.08)')).toEqual([243, 235, 221, 0.08]);
    expect(() => renkCoz('blue')).toThrow();
  });

  it('eşik: 24px+ veya 18.66px+kalın → 3:1, diğerleri 4.5:1', () => {
    expect(kontrastEsigi(24, 400)).toBe(3);
    expect(kontrastEsigi(56, 600)).toBe(3);
    expect(kontrastEsigi(18.66, 700)).toBe(3);
    expect(kontrastEsigi(18.66, 600)).toBe(4.5); // 600 WCAG'ye göre "kalın" değil
    expect(kontrastEsigi(23.9, 500)).toBe(4.5);
    expect(kontrastEsigi(12, 400)).toBe(4.5);
  });

  it('token okuyucu: light-dark() içindeki rgba() virgülleri bölmeyi bozmaz', () => {
    const t = tokenlariOku(':root{ --x: light-dark(rgba(1, 2, 3, 0.5), #FFFFFF); --y: #000; }');
    expect(t.get('--x')).toEqual({ acik: 'rgba(1, 2, 3, 0.5)', koyu: '#FFFFFF' });
    expect(t.get('--y')).toEqual({ acik: '#000', koyu: '#000' });
  });
});

// ─── 2) Mavi ve soğuk gri yok ─────────────────────────────────────────────
describe('"mavi ve soğuk gri yok" kuralı', () => {
  it('negatif kontrol: kural gerçek mavileri ve soğuk grileri yakalıyor', () => {
    // mavi, camgöbeği, slate griler, soğuk gri, tam nötr gri
    for (const r of ['#3B82F6', '#06B6D4', '#94A3B8', '#64748B', '#6B7280', '#808080']) {
      expect(sogukRenkSebebi(rgb(renkCoz(r))), r).not.toBeNull();
    }
  });

  it('pozitif kontrol: paletin yeşilleri, sıcak grisi, kremi ve turuncusu geçiyor', () => {
    for (const r of ['#1E5C45', '#154434', '#13110F', '#F3EBDD', '#FF7A1A']) {
      expect(sogukRenkSebebi(rgb(renkCoz(r))), r).toBeNull();
    }
  });

  const literaller = renkLiteralleri(css);

  it('tokens.css içinde renkler bulundu (tarayıcı boş dönmüyor)', () => {
    expect(literaller.length).toBeGreaterThan(20);
  });

  it.each(literaller)('%s mavi değil, gri ise sıcak', (lit) => {
    expect(sogukRenkSebebi(rgb(renkCoz(lit))), lit).toBeNull();
  });

  // 3D sahnenin paleti (src/pcb/renkler.ts, CLAUDE.md §4.2): ışıklar dahil hepsi aynı kurala uyar.
  it.each(Object.entries(RENK_3D))('3D: %s (%s) mavi değil, gri ise sıcak', (_ad, deger) => {
    expect(sogukRenkSebebi(rgb(renkCoz(deger))), deger).toBeNull();
  });
});

// ─── 2b) Bütün kaynak dosyalar: mavi yok ────────────────────────────────────
// Renk yalnızca tokens.css'te değil: SVG çizimleri (.astro), canvas çizimleri (src/pcb/ekranlar.ts, kol), 3D sahne.
// Bunlardaki her #hex / rgb() / 0x… değişmezi aynı kurala uyar.
function kaynakDosyalari(klasor: string): string[] {
  return readdirSync(new URL(klasor, kokUrl), { withFileTypes: true }).flatMap((d) =>
    d.isDirectory()
      ? kaynakDosyalari(`${klasor}${d.name}/`)
      : /\.(ts|astro|css)$/.test(d.name) && !d.name.endsWith('.d.ts')
        ? [`${klasor}${d.name}`]
        : [],
  );
}

describe('"mavi yok": bütün kaynak dosyalardaki renk değişmezleri', () => {
  const liste = kaynakDosyalari('src/');
  it('kaynak dosyalar bulundu', () => {
    expect(liste.length).toBeGreaterThan(20);
  });
  for (const yol of liste) {
    const metin = yorumlariSil(readFileSync(new URL(yol, kokUrl), 'utf8')).replace(/(^|[^:])\/\/[^\n]*/g, '$1');
    const hex = metin.match(/#[0-9a-f]{6}\b|#[0-9a-f]{3}\b/gi) ?? [];
    const rgbler = (metin.match(/rgba?\([\d\s.,]+\)/gi) ?? []).filter((x) => x.split(',').length >= 3);
    const ucluk = (metin.match(/0x[0-9a-f]{6}\b/gi) ?? []).map((x) => `#${x.slice(2)}`);
    const lit = [...new Set([...hex, ...rgbler, ...ucluk])];
    if (!lit.length) continue;
    it.each(lit)(`${yol}: %s`, (l) => {
      expect(sogukRenkSebebi(rgb(renkCoz(l))), `${yol}: ${l}`).toBeNull();
    });
  }
});

// ─── 3) Kontrast ──────────────────────────────────────────────────────────
// Metnin durabileceği opak yüzeyler.
const KAGIT = ['--kagit', '--kart'] as const;
const SON = ['--son-zemin-1', '--son-zemin-2'] as const;

interface Kullanim {
  /** nerede, ne */
  ne: string;
  /** metnin (veya simgenin / durum çizgisinin) renk token'ı */
  metin: string;
  /** altındaki opak yüzey(ler) */
  yuzey: readonly string[];
  px: number;
  kalinlik: number;
  /** metin değil, anlam taşıyan simge / durum çizgisi → WCAG 1.4.11, 3:1 */
  simge?: true;
}

// Şema görünümü (SemaGorunumu.astro) ve 3D arayüzü (Pcb.astro). Bileşenler bu tabloya uymalı.
const KULLANIMLAR: Kullanim[] = [
  // Şema: kâğıt ve kartlar
  { ne: 'İsim (h1)', metin: '--baslik', yuzey: KAGIT, px: 38, kalinlik: 600 },
  { ne: 'Unvan', metin: '--bakir', yuzey: KAGIT, px: 18, kalinlik: 600 },
  { ne: 'Gövde metni', metin: '--metin', yuzey: KAGIT, px: 14, kalinlik: 400 },
  { ne: 'İkincil metin (tanıtım, açıklama, gezinme)', metin: '--metin-2', yuzey: [...KAGIT, '--hap-zemin'], px: 14, kalinlik: 400 },
  { ne: 'Mono küçük yazı (HAKKIMDA, doğrulama no, sayaç)', metin: '--metin-3', yuzey: KAGIT, px: 12, kalinlik: 400 },
  { ne: 'Kart üst satırı', metin: '--bakir', yuzey: KAGIT, px: 13, kalinlik: 400 },
  { ne: 'Sayılar (8 proje)', metin: '--bakir', yuzey: ['--kart'], px: 26, kalinlik: 600 },
  { ne: 'Teknoloji hapı', metin: '--hap-metin', yuzey: ['--hap-zemin'], px: 12, kalinlik: 400 },
  { ne: 'Rozet', metin: '--rozet-yazi', yuzey: ['--rozet-zemin'], px: 15, kalinlik: 600 },
  { ne: 'Ana düğme (turuncu dolgu)', metin: '--turuncu-dolgu-yazi', yuzey: ['--turuncu-dolgu'], px: 14, kalinlik: 500 },
  { ne: 'Koyu düğme (PDF/Word indir)', metin: '--baslik-yazi', yuzey: ['--baslik'], px: 14, kalinlik: 500 },
  { ne: 'İletişim kutusu metni', metin: '--baslik-yazi', yuzey: SON, px: 14, kalinlik: 400 },
  { ne: 'Klavye odak halkası', metin: '--odak', yuzey: [...KAGIT, '--hap-zemin'], px: 2, kalinlik: 400, simge: true },
  { ne: 'Seçili kart çerçevesi / yanık LED', metin: '--turuncu-dolgu', yuzey: KAGIT, px: 2, kalinlik: 400, simge: true },
  // 3D arayüzü (koyu)
  { ne: '3D: detay kartı başlık ve hap yazısı', metin: '--uc-metin', yuzey: ['--uc-kart', '--uc-kart-hap'], px: 12, kalinlik: 400 },
  { ne: '3D: detay kartı açıklaması', metin: '--uc-metin-2', yuzey: ['--uc-kart'], px: 14, kalinlik: 400 },
  { ne: '3D: detay kartı ipucu', metin: '--uc-metin-3', yuzey: ['--uc-kart'], px: 12, kalinlik: 400 },
  { ne: '3D: detay kartı üst satırı', metin: '--uc-turuncu-yazi', yuzey: ['--uc-kart'], px: 12, kalinlik: 500 },
  { ne: '3D: demo düğmesi (turuncu dolgu)', metin: '--uc-turuncu-ustu', yuzey: ['--uc-turuncu'], px: 14, kalinlik: 500 },
  { ne: '3D: rehber paneli', metin: '--uc-metin-2', yuzey: ['--uc-panel'], px: 14, kalinlik: 400 },
  { ne: '3D: rehber adım sayacı', metin: '--uc-terminal-soluk', yuzey: ['--uc-panel'], px: 12, kalinlik: 400 },
  { ne: '3D: açılış yazısı', metin: '--uc-perde-yazi', yuzey: ['--uc-perde'], px: 13, kalinlik: 400 },
];

describe('kontrast: kullanım tablosundaki her metin/yüzey çifti', () => {
  const tema: Tema = 'acik';
  for (const k of KULLANIMLAR) {
    const esik = k.simge ? SIMGE_ESIGI : kontrastEsigi(k.px, k.kalinlik);
    for (const alt of k.yuzey) {
      it(`${k.ne}: ${k.metin} / ${alt} ≥ ${esik}`, () => {
        const oran = kontrast(opakRenk(k.metin, tema), opakRenk(alt, tema));
        expect(oran, `${k.ne}: ${oran.toFixed(2)}:1 < ${esik}:1`).toBeGreaterThanOrEqual(esik);
      });
    }
  }
});

// ─── 3D: sahnenin üstünde duran yarı saydam düğmeler ve paneller ───────────
// Altlarındaki sahne her renkte olabilir; en açık sahne renkleri (krem etiket, bakır, turuncu tabela) arkaya
// düştüğünde bile yazı okunmalı.
describe('3D: yarı saydam yüzeyler en kötü arka planda', () => {
  const ARKALAR = [RENK_3D.krem, RENK_3D.bakir, RENK_3D.turuncu, RENK_3D.tahta, RENK_3D.zemin];
  const DURUMLAR = [
    { ne: 'düğme / konum hapı yazısı (13px)', yuzey: '--uc-yuzey', metin: '--uc-metin-2', esik: 4.5 },
    { ne: 'mühendis paneli (12px)', yuzey: '--uc-yuzey-koyu', metin: '--uc-metin-2', esik: 4.5 },
    { ne: 'terminal (14px)', yuzey: '--uc-terminal', metin: '--uc-metin-2', esik: 4.5 },
    { ne: 'terminal soluk yazı (14px)', yuzey: '--uc-terminal', metin: '--uc-terminal-soluk', esik: 4.5 },
    { ne: 'terminal yeşil yazı (14px)', yuzey: '--uc-terminal', metin: '--uc-terminal-yesil', esik: 4.5 },
  ];
  for (const arka of ARKALAR) {
    it.each(DURUMLAR)(`arkada ${arka}: $ne ≥ $esik`, ({ yuzey, metin, esik }) => {
      const g = kompozit(tokenRengi(yuzey, 'acik'), rgb(renkCoz(arka)));
      expect(kontrast(opakRenk(metin, 'acik'), g)).toBeGreaterThanOrEqual(esik);
    });
  }
});
