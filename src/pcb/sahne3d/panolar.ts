// Dik panolar (Burak, 2026-11-23 akşam; CLAUDE.md §3.1, §3.3): yazılar yere yatık değil, dik ve kameraya dönük.
//   Hakkımda: yolun sağ kenarında büyük pano. Yazısı (ad, unvan) YALNIZCA HTML Hakkımda paneli tamamen söndükten
//             sonra belirir (dongu.ts → panoYazisi): iki yazı hiçbir zaman aynı anda görünmez.
//   İletişim: hattın sonunda, hattın üstünde duran pano (yol panonun tabanına girer).
// Çip estetiği: siyah (grafit) gövde, ön yüzde bakır çerçeve, altta iki bacak ve bir sıra kalay bacak.
// Ekran yazıları ışıktan ve ton eşlemeden bağımsız (MeshBasicMaterial, toneMapped: false): her açıdan aynı okunur.
import {
  BoxGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  PlaneGeometry,
  type Texture,
  type WebGLRenderer,
} from 'three';
import type { Duzen, Pano } from '../duzen';
import { RENK_3D } from '../renkler';
import type { PcbVerisi } from '../veri';
import type { Malzemeler } from './malzeme';
import { FONT, yaziDokusu, type Satir } from './yazi';

/** Gövdenin yerden yüksekliği (bacak boyu) ve kalınlığı */
const TABAN = 0.7;
const KALINLIK = 0.24;
/** Bakır çerçevenin kalınlığı ve ekranın çerçeveden içeri payı */
const CERCEVE = 0.09;
const EKRAN_PAY = 0.28;

export interface Panolar {
  grup: Group;
  dokular: Texture[];
  /** Hakkımda panosundaki yazının saydamlığı (0..1): dongu.ts HTML panel söndükten sonra açar */
  hakkimdaYazisi(o: number): void;
  yokEt(): void;
}

