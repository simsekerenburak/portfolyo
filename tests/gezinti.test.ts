// Gezinme durum makinesi (src/pcb/gezinti.ts), kamera hedef pozu (src/pcb/kamera.ts), kaydırma girdisi
// (src/pcb/kaydirma.ts) ve açılış zaman çizelgesi (src/pcb/acilis.ts).
import { describe, expect, it } from 'vitest';
import { ACILIS, acilisGoruldu, acilisKaresi, yolParlakligi } from '../src/pcb/acilis';
import { duzenKur } from '../src/pcb/duzen';
import { dikeyFov, ekranKoordinati } from '../src/pcb/bakis';
import {
  adrestenDurum,
  adresParcasi,
  anaHattaDon,
  baslangic,
  basSon,
  esc,
  kavsagaAtla,
  kaydir,
  kusDegistir,
  ogeninU,
  sapagaGir,
} from '../src/pcb/gezinti';
import { hedefPoz, KAMERA_ORAN, pozFarki, sisAraligi, yaklas } from '../src/pcb/kamera';
import { dokunmaAdimi, klavyeEylemi, tekerlekAdimi, tekerlekPikseli } from '../src/pcb/kaydirma';

const D = duzenKur([8, 3, 5, 5]);
const BOLUMLER = ['projeler', 'stajlar', 'yetkinlikler', 'belgeler'].map((id, bi) => ({
  id,
  ogeler: Array.from({ length: [8, 3, 5, 5][bi]! }, (_, i) => ({ id: `${id}-${i}` })),
}));

describe('gezinti: ana hat', () => {
  it('kaydırma s’yi değiştirir, uçlarda sıkışır', () => {
    let g = baslangic();
    g = kaydir(g, 10, D);
    expect(g.s).toBe(10);
    expect(kaydir(g, -100, D).s).toBe(D.sMin);
    expect(kaydir(g, 1e6, D).s).toBe(D.sMax);
    expect(kaydir(g, Number.NaN, D)).toBe(g);
  });

  it('Home / End, ← → kavşaktan kavşağa', () => {
    const g = baslangic(30);
    expect(basSon(g, 'bas', D).s).toBe(D.sMin);
    expect(basSon(g, 'son', D).s).toBe(D.sMax);
    expect(kavsagaAtla(baslangic(0), 1, D).s).toBe(20);
    expect(kavsagaAtla(baslangic(20), 1, D).s).toBe(40);
    expect(kavsagaAtla(baslangic(40), -1, D).s).toBe(20);
    expect(kavsagaAtla(baslangic(D.sMax), 1, D).s).toBe(D.sMax);
  });
});

describe('gezinti: sapak', () => {
  it('tabela → sapak (u = 0); kaydırma u’yu değiştirir, uçta sıkışır', () => {
    let g = sapagaGir(baslangic(20), 0, D);
    expect(g).toMatchObject({ mod: 'sapak', bi: 0, u: 0 });
    g = kaydir(g, 10, D);
    expect(g.u).toBe(10);
    expect(kaydir(g, 1000, D).u).toBe(D.sapaklar[0]!.uMax);
  });

  it('sapağın başında geri kaydırmaya devam edince (> 4 birim) ana hatta dönülür: kavşağın 6 gerisi', () => {
    let g = sapagaGir(baslangic(20), 1, D);
    g = kaydir(g, -2.5, D);
    expect(g.mod).toBe('sapak');
    expect(g.geriBirikim).toBe(2.5);
    g = kaydir(g, -2.5, D);
    expect(g).toMatchObject({ mod: 'ana', bi: null, s: 46 - 6 });
  });

  it('ileri kaydırma geri birikimini sıfırlar', () => {
    let g = sapagaGir(baslangic(), 0, D);
    g = kaydir(g, -3, D);
    g = kaydir(g, 1, D);
    expect(g.geriBirikim).toBe(0);
  });

  it('"Ana hatta dön" ve Esc aynı yere götürür', () => {
    const g = sapagaGir(baslangic(), 2, D, 12);
    expect(anaHattaDon(g, D)).toEqual(esc(g, D));
    expect(anaHattaDon(g, D).s).toBe(66 - 6);
  });

  it('öğeye giden u = 6·i; sapakta Home/End', () => {
    expect(ogeninU(3)).toBe(18);
    const g = sapagaGir(baslangic(), 0, D, ogeninU(3));
    expect(g.u).toBe(18);
    expect(basSon(g, 'son', D).u).toBe(D.sapaklar[0]!.uMax);
    expect(basSon(g, 'bas', D).u).toBe(0);
  });
});

