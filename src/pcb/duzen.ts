// İçerikten PCB yerleşimi (CLAUDE.md §3.1; M3 2026-11-30: Burak'ın onayladığı prototipin ölçüleri). Saf: Three.js yok,
// DOM yok (tests/duzen.test.ts). Aynı öğe sayıları → aynı yerleşim.
//
// Koordinatlar (geometri.ts): tahta y = 0, ana hat +z yönünde. Kamera +z'ye bakarken ekranın SOLU +x'tir; bu yüzden
// "sol" sapak +x'e (isaret = +1), "sağ" sapak −x'e (isaret = −1) gider. Projeler solda, sonra sırayla sağ / sol.
//
// Ana hat:   x = 0, z = −9 … zSon. Başında (z = Z0 = 10) BES-MCU çipi ve yolun sağında dik Hakkımda panosu;
//            sonunda İletişim çipi ve panosu (zSon + 3). Başlangıçta, kart kenarında (z = −10,2) güç konnektörü.
// Sapak k:   kavşak K = (0, zb), zb = Z0 + ARA·(k + 1) − 4  (26, 46, 66, 86). K'den 45° ile 3 birim çapraz → D = (±3, zl),
//            zl = zb + 3; sonra ana hatta dik düz yol → E = (±uz, zl), uz = 7 + 6·n + 3 (n: öğe sayısı).
//            Öğe i: x = ±(7 + 6·i), sapağın bir yanında bir öbür yanında (z = zl ∓ 3,4), kısa bir yolla bağlı küçük çip.
//            Uçta bölüm çipi (yarı en 2,6); kavşağın 3,4 yanında ve 2 gerisinde tabela.
import { kutu, nokta, type Kutu, type Nokta } from './geometri';

export const OLCU = {
  /** Hakkımda'nın z'si ve kavşak aralığı (prototip: Z0 = 10, ARA = 20) */
  Z0: 10,
  ARA: 20,
  /** ana hat kameranın arkasından başlar */
  anaBasZ: -9,
  /** son kavşaktan hattın sonuna (prototip: zEnd = Z0 + ARA·4 + 16) */
  sonPay: 16,
  anaGenislik: 1.1,
  yanOfset: 1.2,
  yanGenislik: 0.35,
  sapakGenislik: 1,
  /** kavşaktan çapraz (45°) kısmın x ve z boyu */
  capraz: 3,
  /** ilk öğenin sapak eksenindeki uzaklığı (x), öğeler arası, öğenin eksenden yan uzaklığı */
  ogeBas: 7,
  ogeAdim: 6,
  ogeYan: 3.4,
  ogeYari: 0.85,
  ogeBagGenislik: 0.55,
  padYari: 1.2,
  bolumYari: 2.6,
  /** tabela: kavşağın yanında (x) ve gerisinde (z) */
  tabelaYan: 3.4,
  tabelaGeri: 2,
  kavsakVia: 0.7,
  ogeVia: 0.38,
  hakkimdaCipYari: 1.6,
  hakkimdaPanoX: -6.4,
  iletisimPay: 3,
  iletisimYari: 3,
  /** tahta, yerleşimin çevresinde bu kadar pay bırakır; en az bu yarı enle */
  tahtaPay: 8,
  tahtaYariEnAz: 52,
} as const;
export type Olcu = typeof OLCU;

export interface Iz {
  a: Nokta;
  b: Nokta;
  genislik: number;
}

export interface OgeYeri {
  /** öğenin sapaktaki sırası */
  i: number;
  /** çipin merkezi */
  merkez: Nokta;
  /** sapak eksenindeki bağlantı noktası (via) */
  bag: Nokta;
}

export interface SapakDuzeni {
  /** sırası (0: Projeler) */
  bi: number;
  /** +1 sol (+x), −1 sağ (−x) */
  isaret: 1 | -1;
  kavsakZ: number;
  /** sapağın düz kısmının z'si */
  z: number;
  /** düz kısmın ucu (|x|) */
  uzunluk: number;
  /** kamera yolu (ana hattın başından): ana hat → kavşak → çapraz → düz uç; darbeler de bunu izler */
  yol: Nokta[];
  ogeler: OgeYeri[];
  bolumCipi: { merkez: Nokta; yari: number };
  tabela: Nokta;
  /** sapakta kameranın ilerleme sınırı: u ∈ [0, uMax] */
  uMax: number;
}

