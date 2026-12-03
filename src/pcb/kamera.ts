// Kameranın hedef pozu ve yumuşak takip (CLAUDE.md §5.8; M3: prototipteki hareket). Saf (tests/kamera.test.ts).
//
// Hedef poz gezinme durumundan hesaplanır (bakis.ts'teki eğik bakış):
//   ana hat : yolun s noktasının 9 gerisinde, 6,2 yukarıda; 12 ilerideki zemin noktasına bakar
//   sapak   : sapak ekseninde xc = ±(4 + u); kamera xc'nin 10 gerisinde, 8 ilerisine bakar (prototip)
//   kuş     : kartın sınır kutusu kadraja sığar (bakis.kusPozu; dar ekranda daha yüksek)
// Kamera bu hedefe üstel yaklaşır: her karede aradaki farkın a = 1 − e^(−dt·oran) kadarını kapatır. Kare hızından
// bağımsızdır (a, dt'nin üstel fonksiyonu: iki yarım adım bir tam adımla aynı yeri verir). Bu yüzden ana hattan
// sapağa geçişte kamera kendiliğinden yumuşak bir kavisle döner (prototipte onaylanan hareket).
import { BAKIS, dikeyFov, egikPoz, karistir, kusPozu, type Poz } from './bakis';
import type { Duzen } from './duzen';
import type { Gezinti } from './gezinti';

/** Yaklaşma oranları (1/s): normal gezinti, kuş bakışı, açılış (daha yavaş, sinematik) */
export const KAMERA_ORAN = { normal: 3.5, kus: 2.2, acilis: 1.4 } as const;

/** Sapaktaki eğik bakış (prototip: 10 geri, 8 ileri; yükseklik aynı) */
export const SAPAK_BAKIS = { ...BAKIS, geri: 10, ileri: 8 } as const;

export function hedefPoz(g: Pick<Gezinti, 'mod' | 's' | 'u' | 'bi'>, d: Duzen, enBoy: number): Poz {
  if (g.mod === 'kus') return kusPozu(d.sinir, enBoy, { ...BAKIS, fov: dikeyFov(enBoy) });
  if (g.mod === 'sapak' && g.bi !== null && d.sapaklar[g.bi]) {
    const sp = d.sapaklar[g.bi]!;
    return egikPoz({ x: sp.isaret * (4 + g.u), z: sp.z, tx: sp.isaret, tz: 0 }, SAPAK_BAKIS);
  }
  return egikPoz({ x: 0, z: g.s, tx: 0, tz: 1 });
}

/** Üstel yaklaşma: a = 1 − e^(−dt·oran) (dt > 0; dt = ∞ → hedef). */
export function yaklas(simdiki: Poz, hedef: Poz, dt: number, oran: number): Poz {
  const a = dt > 0 ? 1 - Math.exp(-dt * oran) : 0;
  return karistir(simdiki, hedef, a);
}

/** İki poz arasındaki en büyük uzaklık (kamera oturdu mu?). */
export function pozFarki(a: Poz, b: Poz): number {
  return Math.max(
    Math.hypot(a.konum.x - b.konum.x, a.konum.y - b.konum.y, a.konum.z - b.konum.z),
    Math.hypot(a.hedef.x - b.hedef.x, a.hedef.y - b.hedef.y, a.hedef.z - b.hedef.z),
  );
}

/** Sis kameranın yüksekliğiyle uzar (kuş bakışında kart sise gömülmesin): yakın 30 + y, uzak 110 + 1,6·y */
export function sisAraligi(kameraY: number): { yakin: number; uzak: number } {
  return { yakin: 30 + kameraY, uzak: 110 + kameraY * 1.6 };
}
