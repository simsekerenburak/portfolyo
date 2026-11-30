// src/pcb/hakkimda.ts: HTML panel ile 3D pano yazısı hiçbir zaman aynı anda görünmez (CLAUDE.md §3.3).
import { describe, expect, it } from 'vitest';
import { HAKKIMDA_GECIS, panelOpakligi, panoYaziOpakligi } from '../src/pcb/hakkimda';

describe('Hakkımda paneli ve panosu', () => {
  it('başta panel tam, pano yazısı yok; sonda tersi', () => {
    expect([panelOpakligi(0), panoYaziOpakligi(0)]).toEqual([1, 0]);
    expect([panelOpakligi(20), panoYaziOpakligi(20)]).toEqual([0, 1]);
  });

  it('hiçbir s değerinde ikisi aynı anda görünmez (çarpım 0)', () => {
    for (let s = -5; s <= 30; s += 0.01) {
      expect(panelOpakligi(s) * panoYaziOpakligi(s), `s = ${s}`).toBe(0);
    }
  });

  it('geçiş noktaları: panel 7\'de biter, pano 7\'de başlar, 8,5\'te tamdır', () => {
    expect(panelOpakligi(HAKKIMDA_GECIS.panelSon)).toBe(0);
    expect(panoYaziOpakligi(HAKKIMDA_GECIS.panelSon)).toBe(0);
    expect(panoYaziOpakligi(HAKKIMDA_GECIS.panoSon)).toBe(1);
    expect(panelOpakligi(4.25)).toBeCloseTo(0.5, 12);
  });

  it('tekdüze: panel s arttıkça söner, pano belirir', () => {
    let p = 2;
    let y = -1;
    for (let s = 0; s <= 12; s += 0.1) {
      expect(panelOpakligi(s)).toBeLessThanOrEqual(p);
      expect(panoYaziOpakligi(s)).toBeGreaterThanOrEqual(y);
      p = panelOpakligi(s);
      y = panoYaziOpakligi(s);
    }
  });
});