/** Dekorun kaçınacağı alanlar: kalınlıklı doğru parçaları ve daireler. */
export type Engel = { tur: 'parca'; a: Nokta; b: Nokta; yari: number } | { tur: 'daire'; m: Nokta; r: number };

export interface Duzen {
  olcu: Olcu;
  /** hattın sonu (prototip zEnd) */
  zSon: number;
  sapaklar: SapakDuzeni[];
  /** bütün bakır yollar: ana hat, yan yollar, sapaklar, öğe bağları */
  izler: Iz[];
  /** ana hattın ilerleme sınırları (kameranın s'i) */
  sMin: number;
  sMax: number;
  /** öğelerin ve çiplerin kapladığı alanın sınırı (kuş bakışı bunu kadraja sığdırır) */
  sinir: Kutu;
  /** tahtanın kendisi */
  tahta: Kutu;
  /** darbelerin (sinyallerin) dolaştığı yollar */
  hatlar: Nokta[][];
  /** dekorun boş bırakacağı alanlar */
  engeller: Engel[];
  /** tek parça çipler (yerleri, yarı boyları, adları dışarıda) */
  ozel: {
    hakkimdaCip: Nokta;
    hakkimdaPano: Nokta;
    iletisimCip: Nokta;
    konnektor: Nokta;
    ledler: Nokta[];
    kristal: Nokta;
  };
}

/** Kavşağın z'si: zb_k = Z0 + ARA·(k + 1) − 4 */
export const kavsakZ = (k: number, o: Olcu = OLCU) => o.Z0 + o.ARA * (k + 1) - 4;

/** Sapağın düz kısmının ucu: uz = ogeBas + n·ogeAdim + 3 (n öğe; en az 1 öğelik yer). */
export const sapakUzunlugu = (n: number, o: Olcu = OLCU) => o.ogeBas + Math.max(1, n) * o.ogeAdim + 3;

/**
 * Yerleşimi kurar. Girdi: sapak sırasıyla öğe sayıları ([8, 3, 5, 5]).
 * Kurallar (testli): sapaklar sol/sağ dönüşümlü; yollar yalnızca 0° / 45° / 90°; çipler, tabelalar ve yollar çakışmaz.
 */