describe('gezinti: kuş bakışı', () => {
  it('açılır; kaydırma yok sayılır; kapanınca önceki yere (sapak dahil) dönülür', () => {
    const sapak = sapagaGir(baslangic(), 1, D, 6);
    const kus = kusDegistir(sapak);
    expect(kus.mod).toBe('kus');
    expect(kaydir(kus, 10, D)).toBe(kus);
    expect(kusDegistir(kus)).toMatchObject({ mod: 'sapak', bi: 1, u: 6 });
    expect(esc(kus, D)).toMatchObject({ mod: 'sapak', bi: 1 });
    expect(kusDegistir(kusDegistir(baslangic(30)))).toMatchObject({ mod: 'ana', s: 30 });
  });

  it('kuş bakışında tabela → oraya iner', () => {
    expect(sapagaGir(kusDegistir(baslangic()), 3, D)).toMatchObject({ mod: 'sapak', bi: 3, onceki: null });
  });
});

describe('gezinti: adres ↔ durum', () => {
  it('adres parçası', () => {
    const ids = BOLUMLER.map((b) => b.id);
    expect(adresParcasi(baslangic(), ids, null)).toBe('');
    expect(adresParcasi(sapagaGir(baslangic(), 1, D), ids, null)).toBe('#stajlar');
    expect(adresParcasi(sapagaGir(baslangic(), 1, D), ids, 'stajlar-1')).toBe('#stajlar-1');
  });

  it('derin link: #stajlar → sapak, #projeler-3 → sapak + öğe, bilinmeyen → ana hat', () => {
    expect(adrestenDurum('stajlar', BOLUMLER, D)).toMatchObject({ gezinti: { mod: 'sapak', bi: 1, u: 0 }, oge: null });
    expect(adrestenDurum('projeler-3', BOLUMLER, D)).toMatchObject({ gezinti: { mod: 'sapak', bi: 0, u: 18 }, oge: { bi: 0, i: 3 } });
    expect(adrestenDurum('yok', BOLUMLER, D).gezinti.mod).toBe('ana');
    expect(adrestenDurum(null, BOLUMLER, D).gezinti.mod).toBe('ana');
  });
});

describe('kamera', () => {
  it('ana hat: 9 geride, 6,2 yukarıda, 12 ileriye bakar (prototip)', () => {
    const p = hedefPoz({ mod: 'ana', s: 20, u: 0, bi: null }, D, 1.6);
    expect(p.konum).toEqual({ x: 0, y: 6.2, z: 11 });
    expect(p.hedef).toEqual({ x: 0, y: 0, z: 32 });
  });

  it('sapak: eksende xc = ±(4 + u); 10 geride, 8 ileri (Projeler +x, Stajlar −x)', () => {
    const p = hedefPoz({ mod: 'sapak', s: 0, u: 6, bi: 0 }, D, 1.6);
    expect(p.konum).toEqual({ x: 0, y: 6.2, z: 29 });
    expect(p.hedef).toEqual({ x: 18, y: 0, z: 29 });
    const st = hedefPoz({ mod: 'sapak', s: 0, u: 0, bi: 1 }, D, 1.6);
    expect(st.hedef.x).toBe(-12);
  });

  it('kuş bakışı: kartın sınırı her en-boy oranında kadraja sığar', () => {
    for (const enBoy of [390 / 844, 1, 1440 / 900, 21 / 9]) {
      const p = hedefPoz({ mod: 'kus', s: 0, u: 0, bi: null }, D, enBoy);
      for (const [x, z] of [
        [D.sinir.x0, D.sinir.z0],
        [D.sinir.x1, D.sinir.z0],
        [D.sinir.x0, D.sinir.z1],
        [D.sinir.x1, D.sinir.z1],
      ] as const) {
        const e = ekranKoordinati(p, { x, y: 0, z }, dikeyFov(enBoy), enBoy)!;
        expect(Math.abs(e.x)).toBeLessThanOrEqual(1);
        expect(Math.abs(e.y)).toBeLessThanOrEqual(1);
      }
    }
  });

  it('yaklas: kare hızından bağımsız (iki yarım adım = bir tam adım), hedefi aşmaz', () => {
    const a = hedefPoz({ mod: 'ana', s: 0, u: 0, bi: null }, D, 1.6);
    const b = hedefPoz({ mod: 'sapak', s: 0, u: 0, bi: 0 }, D, 1.6);
    const tam = yaklas(a, b, 0.1, KAMERA_ORAN.normal);
    const iki = yaklas(yaklas(a, b, 0.05, KAMERA_ORAN.normal), b, 0.05, KAMERA_ORAN.normal);
    expect(pozFarki(tam, iki)).toBeLessThan(1e-9);
    let p = a;
    for (let i = 0; i < 200; i++) p = yaklas(p, b, 1 / 60, KAMERA_ORAN.normal);
    expect(pozFarki(p, b)).toBeLessThan(0.01);
    expect(yaklas(a, b, 0, 3.5)).toEqual(a);
  });

  it('dikey görüş açısı: yatay ekranda 48°, telefonda genişler (en fazla 72°)', () => {
    expect(dikeyFov(1440 / 900)).toBe(48);
    expect(dikeyFov(1)).toBe(48);
    expect(dikeyFov(390 / 844)).toBeGreaterThan(65);
    expect(dikeyFov(0.1)).toBe(72);
  });

  it('sis kamera yükseldikçe uzar', () => {
    expect(sisAraligi(6.2).uzak).toBeLessThan(sisAraligi(128).uzak);
  });
});

