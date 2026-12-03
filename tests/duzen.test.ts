// Yerleşim (src/pcb/duzen.ts) ve dekor (src/pcb/dekor.ts): prototip ölçüleri, çakışmazlık, açılar, determinizm.
import { describe, expect, it } from 'vitest';
import { dekorKur, mulberry32 } from '../src/pcb/dekor';
import { duzenKur, engeldenUzaklik, kavsakZ, OLCU, sapakUzunlugu, type Duzen } from '../src/pcb/duzen';
import { noktaParcaUzakligi, parcaParcaUzakligi, type Nokta } from '../src/pcb/geometri';

const SITE = [8, 3, 5, 5];
const D = duzenKur(SITE);

/** parçanın açısı 0°, 45° ya da 90° mi (x–z düzleminde) */
function aciUygun(a: Nokta, b: Nokta): boolean {
  const dx = Math.abs(b.x - a.x);
  const dz = Math.abs(b.z - a.z);
  return dx < 1e-6 || dz < 1e-6 || Math.abs(dx - dz) < 1e-6;
}

describe('duzenKur: prototip ölçüleri', () => {
  it('kavşaklar 26 / 46 / 66 / 86; hat z = 106’da biter (Z0 + 20·4 + 16)', () => {
    expect(D.sapaklar.map((s) => s.kavsakZ)).toEqual([26, 46, 66, 86]);
    expect(kavsakZ(0)).toBe(26);
    expect(D.zSon).toBe(106);
    expect(D.sMin).toBe(-2);
    expect(D.sMax).toBe(102);
  });

  it('sapaklar sol / sağ dönüşümlü; Projeler solda (+x)', () => {
    expect(D.sapaklar.map((s) => s.isaret)).toEqual([1, -1, 1, -1]);
  });

  it('sapak uzunluğu öğe sayısından: 7 + 6·n + 3; kamera ucun 2 gerisinde durur', () => {
    expect(D.sapaklar.map((s) => s.uzunluk)).toEqual([58, 28, 40, 40]);
    expect(sapakUzunlugu(0)).toBe(sapakUzunlugu(1));
    expect(D.sapaklar[0]!.uMax).toBe(56);
  });

  it('öğeler 6 birim arayla, sırayla iki yanda (z = zl ∓ 3,4)', () => {
    const p = D.sapaklar[0]!;
    expect(p.ogeler.map((o) => o.merkez.x)).toEqual([7, 13, 19, 25, 31, 37, 43, 49]);
    p.ogeler.forEach((o, i) => expect(o.merkez.z - p.z).toBeCloseTo(i % 2 ? 3.4 : -3.4, 9));
    const st = D.sapaklar[1]!;
    expect(st.ogeler.map((o) => o.merkez.x)).toEqual([-7, -13, -19]);
  });

  it('tahta bütün yerleşimi kapsar (8 projelik uzun sapak tahtadan taşmaz)', () => {
    for (const s of D.sapaklar) {
      const uc = s.bolumCipi.merkez.x + s.isaret * s.bolumCipi.yari;
      expect(uc).toBeGreaterThan(D.tahta.x0);
      expect(uc).toBeLessThan(D.tahta.x1);
    }
    expect(D.tahta.x1).toBe(-D.tahta.x0);
    expect(D.tahta.x1).toBeGreaterThanOrEqual(OLCU.tahtaYariEnAz);
  });
});