export function duzenKur(ogeSayilari: readonly number[], o: Olcu = OLCU): Duzen {
  const izler: Iz[] = [];
  const engeller: Engel[] = [];
  const hatlar: Nokta[][] = [];
  const parcaEngel = (a: Nokta, b: Nokta, yari: number) => engeller.push({ tur: 'parca', a, b, yari });
  const daireEngel = (m: Nokta, r: number) => engeller.push({ tur: 'daire', m, r });

  const zSon = o.Z0 + o.ARA * ogeSayilari.length + o.sonPay;
  // Ana hat ve iki yanındaki koyu yollar (prototip: −9 … zSon)
  izler.push({ a: nokta(0, o.anaBasZ), b: nokta(0, zSon), genislik: o.anaGenislik });
  hatlar.push([nokta(0, o.anaBasZ), nokta(0, zSon)]);
  for (const x of [-o.yanOfset, o.yanOfset]) izler.push({ a: nokta(x, o.anaBasZ), b: nokta(x, zSon), genislik: o.yanGenislik });
  parcaEngel(nokta(0, o.anaBasZ - 3), nokta(0, zSon + 3), 3.5);

  const sapaklar: SapakDuzeni[] = ogeSayilari.map((n, k) => {
    const d: 1 | -1 = k % 2 === 0 ? 1 : -1;
    const zb = kavsakZ(k, o);
    const zl = zb + o.capraz;
    const uz = sapakUzunlugu(n, o);
    const K = nokta(0, zb);
    const D = nokta(d * o.capraz, zl);
    const E = nokta(d * uz, zl);
    izler.push({ a: K, b: D, genislik: o.sapakGenislik }, { a: D, b: E, genislik: o.sapakGenislik });
    parcaEngel(K, D, o.sapakGenislik / 2 + 0.6);
    parcaEngel(D, E, o.sapakGenislik / 2 + 0.6);
    const ogeler: OgeYeri[] = Array.from({ length: n }, (_, i) => {
      const x = d * (o.ogeBas + i * o.ogeAdim);
      const merkez = nokta(x, zl + (i % 2 ? o.ogeYan : -o.ogeYan));
      const bag = nokta(x, zl);
      izler.push({ a: bag, b: merkez, genislik: o.ogeBagGenislik });
      hatlar.push([bag, merkez]);
      parcaEngel(bag, merkez, o.ogeBagGenislik / 2 + 0.6);
      daireEngel(merkez, o.padYari * 1.45);
      return { i, merkez, bag };
    });
    const bolumCipi = { merkez: nokta(d * (uz + o.bolumYari), zl), yari: o.bolumYari };
    daireEngel(bolumCipi.merkez, o.bolumYari * 1.45);
    const tabela = nokta(d * o.tabelaYan, zb - o.tabelaGeri);
    daireEngel(tabela, 2);
    const yol = [nokta(0, o.anaBasZ), K, D, E];
    hatlar.push(yol.slice(1));
    return { bi: k, isaret: d, kavsakZ: zb, z: zl, uzunluk: uz, yol, ogeler, bolumCipi, tabela, uMax: uz - 2 };
  });

  const ozel = {
    hakkimdaCip: nokta(0, o.Z0),
    hakkimdaPano: nokta(o.hakkimdaPanoX, o.Z0),
    iletisimCip: nokta(0, zSon + o.iletisimPay),
    konnektor: nokta(0, -10.2),
    ledler: [0, 1, 2].map((i) => nokta(3.4, 1.6 + i * 1.1)),
    kristal: nokta(-3.6, 5.4),
  };
  daireEngel(ozel.hakkimdaCip, o.hakkimdaCipYari * 1.45);
  daireEngel(ozel.hakkimdaPano, 5);
  daireEngel(ozel.iletisimCip, o.iletisimYari * 1.45);
  daireEngel(nokta(3.4, 2.7), 2);
  daireEngel(ozel.kristal, 2);
  parcaEngel(nokta(0, -12), nokta(0, zSon + 6), 3.5);

  // Sınır: bütün sapak uçları, bölüm çipleri, panolar
  let x0: number = -o.iletisimYari;
  let x1: number = o.iletisimYari;
  for (const s of sapaklar) {
    const uc = s.bolumCipi.merkez.x + s.isaret * s.bolumCipi.yari;
    x0 = Math.min(x0, uc, o.hakkimdaPanoX - 4.5);
    x1 = Math.max(x1, uc);
  }
  const sinir: Kutu = { x0, x1, z0: o.anaBasZ - 2, z1: zSon + o.iletisimPay + o.iletisimYari };
  // Tahta simetrik (ana hat ortada); en az prototipin 104 birimi
  const yariEn = Math.max(o.tahtaYariEnAz, Math.max(-x0, x1) + o.tahtaPay);
  const tahta: Kutu = { x0: -yariEn, x1: yariEn, z0: -19, z1: zSon + 14 };

  return { olcu: o, zSon, sapaklar, izler, sMin: -2, sMax: zSon - 4, sinir, tahta, hatlar, engeller, ozel };
}

/** Engelden uzaklık (≤ 0: içinde). */
export function engeldenUzaklik(e: Engel, p: Nokta): number {
  if (e.tur === 'daire') return Math.hypot(p.x - e.m.x, p.z - e.m.z) - e.r;
  const dx = e.b.x - e.a.x;
  const dz = e.b.z - e.a.z;
  const L = dx * dx + dz * dz || 1;
  const t = Math.min(1, Math.max(0, ((p.x - e.a.x) * dx + (p.z - e.a.z) * dz) / L));
  return Math.hypot(p.x - e.a.x - t * dx, p.z - e.a.z - t * dz) - e.yari;
}

/** Çip / tabela kutusu (testler ve dekor için). */
export const ogeKutusu = (m: Nokta, yari: number): Kutu => kutu(m, yari, yari);
