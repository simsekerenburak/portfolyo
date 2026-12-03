// Canvas'la çizilen dokular (CLAUDE.md §3.3: yazılar indirilen dosya değil, sitenin kendi fontlarıyla kodla çizilir).
//   tuvalDokusu : tek bir canvas → CanvasTexture (etiketler, panolar, tabelalar, canlı ekranlar)
//   atlas       : birçok küçük yazıyı tek dokuya diz; yere yatık serigrafi yazıları ve çip üstleri tek çizim çağrısı olur
import { BufferAttribute, BufferGeometry, CanvasTexture, LinearMipmapLinearFilter } from 'three';

/** Sitenin fontları (fontlar.css): canvas'a çizmeden önce yüklenmiş olmalı. */
export const FONT = {
  baslik: "'Inter Tight', 'Inter', system-ui, sans-serif",
  govde: "'Inter', system-ui, sans-serif",
  mono: "'JetBrains Mono', ui-monospace, monospace",
} as const;

/** Fontların yüklenmesini bekler (en fazla 1,5 sn; gelmezse yedek fontla çizilir, hata değil). */
export async function fontlariBekle(): Promise<void> {
  if (!('fonts' in document)) return;
  const istekler = [
    `600 56px ${FONT.baslik}`,
    `500 56px ${FONT.baslik}`,
    `400 34px ${FONT.govde}`,
    `500 34px ${FONT.govde}`,
    `400 30px ${FONT.mono}`,
  ].map((f) => document.fonts.load(f, 'AaŞşĞğİı').catch(() => []));
  await Promise.race([Promise.all(istekler), new Promise((r) => setTimeout(r, 1500))]);
}

export type Cizer = (c: CanvasRenderingContext2D, w: number, h: number) => void;

export interface TuvalDokusu {
  doku: CanvasTexture;
  tuval: HTMLCanvasElement;
  baglam: CanvasRenderingContext2D;
}

export function tuvalDokusu(w: number, h: number, ciz?: Cizer, anizotropi = 4): TuvalDokusu {
  const tuval = document.createElement('canvas');
  tuval.width = w;
  tuval.height = h;
  const baglam = tuval.getContext('2d')!;
  ciz?.(baglam, w, h);
  const doku = new CanvasTexture(tuval);
  doku.anisotropy = anizotropi;
  doku.minFilter = LinearMipmapLinearFilter;
  return { doku, tuval, baglam };
}

/** Atlasın bir hücresi: canvas'taki dikdörtgen ve UV karşılığı. */
export interface AtlasHucresi {
  u0: number;
  v0: number;
  u1: number;
  v1: number;
}

/**
 * Eşit hücreli atlas: hücre başına bir çizim. Döner: doku ve her çizimin UV dikdörtgeni.
 * UV: doku flipY ile yüklenir, canvas'ın üst satırı v = 1'dir → v1 = 1 − y0/H, v0 = 1 − y1/H.
 */
export function atlasKur(hucreEn: number, hucreBoy: number, cizimler: readonly Cizer[], sutun: number): { doku: CanvasTexture; hucreler: AtlasHucresi[] } {
  const satir = Math.max(1, Math.ceil(cizimler.length / sutun));
  const W = hucreEn * sutun;
  const H = hucreBoy * satir;
  const hucreler: AtlasHucresi[] = [];
  const { doku } = tuvalDokusu(W, H, (c) => {
    cizimler.forEach((ciz, k) => {
      const x = (k % sutun) * hucreEn;
      const y = Math.floor(k / sutun) * hucreBoy;
      c.save();
      c.beginPath();
      c.rect(x, y, hucreEn, hucreBoy);
      c.clip();
      c.translate(x, y);
      ciz(c, hucreEn, hucreBoy);
      c.restore();
      hucreler.push({ u0: x / W, u1: (x + hucreEn) / W, v1: 1 - y / H, v0: 1 - (y + hucreBoy) / H });
    });
  });
  return { doku, hucreler };
}

/**
 * Yere yatık dörtgenlerden tek geometri (her dörtgen bir atlas hücresi). Yazının "sağı" dünyada −x, "yukarısı" +z:
 * +z'ye bakan kameradan soldan sağa okunur (kameranın ekran sağı −x'tir).
 */
export function yatikDortgenler(parcalar: readonly { x: number; y: number; z: number; en: number; boy: number; uv: AtlasHucresi }[]): BufferGeometry {
  const n = parcalar.length;
  const konum = new Float32Array(n * 4 * 3);
  const uv = new Float32Array(n * 4 * 2);
  const normal = new Float32Array(n * 4 * 3);
  const indis = new Uint32Array(n * 6);
  parcalar.forEach((p, k) => {
    const yx = p.en / 2;
    const yz = p.boy / 2;
    // sol alt, sağ alt, sağ üst, sol üst  (sağ = −x, üst = +z)
    const koseler = [
      [p.x + yx, p.z - yz, p.uv.u0, p.uv.v0],
      [p.x - yx, p.z - yz, p.uv.u1, p.uv.v0],
      [p.x - yx, p.z + yz, p.uv.u1, p.uv.v1],
      [p.x + yx, p.z + yz, p.uv.u0, p.uv.v1],
    ] as const;
    koseler.forEach(([x, z, u, v], j) => {
      konum.set([x, p.y, z], (k * 4 + j) * 3);
      uv.set([u, v], (k * 4 + j) * 2);
      normal.set([0, 1, 0], (k * 4 + j) * 3);
    });
    const b = k * 4;
    indis.set([b, b + 2, b + 1, b, b + 3, b + 2], k * 6);
  });
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(konum, 3));
  g.setAttribute('uv', new BufferAttribute(uv, 2));
  g.setAttribute('normal', new BufferAttribute(normal, 3));
  g.setIndex(new BufferAttribute(indis, 1));
  return g;
}