export function panolarKur(duzen: Duzen, veri: PcbVerisi, m: Malzemeler, renderer: WebGLRenderer): Panolar {
  const grup = new Group();
  const dokular: Texture[] = [];
  const geometriler: { dispose(): void }[] = [];
  const malzemeler: { dispose(): void }[] = [];
  const kutuGeo = new BoxGeometry(1, 1, 1);
  geometriler.push(kutuGeo);
  const govdeler: Matrix4[] = [];
  const cerceveler: Matrix4[] = [];
  const bacaklar: Matrix4[] = [];
  const o = new Object3D();
  const kutu = (liste: Matrix4[], x: number, y: number, z: number, en: number, boy: number, derin: number) => {
    o.position.set(x, y, z);
    o.scale.set(en, boy, derin);
    o.updateMatrix();
    liste.push(o.matrix.clone());
  };
  let hakkimdaMalzeme: MeshBasicMaterial | null = null;

  /** Ekran: önce koyu zemin düzlemi, onun hemen önünde saydam yazı düzlemi. */
  const ekran = (p: Pano, satirlar: Satir[], pikselBoy: number): MeshBasicMaterial => {
    const en = p.yariX * 2 - EKRAN_PAY * 2;
    const boy = p.yukseklik - TABAN - EKRAN_PAY * 2;
    const onYuz = p.merkez.z - KALINLIK / 2;
    const zeminMalzeme = new MeshBasicMaterial({ color: RENK_3D.ekran, toneMapped: false });
    const zemin = new Mesh(new PlaneGeometry(en, boy), zeminMalzeme);
    zemin.position.set(p.merkez.x, TABAN + EKRAN_PAY + boy / 2, onYuz - 0.005);
    zemin.rotation.y = Math.PI; // düzlemin yüzü +z; çevir → kameraya (−z)
    const pikselEn = 1024;
    const doku = yaziDokusu(
      renderer,
      satirlar.map((s) => ({ ...s, y: s.y * pikselBoy })),
      pikselEn,
      pikselBoy,
    );
    dokular.push(doku);
    const yaziMalzeme = new MeshBasicMaterial({ map: doku, transparent: true, toneMapped: false, depthWrite: false });
    const yazi = new Mesh(new PlaneGeometry(en, boy), yaziMalzeme);
    yazi.position.set(p.merkez.x, zemin.position.y, onYuz - 0.012);
    yazi.rotation.y = Math.PI;
    grup.add(zemin, yazi);
    geometriler.push(zemin.geometry, yazi.geometry);
    malzemeler.push(zeminMalzeme, yaziMalzeme);
    return yaziMalzeme;
  };

  for (const p of duzen.panolar) {
    const { x, z } = p.merkez;
    const govdeBoy = p.yukseklik - TABAN;
    // gövde
    kutu(govdeler, x, TABAN + govdeBoy / 2, z, p.yariX * 2, govdeBoy, KALINLIK);
    // ön yüzde bakır çerçeve: üst, alt, sol, sağ
    const on = z - KALINLIK / 2 - CERCEVE / 2;
    const ic = 0.12;
    kutu(cerceveler, x, p.yukseklik - ic, on, p.yariX * 2 - ic, CERCEVE, CERCEVE);
    kutu(cerceveler, x, TABAN + ic, on, p.yariX * 2 - ic, CERCEVE, CERCEVE);
    kutu(cerceveler, x - p.yariX + ic, TABAN + govdeBoy / 2, on, CERCEVE, govdeBoy - ic, CERCEVE);
    kutu(cerceveler, x + p.yariX - ic, TABAN + govdeBoy / 2, on, CERCEVE, govdeBoy - ic, CERCEVE);
    // iki taşıyıcı bacak + alt kenarda bir sıra kalay bacak (çip estetiği)
    for (const yan of [-1, 1]) kutu(bacaklar, x + yan * (p.yariX - 0.45), TABAN / 2, z, 0.16, TABAN, 0.16);
    const n = Math.floor((p.yariX * 2 - 1.4) / 0.42);
    for (let i = 0; i < n; i++) kutu(bacaklar, x - ((n - 1) * 0.42) / 2 + i * 0.42, TABAN - 0.12, z, 0.1, 0.24, 0.1);

    if (p.id === 'hakkimda') {
      hakkimdaMalzeme = ekran(
        p,
        [
          { metin: veri.metinler.ad, font: `600 112px ${FONT.baslik}`, y: 0.42, renk: RENK_3D.krem },
          { metin: veri.metinler.unvan, font: `500 58px ${FONT.govde}`, y: 0.66, renk: RENK_3D.turuncuYazi },
        ],
        Math.round((1024 * (p.yukseklik - TABAN - EKRAN_PAY * 2)) / (p.yariX * 2 - EKRAN_PAY * 2)),
      );
      hakkimdaMalzeme.opacity = 0;
    } else {
      const satirlar: Satir[] = [
        { metin: veri.metinler.iletisim.toLocaleUpperCase(document.documentElement.lang || 'tr'), font: `600 104px ${FONT.baslik}`, y: 0.27, renk: RENK_3D.krem, aralik: 6 },
        ...veri.metinler.iletisimSatirlari.map((metin, i) => ({ metin, font: `500 46px ${FONT.govde}`, y: 0.5 + i * 0.15, renk: RENK_3D.kremSoluk })),
      ];
      ekran(p, satirlar, Math.round((1024 * (p.yukseklik - TABAN - EKRAN_PAY * 2)) / (p.yariX * 2 - EKRAN_PAY * 2)));
    }
  }

  const ornekler = (liste: Matrix4[], malzeme: MeshBasicMaterial | typeof m.grafit) => {
    const mesh = new InstancedMesh(kutuGeo, malzeme, liste.length);
    liste.forEach((mt, i) => mesh.setMatrixAt(i, mt));
    mesh.castShadow = true;
    grup.add(mesh);
  };
  ornekler(govdeler, m.grafit);
  ornekler(cerceveler, m.bakir);
  ornekler(bacaklar, m.kalay);

  return {
    grup,
    dokular,
    hakkimdaYazisi(o: number) {
      if (!hakkimdaMalzeme) return;
      hakkimdaMalzeme.opacity = o;
      hakkimdaMalzeme.visible = o > 0;
    },
    yokEt() {
      for (const g of geometriler) g.dispose();
      for (const x of malzemeler) x.dispose();
    },
  };
}
