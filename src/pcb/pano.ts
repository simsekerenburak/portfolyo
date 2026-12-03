// Hakkımda panosunun yeri (M3 son tur, Burak 2026-12-03): pano hiçbir tabela/etiketi örtmesin, ekrana sığsın.
// Saf (tests/pano.test.ts): Three.js yok; izdüşüm bakis.ts'in iğne deliği kamerasıyla.
//
// Yöntem: başlangıç kamerası (ana hat, s = 0) için aday yerler (x, y, z) ve boylar denenir. Bir aday geçerlidir:
//   1) panonun ekrandaki kutusu kenarlardan `pay` (16 px) içeride, üstteki düğme şeridinin altında, alttakinin üstünde;
//   2) panonun arkasında kalan (kameraya daha uzak) hiçbir etiketin kutusuyla kesişmez;
//   3) pano yere girmez (alt kenarı y ≥ 0,25).
// Adaylar önce büyükten küçüğe boy, sonra prototipin yerine (x = −6,4, y = 2,8, z = 10) yakınlıkla sıralanır; ilk
// geçerli aday seçilir. Hiçbiri geçmezse ekrana sığan en büyük aday (örtme en az olan).
import { BAKIS, dikeyFov, egikPoz, type Poz, type Vektor } from './bakis';
import type { Duzen } from './duzen';

/** Kameraya dönük etiketlerin boyları (etiketler.ts aynı değerleri kullanır). y: merkezin yüksekliği. */
export const ETIKET_OLCU = {
  hakkimda: { y: 2.8, en: 9, boy: 4.9 },
  iletisim: { y: 3.6, en: 8, boy: 3.3 },
  tabela: { y: 3.2, en: 3.4, boy: 3.4 },
  bolum: { y: 2.6, en: 5, boy: 1.46 },
  ekran: { y: 2.4, en: 3.4, boy: 2.26 },
  seviye: { y: 2.1, en: 3, boy: 1.46 },
  duz: { y: 1.9, en: 3, boy: 0.88 },
} as const;

export type EtiketTuru = 'ekran' | 'seviye' | 'duz';

export interface Etiket3d {
  merkez: Vektor;
  en: number;
  boy: number;
}

export interface EkranKutusu {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  /** kameraya uzaklık (bakış yönünde) */
  derinlik: number;
}

const cikar = (a: Vektor, b: Vektor): Vektor => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const nokta3 = (a: Vektor, b: Vektor) => a.x * b.x + a.y * b.y + a.z * b.z;
const birim = (a: Vektor): Vektor => {
  const l = Math.hypot(a.x, a.y, a.z) || 1;
  return { x: a.x / l, y: a.y / l, z: a.z / l };
};
const capraz3 = (a: Vektor, b: Vektor): Vektor => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });

/**
 * Kameraya dönük (billboard) dikdörtgenin ekran kutusu (piksel). Köşeler: merkez ± sağ·en/2 ± üst·boy/2;
 * sağ = birim(f × y), üst = sağ × f (f bakış yönü). Köşelerden biri kameranın arkasındaysa null.
 *   ekranX = W/2 · (1 + (v·sağ)/(v·f)/(tan(fov/2)·enBoy)),  ekranY = H/2 · (1 − (v·üst)/(v·f)/tan(fov/2))
 */
export function etiketKutusu(poz: Poz, e: Etiket3d, W: number, H: number): EkranKutusu | null {
  const enBoy = W / H;
  const t = Math.tan(((dikeyFov(enBoy) / 2) * Math.PI) / 180);
  const f = birim(cikar(poz.hedef, poz.konum));
  const r = birim(capraz3(f, { x: 0, y: 1, z: 0 }));
  const u = capraz3(r, f);
  let x0 = Infinity;
  let x1 = -Infinity;
  let y0 = Infinity;
  let y1 = -Infinity;
  for (const [sx, sy] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ] as const) {
    const p = {
      x: e.merkez.x + (r.x * sx * e.en) / 2 + (u.x * sy * e.boy) / 2,
      y: e.merkez.y + (r.y * sx * e.en) / 2 + (u.y * sy * e.boy) / 2,
      z: e.merkez.z + (r.z * sx * e.en) / 2 + (u.z * sy * e.boy) / 2,
    };
    const v = cikar(p, poz.konum);
    const d = nokta3(v, f);
    if (d <= 1e-6) return null;
    const ex = (W / 2) * (1 + nokta3(v, r) / d / (t * enBoy));
    const ey = (H / 2) * (1 - nokta3(v, u) / d / t);
    x0 = Math.min(x0, ex);
    x1 = Math.max(x1, ex);
    y0 = Math.min(y0, ey);
    y1 = Math.max(y1, ey);
  }
  return { x0, y0, x1, y1, derinlik: nokta3(cikar(e.merkez, poz.konum), f) };
}

