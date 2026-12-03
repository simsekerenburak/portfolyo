// Hakkımda panosunun yeri (src/pcb/pano.ts): ekrana sığar, hiçbir tabela/etiketi örtmez (M3 son tur).
import { describe, expect, it } from 'vitest';
import { duzenKur } from '../src/pcb/duzen';
import { baslangicPozu, ETIKET_OLCU, etiketKutusu, etiketYerleri, kesisir, panoYeriSec, type EtiketTuru } from '../src/pcb/pano';
import { ekranKoordinati, dikeyFov } from '../src/pcb/bakis';

const SAYILAR = [8, 3, 5, 5];
const D = duzenKur(SAYILAR);
const TURLER: EtiketTuru[][] = [Array(8).fill('ekran'), Array(3).fill('duz'), Array(5).fill('seviye'), Array(5).fill('duz')];
const ETIKETLER = etiketYerleri(D, TURLER);
/** Arayüz şeritleri (Pcb.astro): masaüstünde üst düğmeler ~100 px'e, alttaki ipucu/şema düğmesi H − 64'e kadar; telefonda 96 / H − 130 */
const girdi = (W: number, H: number) => ({
  W,
  H,
  etiketler: ETIKETLER,
  ustSinir: W > 600 ? 100 : 96,
  altSinir: W > 600 ? H - 64 : H - 130,
  taban: { x: D.ozel.hakkimdaPano.x, z: D.ozel.hakkimdaPano.z },
});

describe('pano: izdüşüm', () => {
  it('etiketKutusu merkezi bakis.ekranKoordinati ile aynı noktaya düşer', () => {
    const poz = baslangicPozu();
    const e = { merkez: { x: -6.4, y: 2.8, z: 10 }, en: 0.001, boy: 0.001 };
    const k = etiketKutusu(poz, e, 1440, 900)!;
    const c = ekranKoordinati(poz, e.merkez, dikeyFov(1.6), 1.6)!;
    expect((k.x0 + k.x1) / 2).toBeCloseTo((1440 / 2) * (1 + c.x), 3);
    expect((k.y0 + k.y1) / 2).toBeCloseTo((900 / 2) * (1 - c.y), 3);
  });

  it('kameranın arkasındaki etiket → null; kesisir', () => {
    expect(etiketKutusu(baslangicPozu(), { merkez: { x: 0, y: 2, z: -30 }, en: 1, boy: 1 }, 800, 600)).toBeNull();
    const a = { x0: 0, y0: 0, x1: 10, y1: 10, derinlik: 1 };
    expect(kesisir(a, { ...a, x0: 9, x1: 20 })).toBe(true);
    expect(kesisir(a, { ...a, x0: 10, x1: 20 })).toBe(false);
  });

  it('etiket listesi: 4 tabela + 4 bölüm + 21 öğe + İletişim', () => {
    expect(ETIKETLER).toHaveLength(4 + 4 + 21 + 1);
    expect(ETIKETLER[0]).toEqual({ merkez: { x: D.sapaklar[0]!.tabela.x, y: ETIKET_OLCU.tabela.y, z: D.sapaklar[0]!.tabela.z }, en: 3.4, boy: 3.4 });
  });
});

describe('panoYeriSec', () => {
  it.each([
    [1440, 900],
    [1280, 720],
    [1920, 1080],
    [1366, 768],
    [1024, 768],
    [390, 844],
    [412, 915],
    [360, 740],
  ])('%i × %i: ekrana sığar (16 px pay, şeritlerin arasında) ve hiçbir etiketi örtmez', (W, H) => {
    const g = girdi(W, H);
    const yer = panoYeriSec(g);
    expect(yer.temiz).toBe(true);
    const k = etiketKutusu(baslangicPozu(), { merkez: yer.merkez, en: ETIKET_OLCU.hakkimda.en * yer.olcek, boy: ETIKET_OLCU.hakkimda.boy * yer.olcek }, W, H)!;
    expect(k.x0).toBeGreaterThanOrEqual(16);
    expect(k.x1).toBeLessThanOrEqual(W - 16);
    expect(k.y0).toBeGreaterThanOrEqual(g.ustSinir);
    expect(k.y1).toBeLessThanOrEqual(g.altSinir);
    for (const e of ETIKETLER) {
      const ek = etiketKutusu(baslangicPozu(), e, W, H);
      if (ek && ek.derinlik > k.derinlik) expect(kesisir(k, ek), JSON.stringify(e.merkez)).toBe(false);
    }
    // pano yere girmez
    expect(yer.merkez.y - (ETIKET_OLCU.hakkimda.boy * yer.olcek) / 2).toBeGreaterThanOrEqual(0.25);
  });

  it('masaüstünde okunur büyüklükte kalır (en az %70), deterministik', () => {
    expect(panoYeriSec(girdi(1440, 900)).olcek).toBeGreaterThanOrEqual(0.7);
    expect(panoYeriSec(girdi(1440, 900))).toEqual(panoYeriSec(girdi(1440, 900)));
  });
});