describe('kaydırma girdisi', () => {
  it('tekerlek YUKARI (deltaY < 0) = ileri; bir çentik ≈ 2,5 birim', () => {
    expect(tekerlekAdimi(-100, 0, 900)).toBeCloseTo(2.5);
    expect(tekerlekAdimi(100, 0, 900)).toBeCloseTo(-2.5);
  });

  it('deltaMode dönüşümü ve tek olay sınırı (ışınlanma yok)', () => {
    expect(tekerlekPikseli(3, 1, 900)).toBe(120);
    expect(tekerlekPikseli(1, 2, 900)).toBe(240);
    expect(tekerlekPikseli(1e6, 0, 900)).toBe(240);
    expect(tekerlekPikseli(Number.NaN, 0, 900)).toBe(0);
  });

  it('dokunma: parmak aşağı = ileri', () => {
    expect(dokunmaAdimi(100, 150)).toBeCloseTo(3);
    expect(dokunmaAdimi(150, 100)).toBeCloseTo(-3);
  });

  it('klavye: ↑ PageUp Space ileri, ↓ PageDown Shift+Space geri; Alt/Ctrl/Meta tarayıcıya', () => {
    const y = { shift: false, alt: false, ctrl: false, meta: false };
    expect(klavyeEylemi('ArrowUp', y)).toEqual({ tur: 'kaydir', dy: 6 });
    expect(klavyeEylemi('PageDown', y)).toEqual({ tur: 'kaydir', dy: -6 });
    expect(klavyeEylemi(' ', { ...y, shift: true })).toEqual({ tur: 'kaydir', dy: -6 });
    expect(klavyeEylemi('ArrowRight', y)).toEqual({ tur: 'yan', yon: 1 });
    expect(klavyeEylemi('Escape', y)).toEqual({ tur: 'esc' });
    expect(klavyeEylemi('ArrowUp', { ...y, alt: true })).toBeNull();
    expect(klavyeEylemi('a', y)).toBeNull();
  });
});

describe('açılış zaman çizelgesi', () => {
  it('başta karanlık, 1 sn’de perde açık, 3,2 sn’de bitti', () => {
    expect(acilisKaresi(0)).toMatchObject({ perde: 1, isik: 0, ledler: false, kolGorunur: false, bitti: false });
    expect(acilisKaresi(1).perde).toBe(0);
    expect(acilisKaresi(2.3).isik).toBeCloseTo(1);
    expect(acilisKaresi(2.5)).toMatchObject({ ledler: true, kolGorunur: true });
    expect(acilisKaresi(ACILIS.sure + 0.01).bitti).toBe(true);
  });

  it('yol parlaklığı: sinyal gelmeden 0, gelince tepe, sonra söner', () => {
    expect(yolParlakligi(10, 20)).toBe(0);
    expect(yolParlakligi(20, 20)).toBe(ACILIS.yol.tepe);
    expect(yolParlakligi(20 + 9, 20)).toBeCloseTo(ACILIS.yol.tepe - 1);
    expect(yolParlakligi(1000, 20)).toBe(0);
  });

  it('oturum deposu kapalıysa açılış "görülmedi" sayılır (hata fırlatmaz)', () => {
    expect(acilisGoruldu(() => { throw new Error('yasak'); })).toBe(false);
    expect(acilisGoruldu(() => ({ getItem: () => '1' }))).toBe(true);
  });
});
