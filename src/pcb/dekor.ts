// Kart dekoru (CLAUDE.md §3.1 "Kart dekoru", Burak 2026-11-23: "yanlar çok boş"; prototip-pcb.html → dekor()).
// Saf ve deterministik (tests/dekor.test.ts): aynı yerleşim → aynı dekor. Three.js yok; çizimi sahne3d/dekor.ts
// InstancedMesh'lerle yapar (her parça türü tek çizim çağrısı).
//
// Parçalar: büyük QFP çipler (model adlı), elektrolitik kondansatörler, ikincil bakır yollar (0° / 45° / 90°),
// SMD direnç ve kondansatörler, kart kenarında pin header'lar ve USB-C, serigrafi referans etiketleri (U3, C12, R47…),
// ufkun ötesinde silüetler. Hiçbiri ana yollara, çiplere, tabelalara ve birbirine değmez.
import { engeldenUzaklik, type Duzen, type Engel } from './duzen';
import { nokta, type Nokta } from './geometri';

/** Büyük çiplerin üstündeki model adları (prototip). */
export const MODELLER = ['STM32F401RE', 'ESP32-S3', 'ATmega328P', 'W25Q128JV', 'CH340G', 'TPS54331', 'MPU-6050', 'LM1117', 'RP2040', 'NE555'] as const;

export interface BuyukCip {
  merkez: Nokta;
  yari: number;
  model: string;
}
export interface Kondansator {
  merkez: Nokta;
  r: number;
  h: number;
}
export interface DekorYolu {
  noktalar: Nokta[];
  genislik: number;
}
export interface Smd {
  merkez: Nokta;
  /** 90° döndürülmüş mü */
  dik: boolean;
  tur: 'direnc' | 'kap';
}
/** Yere yatık serigrafi yazısı (süs): sol alt köşesi, eni (birim) */
export interface ZeminYazisi {
  metin: string;
  x: number;
  z: number;
  en: number;
}
export interface Siluet {
  x: number;
  z: number;
  r: number;
  h: number;
}

export interface Dekor {
  buyukCipler: BuyukCip[];
  kondansatorler: Kondansator[];
  yollar: DekorYolu[];
  /** dekor yollarının uç via'ları */
  vialar: { m: Nokta; r: number }[];
  smd: Smd[];
  pinHeaderlar: { x: number; z: number }[];
  usb: Nokta;
  yazilar: ZeminYazisi[];
  siluetler: Siluet[];
}

/**
 * mulberry32: 32 bitlik küçük, hızlı, deterministik sözde rastgele üreteç. Aynı tohum → aynı dizi; [0, 1).
 * (Math.random tohumlanamaz; dekor her açılışta aynı olmalı.)
 */