export const kesisir = (a: EkranKutusu, b: EkranKutusu) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;

/** Bir kutunun öbürüyle kesişen alanı (piksel²) */
const kesisimAlani = (a: EkranKutusu, b: EkranKutusu) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));

/** Yerleşimdeki bütün kameraya dönük etiketler (Hakkımda hariç): tabelalar, bölüm adları, öğe etiketleri, İletişim panosu. */
export function etiketYerleri(d: Duzen, ogeTurleri: readonly (readonly EtiketTuru[])[]): Etiket3d[] {
  const sonuc: Etiket3d[] = [];
  const ekle = (x: number, z: number, o: { y: number; en: number; boy: number }) => sonuc.push({ merkez: { x, y: o.y, z }, en: o.en, boy: o.boy });
  d.sapaklar.forEach((sp, bi) => {
    ekle(sp.tabela.x, sp.tabela.z, ETIKET_OLCU.tabela);
    ekle(sp.bolumCipi.merkez.x, sp.bolumCipi.merkez.z, ETIKET_OLCU.bolum);
    sp.ogeler.forEach((og, i) => ekle(og.merkez.x, og.merkez.z, ETIKET_OLCU[ogeTurleri[bi]?.[i] ?? 'duz']));
  });
  ekle(d.ozel.iletisimCip.x, d.ozel.iletisimCip.z, ETIKET_OLCU.iletisim);
  return sonuc;
}

export interface PanoYeri {
  merkez: Vektor;
  olcek: number;
  /** seçilen yer bütün koşulları sağlıyor mu (false: yedek seçim) */
  temiz: boolean;
}

export interface PanoGirdisi {
  W: number;
  H: number;
  etiketler: readonly Etiket3d[];
  /** üst düğme şeridinin alt kenarı ve alt şeridin üst kenarı (piksel) */
  ustSinir: number;
  altSinir: number;
  /** yan kenar payı (piksel) */
  pay?: number;
  /** panonun prototipteki yeri (yerleşimden) */
  taban: { x: number; z: number };
}

/** Başlangıç kamerası: ana hat, s = 0 (bakis.egikPoz) */
export const baslangicPozu = (): Poz => egikPoz({ x: 0, z: 0, tx: 0, tz: 1 }, BAKIS);

export function panoYeriSec(g: PanoGirdisi): PanoYeri {
  const pay = g.pay ?? 16;
  const poz = baslangicPozu();
  const etiketKutulari = g.etiketler.map((e) => etiketKutusu(poz, e, g.W, g.H)).filter((k): k is EkranKutusu => k !== null);
  const O = ETIKET_OLCU.hakkimda;
  const xler = [0, -0.6, 0.6, -1.2, 1.2, -1.8, 1.8, -2.4, 2.4, 3, 3.6].map((dx) => g.taban.x + dx).filter((x) => x <= -2.8);
  const zler = [0, 2, -2, 4, -4].map((dz) => g.taban.z + dz);
  let yedek: { yer: PanoYeri; ortme: number } | null = null;
  for (let olcek = 1; olcek >= 0.399; olcek -= 0.05) {
    const en = O.en * olcek;
    const boy = O.boy * olcek;
    const yler = [O.y, 2.4, 2.0, 1.6].filter((y) => y - boy / 2 >= 0.25);
    const adaylar: Vektor[] = [];
    for (const z of zler) for (const x of xler) for (const y of yler) adaylar.push({ x, y, z });
    // prototipin yerine yakın olan önce
    adaylar.sort((a, b) => Math.hypot(a.x - g.taban.x, a.y - O.y, a.z - g.taban.z) - Math.hypot(b.x - g.taban.x, b.y - O.y, b.z - g.taban.z));
    for (const merkez of adaylar) {
      const k = etiketKutusu(poz, { merkez, en, boy }, g.W, g.H);
      if (!k) continue;
      const sigar = k.x0 >= pay && k.x1 <= g.W - pay && k.y0 >= g.ustSinir && k.y1 <= g.altSinir;
      if (!sigar) continue;
      const ortme = etiketKutulari.filter((e) => e.derinlik > k.derinlik).reduce((t, e) => t + kesisimAlani(k, e), 0);
      if (ortme === 0) return { merkez, olcek: Math.round(olcek * 100) / 100, temiz: true };
      if (!yedek || ortme < yedek.ortme) yedek = { yer: { merkez, olcek: Math.round(olcek * 100) / 100, temiz: false }, ortme };
    }
  }
  return yedek?.yer ?? { merkez: { x: g.taban.x, y: O.y, z: g.taban.z }, olcek: 0.4, temiz: false };
}