describe('duzenKur: kurallar', () => {
  it('bütün yollar 0° / 45° / 90°', () => {
    for (const iz of D.izler) expect(aciUygun(iz.a, iz.b), JSON.stringify(iz)).toBe(true);
    for (const s of D.sapaklar) for (let i = 1; i < s.yol.length; i++) expect(aciUygun(s.yol[i - 1]!, s.yol[i]!)).toBe(true);
  });

  it('öğe çipleri birbirine, bölüm çipine, tabelaya ve sapağın yoluna değmez', () => {
    for (const s of D.sapaklar) {
      const ogeler = s.ogeler.map((o) => o.merkez);
      for (let i = 0; i < ogeler.length; i++) {
        for (let j = i + 1; j < ogeler.length; j++) expect(Math.hypot(ogeler[i]!.x - ogeler[j]!.x, ogeler[i]!.z - ogeler[j]!.z)).toBeGreaterThan(2 * OLCU.padYari);
        // çip gövdesi sapak ekseninden uzak (bağ yolu kısa ama gövde yolun üstünde değil)
        expect(noktaParcaUzakligi(ogeler[i]!, s.yol[2]!, s.yol[3]!)).toBeGreaterThan(OLCU.ogeYari + OLCU.sapakGenislik / 2);
        expect(Math.hypot(ogeler[i]!.x - s.bolumCipi.merkez.x, ogeler[i]!.z - s.bolumCipi.merkez.z)).toBeGreaterThan(OLCU.bolumYari + OLCU.padYari);
      }
      // tabela ana hatta ve sapağa değmez
      expect(Math.abs(s.tabela.x)).toBeGreaterThan(OLCU.anaGenislik / 2 + 1);
      expect(noktaParcaUzakligi(s.tabela, s.yol[1]!, s.yol[2]!)).toBeGreaterThan(1);
    }
  });

  it('farklı sapakların yolları kesişmez', () => {
    for (let a = 0; a < D.sapaklar.length; a++) {
      for (let b = a + 1; b < D.sapaklar.length; b++) {
        const A = D.sapaklar[a]!.yol.slice(1);
        const B = D.sapaklar[b]!.yol.slice(1);
        for (let i = 1; i < A.length; i++) for (let j = 1; j < B.length; j++) expect(parcaParcaUzakligi(A[i - 1]!, A[i]!, B[j - 1]!, B[j]!)).toBeGreaterThan(2);
      }
    }
  });

  it('aynı girdi → aynı yerleşim (deterministik)', () => {
    expect(duzenKur(SITE)).toEqual(D);
  });

  it('öğe sayısı değişince yerleşim içerikten hesaplanır', () => {
    const iki = duzenKur([2, 1]);
    expect(iki.sapaklar).toHaveLength(2);
    expect(iki.zSon).toBe(10 + 40 + 16);
    expect(iki.sapaklar[0]!.ogeler).toHaveLength(2);
  });

  it('engeldenUzaklik: daire ve kalın parça', () => {
    expect(engeldenUzaklik({ tur: 'daire', m: { x: 0, z: 0 }, r: 1 }, { x: 3, z: 0 })).toBeCloseTo(2);
    expect(engeldenUzaklik({ tur: 'parca', a: { x: 0, z: 0 }, b: { x: 0, z: 10 }, yari: 0.5 }, { x: 2, z: 5 })).toBeCloseTo(1.5);
    expect(engeldenUzaklik({ tur: 'parca', a: { x: 0, z: 0 }, b: { x: 0, z: 10 }, yari: 0.5 }, { x: 0, z: 12 })).toBeCloseTo(1.5);
  });
});

describe('dekorKur', () => {
  const dk = dekorKur(D);
  const icinde = (d: Duzen, p: Nokta) => p.x > d.tahta.x0 && p.x < d.tahta.x1 && p.z > d.tahta.z0 && p.z < d.tahta.z1;

  it('mulberry32: aynı tohum aynı dizi, [0, 1)', () => {
    const a = mulberry32(42);
    const b = mulberry32(42);
    const dizi = Array.from({ length: 100 }, () => a());
    expect(Array.from({ length: 100 }, () => b())).toEqual(dizi);
    expect(dizi.every((x) => x >= 0 && x < 1)).toBe(true);
  });

  it('kart dolu: büyük çipler, kondansatörler, yollar, yüzlerce SMD, konnektörler, etiketler', () => {
    expect(dk.buyukCipler.length).toBeGreaterThanOrEqual(8);
    expect(dk.kondansatorler.length).toBeGreaterThanOrEqual(8);
    expect(dk.yollar.length).toBeGreaterThanOrEqual(20);
    expect(dk.smd.length).toBeGreaterThan(300);
    expect(dk.pinHeaderlar).toHaveLength(2);
    expect(dk.yazilar.map((y) => y.metin)).toContain('BES-PCB rev 1.0');
    expect(dk.siluetler).toHaveLength(14);
  });

  it('dekor parçaları ana yollara, çiplere, tabelalara değmez (duzen.engeller)', () => {
    const parcalar: { m: Nokta; r: number }[] = [
      ...dk.buyukCipler.map((c) => ({ m: c.merkez, r: c.yari })),
      ...dk.kondansatorler.map((c) => ({ m: c.merkez, r: c.r })),
      ...dk.smd.map((c) => ({ m: c.merkez, r: 0.35 })),
    ];
    for (const p of parcalar) {
      for (const e of D.engeller) expect(engeldenUzaklik(e, p.m)).toBeGreaterThan(p.r * 0.99 - 1e-9);
    }
  });

  it('dekor parçaları birbirine değmez (büyük çipler, kondansatörler, SMD)', () => {
    const daireler = [...dk.buyukCipler.map((c) => ({ m: c.merkez, r: c.yari * 1.3 })), ...dk.kondansatorler.map((c) => ({ m: c.merkez, r: c.r })), ...dk.smd.map((c) => ({ m: c.merkez, r: 0.3 }))];
    for (let i = 0; i < daireler.length; i++) {
      for (let j = i + 1; j < daireler.length; j++) {
        const a = daireler[i]!;
        const b = daireler[j]!;
        expect(Math.hypot(a.m.x - b.m.x, a.m.z - b.m.z)).toBeGreaterThan(a.r + b.r - 1e-9);
      }
    }
  });

  it('ikincil yollar yalnızca 0° / 45° / 90° ve tahtanın içinde', () => {
    for (const y of dk.yollar) {
      for (let i = 1; i < y.noktalar.length; i++) expect(aciUygun(y.noktalar[i - 1]!, y.noktalar[i]!)).toBe(true);
      for (const p of y.noktalar) expect(icinde(D, p)).toBe(true);
    }
    for (const c of dk.buyukCipler) expect(icinde(D, c.merkez)).toBe(true);
  });

  it('deterministik: aynı yerleşim → aynı dekor', () => {
    expect(dekorKur(D)).toEqual(dk);
  });
});