export function mulberry32(tohum: number): () => number {
  let s = tohum | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Engellerin ızgara dizini: tahta 4 birimlik hücrelere bölünür, her engel kapladığı hücrelere yazılır.
 * "Bu noktanın r çevresi boş mu?" sorusu yalnızca yakın hücrelerdeki engellere bakar (yüzlerce parça varken
 * her denemede bütün listeyi taramak yerine).
 */
class Izgara {
  private hucreler = new Map<string, Engel[]>();
  constructor(private boy = 4) {}
  private anahtar = (i: number, j: number) => `${i},${j}`;
  ekle(e: Engel): void {
    const [x0, x1, z0, z1] =
      e.tur === 'daire'
        ? [e.m.x - e.r, e.m.x + e.r, e.m.z - e.r, e.m.z + e.r]
        : [Math.min(e.a.x, e.b.x) - e.yari, Math.max(e.a.x, e.b.x) + e.yari, Math.min(e.a.z, e.b.z) - e.yari, Math.max(e.a.z, e.b.z) + e.yari];
    for (let i = Math.floor(x0 / this.boy); i <= Math.floor(x1 / this.boy); i++) {
      for (let j = Math.floor(z0 / this.boy); j <= Math.floor(z1 / this.boy); j++) {
        const k = this.anahtar(i, j);
        const liste = this.hucreler.get(k);
        if (liste) liste.push(e);
        else this.hucreler.set(k, [e]);
      }
    }
  }
  /** (x, z) çevresinde r yarıçap boş mu: her yakın engele uzaklık > r */
  bos(x: number, z: number, r: number): boolean {
    const p = nokta(x, z);
    for (let i = Math.floor((x - r) / this.boy); i <= Math.floor((x + r) / this.boy); i++) {
      for (let j = Math.floor((z - r) / this.boy); j <= Math.floor((z + r) / this.boy); j++) {
        for (const e of this.hucreler.get(this.anahtar(i, j)) ?? []) if (engeldenUzaklik(e, p) <= r) return false;
      }
    }
    return true;
  }
}

/** Dekoru kurar (prototip dekor(): aynı sayılar ve sıra). tohum: 20261123. */
export function dekorKur(duzen: Duzen, tohum = 20261123): Dekor {
  const rnd = mulberry32(tohum);
  const izgara = new Izgara();
  for (const e of duzen.engeller) izgara.ekle(e);
  const daire = (m: Nokta, r: number) => izgara.ekle({ tur: 'daire', m, r });

  const X = duzen.tahta.x1 - 4;
  const Z1 = -12;
  // prototipte dekor alanı (zEnd + 12) tahtadan uzundu, yollar kenardan taşıyordu: tahtanın içinde kalır
  const Z2 = duzen.tahta.z1 - 2;
  const yazilar: ZeminYazisi[] = [];

  // Kart kenarı: pin header'lar (sol kenar) ve USB-C (sağ kenar) önce yerleşir, rastgele parçalar onlardan kaçar
  const pinHeaderlar = [0, 1].map((k) => ({ x: duzen.tahta.x0 + 5, z: 8 + k * 50 }));
  pinHeaderlar.forEach((p, k) => {
    izgara.ekle({ tur: 'parca', a: nokta(p.x, p.z - 6.5), b: nokta(p.x, p.z + 6.5), yari: 1.6 });
    yazilar.push({ metin: `J${k + 1} GPIO`, x: p.x + 2, z: p.z + 7, en: 3 });
  });
  const usb = nokta(duzen.tahta.x1 - 4.5, duzen.zSon - 10);
  daire(usb, 2.6);
  yazilar.push({ metin: 'USB-C', x: usb.x - 3.5, z: usb.z + 2.5, en: 2.4 });
  yazilar.push({ metin: 'BES-PCB rev 1.0', x: 6, z: -7, en: 7 });
  ['PWR', 'HB', 'CLK'].forEach((m, i) => yazilar.push({ metin: m, x: 4.4, z: 1.6 + i * 1.1, en: 1.4 }));
  yazilar.push({ metin: 'Y1 16MHz', x: -3.2, z: 6.6, en: 2.4 });

  const buyukCipler: BuyukCip[] = [];
  for (let i = 0; i < 10; i++) {
    for (let deneme = 0; deneme < 40; deneme++) {
      const x = (rnd() * 2 - 1) * (X - 4);
      const z = Z1 + 4 + rnd() * (Z2 - Z1 - 8);
      const r = 1.6 + rnd() * 1.2;
      if (Math.abs(x) < 9 || !izgara.bos(x, z, r * 1.6)) continue;
      buyukCipler.push({ merkez: nokta(x, z), yari: r, model: MODELLER[buyukCipler.length % MODELLER.length]! });
      daire(nokta(x, z), r * 1.45);
      yazilar.push({ metin: `U${i + 2}`, x: x - r, z: z + r + 1, en: 2 });
      break;
    }
  }

  const kondansatorler: Kondansator[] = [];
  for (let i = 0; i < 12; i++) {
    for (let deneme = 0; deneme < 40; deneme++) {
      const x = (rnd() * 2 - 1) * (X - 3);
      const z = Z1 + 3 + rnd() * (Z2 - Z1 - 6);
      const r = 0.7 + rnd() * 0.5;
      if (Math.abs(x) < 10 || !izgara.bos(x, z, r + 0.6)) continue;
      const h = 1 + rnd() * 1.2;
      kondansatorler.push({ merkez: nokta(x, z), r, h });
      daire(nokta(x, z), r + 0.25);
      yazilar.push({ metin: `C${i + 10}`, x: x + r, z: z + r + 0.6, en: 1.6 });
      break;
    }
  }

  // İkincil yollar: düz → 45° → düz (gerçek kart gibi yalnızca 0° / 45° / 90°)
  const yollar: DekorYolu[] = [];
  const vialar: { m: Nokta; r: number }[] = [];
  for (let i = 0; i < 34; i++) {
    for (let deneme = 0; deneme < 30; deneme++) {
      const x = (rnd() * 2 - 1) * (X - 2);
      const z = Z1 + 2 + rnd() * (Z2 - Z1 - 4);
      if (Math.abs(x) < 5) continue;
      const L1 = 3 + rnd() * 7;
      const yon = rnd() < 0.5 ? 1 : -1;
      const L2 = 2 + rnd() * 5;
      const son = 2 + rnd() * 4;
      const p = [nokta(x, z), nokta(x, z + L1), nokta(x + yon * L2 * 0.7, z + L1 + L2 * 0.7), nokta(x + yon * L2 * 0.7, z + L1 + L2 * 0.7 + son)];
      let tamam = true;
      for (let k = 1; k < p.length && tamam; k++) {
        for (let q = 0; q <= 4; q++) {
          const tx = p[k - 1]!.x + ((p[k]!.x - p[k - 1]!.x) * q) / 4;
          const tz = p[k - 1]!.z + ((p[k]!.z - p[k - 1]!.z) * q) / 4;
          if (!izgara.bos(tx, tz, 0.5) || Math.abs(tx) > X || tz > Z2 || tz < Z1) tamam = false;
        }
      }
      if (!tamam) continue;
      const genislik = 0.18 + rnd() * 0.12;
      yollar.push({ noktalar: p, genislik });
      for (let k = 1; k < p.length; k++) izgara.ekle({ tur: 'parca', a: p[k - 1]!, b: p[k]!, yari: 0.3 });
      vialar.push({ m: p[0]!, r: 0.16 }, { m: p[3]!, r: 0.16 });
      break;
    }
  }

  // SMD direnç ve kondansatörler (yüzlerce küçük kutu; tek InstancedMesh'e girer)
  const smd: Smd[] = [];
  let nd = 0;
  let nk = 0;
  for (let i = 0; i < 900 && (nd < 300 || nk < 300); i++) {
    const x = (rnd() * 2 - 1) * X;
    const z = Z1 + rnd() * (Z2 - Z1);
    if (Math.abs(x) < 4 || !izgara.bos(x, z, 0.5)) continue;
    const dik = rnd() >= 0.5;
    const direnc = rnd() < 0.55 && nd < 300;
    if (direnc) nd++;
    else if (nk < 300) nk++;
    else continue;
    smd.push({ merkez: nokta(x, z), dik, tur: direnc ? 'direnc' : 'kap' });
    daire(nokta(x, z), 0.45);
    if (rnd() < 0.05) yazilar.push({ metin: `${rnd() < 0.5 ? 'R' : 'C'}${Math.floor(rnd() * 90 + 10)}`, x: x + 0.5, z: z + 0.6, en: 1.2 });
  }

  // Ufkun ötesi: kartın iki yanında, sisin içinde duran silindir silüetler
  const siluetler: Siluet[] = Array.from({ length: 14 }, (_, i) => {
    const sag = i % 2 ? 1 : -1;
    return { x: sag * (duzen.tahta.x1 + 6 + (i % 3) * 3), z: -6 + i * ((duzen.zSon + 20) / 13), r: 1.2 + ((i * 3) % 3) * 0.5, h: 2 + ((i * 7) % 5) };
  });

  return { buyukCipler, kondansatorler, yollar, vialar, smd, pinHeaderlar, usb, yazilar, siluetler };
}
