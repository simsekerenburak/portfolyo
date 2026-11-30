// Kameraya bakan etiketler (billboard; Burak, 2026-11-23 akşam; CLAUDE.md §3.1):
//   - Tabela: direğin üstünde turuncu çerçeveli yuvarlak yeşil levha, bölüm adı + büyük sayı + birim.
//   - Bölüm ve öğe çipleri: gövde yerde; adı çipin üstünde havada duran küçük krem etikette.
// Three.js Sprite her karede kameraya döner: eğik görünümde de kuş bakışında da okunur. Kuş bakışında etiketler
// büyütülür (olcekle). Yazı ışıktan bağımsız (SpriteMaterial ışıksızdır; toneMapped: false → renkler aynen).
import { CanvasTexture, CylinderGeometry, Group, InstancedMesh, Object3D, SRGBColorSpace, Sprite, SpriteMaterial, type Texture, type WebGLRenderer } from 'three';
import type { Duzen } from '../duzen';
import { RENK_3D } from '../renkler';
import type { PcbVerisi } from '../veri';
import type { Malzemeler } from './malzeme';
import { FONT } from './yazi';

/** Tabela levhasının çapı (birim), merkezinin yerden yüksekliği; etiketlerin çipin üstünde duruş yüksekliği */
const TABELA_CAP = 3.2;
const TABELA_Y = 3.2;
const BOLUM_ETIKET = { en: 4.2, y: 2.5 };
const OGE_ETIKET = { en: 2.6, y: 1.55 };
/** Kuş bakışında büyütme çarpanları (tepeden uzakta küçük kalmasın) */
export const KUS_CARPANI = { tabela: 2.2, bolum: 2.4, oge: 2.6 } as const;

interface Etiket {
  sprite: Sprite;
  en: number;
  boy: number;
  kus: number;
}

export interface Etiketler {
  grup: Group;
  dokular: Texture[];
  /** k = 0 eğik görünüm ölçeği, k = 1 kuş bakışı ölçeği; aradaki değerler geçiş sırasında */
  olcekle(k: number): void;
  yokEt(): void;
}

/** Canvas'tan doku (sRGB, anizotropik). */
function doku(renderer: WebGLRenderer, c: HTMLCanvasElement): CanvasTexture {
  const d = new CanvasTexture(c);
  d.colorSpace = SRGBColorSpace;
  d.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  return d;
}

/** Yazıyı genişliğe sığdırarak ortalar (taşarsa yatayda sıkıştırır). */
function yaz(g: CanvasRenderingContext2D, metin: string, x: number, y: number, enCok: number) {
  const w = g.measureText(metin).width;
  g.save();
  g.translate(x, y);
  if (w > enCok) g.scale(enCok / w, 1);
  g.fillText(metin, 0, 0);
  g.restore();
}

/** Yuvarlak tabela: yeşil daire, turuncu halka; ad, büyük sayı (turuncu), birim. */
function tabelaTuvali(ad: string, sayi: number, birim: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = 384;
  const g = c.getContext('2d');
  if (!g) return c;
  g.beginPath();
  g.arc(192, 192, 176, 0, Math.PI * 2);
  g.fillStyle = RENK_3D.tabela;
  g.fill();
  g.lineWidth = 20;
  g.strokeStyle = RENK_3D.turuncu;
  g.stroke();
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = RENK_3D.krem;
  g.font = `600 44px ${FONT.baslik}`;
  yaz(g, ad, 192, 118, 250);
  g.fillStyle = RENK_3D.turuncuYazi;
  g.font = `700 150px ${FONT.baslik}`;
  yaz(g, String(sayi), 192, 220, 250);
  g.fillStyle = RENK_3D.kremSoluk;
  g.font = `500 38px ${FONT.govde}`;
  yaz(g, birim, 192, 306, 230);
  return c;
}

/** Krem, köşeleri yuvarlak etiket; koyu yazı. */
function etiketTuvali(metin: string, kalin: boolean): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 384;
  c.height = 112;
  const g = c.getContext('2d');
  if (!g) return c;
  const r = 46;
  g.beginPath();
  g.roundRect(4, 4, 376, 104, r);
  g.fillStyle = RENK_3D.krem;
  g.fill();
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = RENK_3D.etiketYazi;
  g.font = `${kalin ? 700 : 600} ${kalin ? 50 : 52}px ${FONT.baslik}`;
  yaz(g, metin, 192, 60, 330);
  return c;
}

export function etiketlerKur(duzen: Duzen, veri: PcbVerisi, m: Malzemeler, renderer: WebGLRenderer, dil: string): Etiketler {
  const grup = new Group();
  const dokular: Texture[] = [];
  const malzemeler: SpriteMaterial[] = [];
  const liste: Etiket[] = [];
  const ekle = (c: HTMLCanvasElement, x: number, y: number, z: number, en: number, kus: number) => {
    const d = doku(renderer, c);
    dokular.push(d);
    const malzeme = new SpriteMaterial({ map: d, transparent: true, depthWrite: false, toneMapped: false });
    malzemeler.push(malzeme);
    const s = new Sprite(malzeme);
    const boy = (en * c.height) / c.width;
    s.position.set(x, y, z);
    s.scale.set(en, boy, 1);
    grup.add(s);
    liste.push({ sprite: s, en, boy, kus });
  };

  // Tabelalar: direk (kalay, InstancedMesh) + yuvarlak levha (sprite)
  const direkGeo = new CylinderGeometry(0.07, 0.07, 1, 10);
  const direkler = new InstancedMesh(direkGeo, m.kalay, duzen.tabelalar.length);
  const o = new Object3D();
  const direkBoy = TABELA_Y - TABELA_CAP / 2 + 0.2;
  duzen.tabelalar.forEach((t, i) => {
    o.position.set(t.direk.x, direkBoy / 2, t.direk.z);
    o.scale.set(1, direkBoy, 1);
    o.updateMatrix();
    direkler.setMatrixAt(i, o.matrix);
    const s = veri.sapaklar.find((v) => v.id === t.sapakId);
    ekle(tabelaTuvali((s?.ad ?? t.sapakId).toLocaleUpperCase(dil), s?.sayi ?? 0, s?.birim ?? ''), t.direk.x, TABELA_Y, t.direk.z, TABELA_CAP, KUS_CARPANI.tabela);
  });
  direkler.castShadow = true;
  grup.add(direkler);

  // Bölüm ve öğe çiplerinin adları
  for (const s of duzen.sapaklar) {
    const ad = veri.sapaklar.find((v) => v.id === s.id)?.ad ?? s.id;
    ekle(etiketTuvali(ad.toLocaleUpperCase(dil), true), s.bolumCipi.merkez.x, BOLUM_ETIKET.y, s.bolumCipi.merkez.z, BOLUM_ETIKET.en, KUS_CARPANI.bolum);
    for (const oge of s.ogeler) ekle(etiketTuvali(oge.kisaAd, false), oge.cip.merkez.x, OGE_ETIKET.y, oge.cip.merkez.z, OGE_ETIKET.en, KUS_CARPANI.oge);
  }

  return {
    grup,
    dokular,
    olcekle(k: number) {
      for (const e of liste) {
        const c = 1 + (e.kus - 1) * k;
        e.sprite.scale.set(e.en * c, e.boy * c, 1);
      }
    },
    yokEt() {
      direkGeo.dispose();
      for (const x of malzemeler) x.dispose();
    },
  };
}
