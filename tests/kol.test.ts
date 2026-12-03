// Robot kol: ters kinematik (src/kol/kinematik.ts) ve taşıma durum makinesi (src/kol/durum.ts). CLAUDE.md §10.
import { describe, expect, it } from 'vitest';
import { al, birak, ilerle, kolDurumu, komsu, tasimaHedefi } from '../src/kol/durum';
import { gantryHedefi, ik2, ileri, kolOlculeri } from '../src/kol/kinematik';

describe('ik2: iki bağlantılı ters kinematik', () => {
  it('erişilebilir hedefte uç hedefle çakışır (1e-6) ve ileri kinematik aynı noktayı verir', () => {
    for (const [tx, ty] of [
      [120, 80],
      [-50, 150],
      [10, 170],
      [160, -20],
    ] as const) {
      for (const yon of [-1, 1] as const) {
        const k = ik2(0, 0, tx, ty, 95, 85, yon);
        expect(k.fx).toBeCloseTo(tx, 6);
        expect(k.fy).toBeCloseTo(ty, 6);
        expect(k.ulasildi).toBe(true);
        const f = ileri(0, 0, k.t1, k.t2, 95, 85);
        expect(f.x).toBeCloseTo(tx, 6);
        expect(f.y).toBeCloseTo(ty, 6);
      }
    }
  });

  it('bilinen değer: L1 = L2 = 1, hedef (1, 1) → θ2 = ∓90°, θ1 = 90° / 0°', () => {
    const asagi = ik2(0, 0, 1, 1, 1, 1, 1);
    expect(asagi.t2).toBeCloseTo(Math.PI / 2, 9);
    expect(asagi.t1).toBeCloseTo(0, 9);
    const yukari = ik2(0, 0, 1, 1, 1, 1, -1);
    expect(yukari.t2).toBeCloseTo(-Math.PI / 2, 9);
    expect(yukari.t1).toBeCloseTo(Math.PI / 2, 9);
  });

  it('erişim dışındaki hedefte kol hedefe doğru tam uzanır, NaN yok', () => {
    const k = ik2(0, 0, 1000, 0, 95, 85);
    expect(k.ulasildi).toBe(false);
    expect(Number.isNaN(k.fx) || Number.isNaN(k.t1)).toBe(false);
    expect(Math.hypot(k.fx, k.fy)).toBeCloseTo(95 + 85 - 0.5, 6);
    expect(k.fy).toBeCloseTo(0, 6);
  });

  it('tabana çok yakın ve tam tabandaki hedefte patlamaz', () => {
    for (const [tx, ty] of [
      [0, 0],
      [1, 1],
      [3, 0],
    ] as const) {
      const k = ik2(0, 0, tx, ty, 95, 85);
      expect([k.t1, k.t2, k.fx, k.fy].every(Number.isFinite)).toBe(true);
    }
  });

  it('ölçüler ekrandan; gantry hedefi sınırlarda sıkışır', () => {
    expect(kolOlculeri(1440, 900)).toEqual({ L1: 180, L2: 162, rayY: 34 });
    const g = gantryHedefi(5000, 5000, 1440, 900, 180, 162, 34);
    expect(g.tasiyici).toBe(1400);
    expect(g.direk).toBe(450);
    expect(gantryHedefi(-100, 0, 1440, 900, 180, 162, 34)).toEqual({ tasiyici: 40, direk: 20 });
  });
});

describe('kol taşıma durum makinesi', () => {
  const cip = { x: 300, y: 500 };
  const merkez = { x: 720, y: 340 };

  it('git → kaldir → tut (kart açılır) → don → biter', () => {
    let t = al(0, 2);
    expect(tasimaHedefi(t, cip, merkez)).toEqual({ ...cip, acik: 1 });
    t = ilerle(t, { x: 200, y: 200 }, cip, merkez).tasima!;
    expect(t.evre).toBe('git');
    t = ilerle(t, { x: 305, y: 500 }, cip, merkez).tasima!;
    expect(t.evre).toBe('kaldir');
    expect(tasimaHedefi(t, cip, merkez)).toEqual({ ...merkez, acik: 0 });
    const r = ilerle(t, { x: 722, y: 341 }, cip, merkez);
    expect(r.kartAcildi).toBe(true);
    expect(r.tasima!.evre).toBe('tut');
    t = birak(r.tasima)!;
    expect(t.evre).toBe('don');
    expect(ilerle(t, { x: 301, y: 499 }, cip, merkez).tasima).toBeNull();
  });

  it('← →: yalnızca kart gösterilirken; bırakınca komşu (döngüsel) alınır', () => {
    const tut = { bi: 0, i: 7, evre: 'tut' as const, sonraki: null };
    const t = komsu(tut, 8, 1)!;
    expect(t).toMatchObject({ evre: 'don', sonraki: 0 });
    expect(ilerle(t, cip, cip, merkez).tasima).toEqual(al(0, 0));
    expect(komsu({ ...tut, i: 0 }, 8, -1)!.sonraki).toBe(7);
    // geçiş evrelerinde yok sayılır
    const git = al(0, 1);
    expect(komsu(git, 8, 1)).toBe(git);
  });

  it('kart alınmadan bırakılırsa taşıma iptal; boşken birak etkisiz', () => {
    expect(birak(al(1, 0))).toBeNull();
    expect(birak(null)).toBeNull();
  });

  it('mühendis modundaki durum adı', () => {
    expect(kolDurumu({ acilis: true, tanitim: false, tasima: null, bosta: false })).toBe('ACILIS');
    expect(kolDurumu({ acilis: false, tanitim: false, tasima: al(0, 0), bosta: false })).toBe('KAVRAMAYA_GIT');
    expect(kolDurumu({ acilis: false, tanitim: false, tasima: { ...al(0, 0), evre: 'tut' }, bosta: true })).toBe('GOSTERIM');
    expect(kolDurumu({ acilis: false, tanitim: false, tasima: null, bosta: true })).toBe('KATLANIYOR');
    expect(kolDurumu({ acilis: false, tanitim: false, tasima: null, bosta: false })).toBe('TAKIP');
  });
});
