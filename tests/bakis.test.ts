// src/pcb/bakis.ts: eğik kamera ve kuş bakışı (CLAUDE.md §5.8, Burak 2026-11-23 akşam).
import { describe, expect, it } from 'vitest';
import { BAKIS, egikPoz, egimDerece, ekranKoordinati, karistir, kusPozu, yumusak } from '../src/pcb/bakis';

describe('egikPoz', () => {
  it('prototip: yolun 9 gerisinde, 6,2 yukarısında; 12 ilerideki zemine bakar', () => {
    const p = egikPoz({ x: 0, z: 20, tx: 0, tz: 1 });
    expect(p.konum).toEqual({ x: 0, y: 6.2, z: 11 });
    expect(p.hedef).toEqual({ x: 0, y: 0, z: 32 });
  });

  it('yön dönünce de gerisinde kalır (sapak, +x yönü)', () => {
    const p = egikPoz({ x: 10, z: 28, tx: 1, tz: 0 });
    expect(p.konum).toEqual({ x: 1, y: 6.2, z: 28 });
    expect(p.hedef).toEqual({ x: 22, y: 0, z: 28 });
  });

  it('aşağı eğim ≈ 16° (yukarıdan, eğik; düz bakmıyor)', () => {
    expect(egimDerece()).toBeCloseTo(16.4, 1);
    expect(egimDerece()).toBeGreaterThan(10);
  });

  it('yolun kendisi kadrajın ortasında, alt yarıda; ufuk üst kenara yakın', () => {
    const p = egikPoz({ x: 0, z: 0, tx: 0, tz: 1 });
    const yol = ekranKoordinati(p, { x: 0, y: 0, z: 4 }, BAKIS.fov, 16 / 10)!;
    expect(yol.x).toBeCloseTo(0, 9);
    expect(yol.y).toBeLessThan(0);
    const ufuk = ekranKoordinati(p, { x: 0, y: BAKIS.yukseklik, z: 1e6 }, BAKIS.fov, 16 / 10)!;
    expect(ufuk.y).toBeGreaterThan(0.5); // ufuk kadrajın üst çeyreğinde
    expect(ufuk.y).toBeLessThan(1);
  });
});

describe('ekranKoordinati', () => {
  it('bakılan nokta kadrajın tam ortası; arkadaki nokta null', () => {
    const p = { konum: { x: 0, y: 5, z: 0 }, hedef: { x: 0, y: 0, z: 10 } };
    const o = ekranKoordinati(p, p.hedef, 48, 1)!;
    expect(o.x).toBeCloseTo(0, 12);
    expect(o.y).toBeCloseTo(0, 12);
    expect(ekranKoordinati(p, { x: 0, y: 5, z: -3 }, 48, 1)).toBeNull();
  });

  it('kameranın solundaki nokta (+x, +z yönüne bakarken) ekranın solunda (x < 0)', () => {
    const p = { konum: { x: 0, y: 5, z: 0 }, hedef: { x: 0, y: 0, z: 10 } };
    expect(ekranKoordinati(p, { x: 3, y: 0, z: 10 }, 48, 1)!.x).toBeLessThan(0);
  });
});

describe('kusPozu: bütün kart kadraja sığar', () => {
  const SINIR = { x0: -45, x1: 45, z0: -13, z1: 102 };
  it.each([
    ['telefon dikey', 390 / 844],
    ['kare', 1],
    ['masaüstü', 1440 / 900],
    ['geniş', 2560 / 1080],
  ])('%s (en/boy %f): dört köşe kadrajın içinde, payla', (_ad, enBoy) => {
    const p = kusPozu(SINIR, enBoy);
    for (const k of [
      { x: SINIR.x0, y: 0, z: SINIR.z0 },
      { x: SINIR.x1, y: 0, z: SINIR.z0 },
      { x: SINIR.x0, y: 0, z: SINIR.z1 },
      { x: SINIR.x1, y: 0, z: SINIR.z1 },
    ]) {
      const e = ekranKoordinati(p, k, BAKIS.fov, enBoy)!;
      expect(Math.abs(e.x)).toBeLessThanOrEqual(1 - BAKIS.kusPay + 1e-6);
      expect(Math.abs(e.y)).toBeLessThanOrEqual(1 - BAKIS.kusPay + 1e-6);
    }
    // gereğinden uzak değil: en az bir kenar paya dayanıyor
    const enYakin = Math.max(
      ...[SINIR.x0, SINIR.x1].flatMap((x) =>
        [SINIR.z0, SINIR.z1].map((z) => {
          const e = ekranKoordinati(p, { x, y: 0, z }, BAKIS.fov, enBoy)!;
          return Math.max(Math.abs(e.x), Math.abs(e.y));
        }),
      ),
    );
    expect(enYakin).toBeGreaterThan(1 - BAKIS.kusPay - 0.01);
  });

  it('dar ekranda kamera daha yüksek (kart sığsın diye)', () => {
    expect(kusPozu(SINIR, 390 / 844).konum.y).toBeGreaterThan(kusPozu(SINIR, 1440 / 900).konum.y);
  });

  it('tepeden, dikeyden 12° eğik bakar', () => {
    const p = kusPozu(SINIR, 1.6);
    const egim = (Math.atan2(p.hedef.z - p.konum.z, p.konum.y - p.hedef.y) * 180) / Math.PI;
    expect(egim).toBeCloseTo(BAKIS.kusEgim, 6);
  });
});

describe('geçiş yardımcıları', () => {
  it('yumusak: uçlar 0 ve 1, ortası 0,5, aralık dışı sıkıştırılır', () => {
    expect([yumusak(0), yumusak(0.5), yumusak(1), yumusak(-1), yumusak(2)]).toEqual([0, 0.5, 1, 0, 1]);
  });

  it('karistir: k = 0 → a, k = 1 → b', () => {
    const a = { konum: { x: 0, y: 6, z: 0 }, hedef: { x: 0, y: 0, z: 10 } };
    const b = { konum: { x: 10, y: 100, z: 20 }, hedef: { x: 5, y: 0, z: 50 } };
    expect(karistir(a, b, 0)).toEqual(a);
    expect(karistir(a, b, 1)).toEqual(b);
    expect(karistir(a, b, 0.5).konum).toEqual({ x: 5, y: 53, z: 10 });
  });
});
