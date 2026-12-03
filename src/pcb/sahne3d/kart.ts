// Kartın durağan geometrisi (CLAUDE.md §3.1; prototip-pcb.html → kur(), cip(), yol(), via(), dekor()).
// Tekrarlayan her parça türü TEK InstancedMesh (§2.2 çizim ilkeleri): yollar, via'lar, pad'ler, çip gövdeleri,
// bacaklar, SMD'ler, kondansatörler, pinler. Çip üstlerindeki ve yerdeki serigrafi yazıları birer atlas dokusu.
// Yerleşim saf modüllerden gelir: duzen.ts (ana hat, sapaklar, öğeler) ve dekor.ts (kartın geri kalanı).
import {
  BoxGeometry,
  BufferGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  LineSegments,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  type Material,
  type Texture,
} from 'three';
import type { Dekor } from '../dekor';
import type { Duzen } from '../duzen';
import { RENK_3D as R } from '../renkler';
import type { Malzemeler } from './malzeme';
import { atlasKur, FONT, yatikDortgenler, type Cizer } from './yazi';

/** Üstünde yazı olan çip (gövde + bacak + serigrafi çerçevesi + üst yüz yazısı) */
interface CipTanimi {
  x: number;
  z: number;
  yari: number;
  h: number;
  ad?: string;
}

const o3 = new Object3D();

/** Örnekli (instanced) ağ: her eleman için matris kuran fonksiyonla. */
function ornekli(geo: BufferGeometry, mat: Material, adet: number, kur: (i: number, o: Object3D) => void, golge = { at: false, al: false }): InstancedMesh {
  const m = new InstancedMesh(geo, mat, Math.max(1, adet));
  for (let i = 0; i < adet; i++) {
    o3.position.set(0, 0, 0);
    o3.rotation.set(0, 0, 0);
    o3.scale.set(1, 1, 1);
    kur(i, o3);
    o3.updateMatrix();
    m.setMatrixAt(i, o3.matrix);
  }
  m.count = adet;
  m.castShadow = golge.at;
  m.receiveShadow = golge.al;
  return m;
}

/** a → b arasında, yerde yatan kutu yolu: boy L + genişlik/2 (uçlar birleşsin), açı atan2(dx, dz). */
function yolKutusu(o: Object3D, a: { x: number; z: number }, b: { x: number; z: number }, w: number, h: number, y: number) {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  o.position.set((a.x + b.x) / 2, y, (a.z + b.z) / 2);
  o.rotation.set(0, Math.atan2(dx, dz), 0);
  o.scale.set(w, h, Math.hypot(dx, dz) + w * 0.5);
}

export interface KartSecenekleri {
  /** bölüm çiplerinin üstündeki adlar ("PROJELER") */
  bolumAdlari: string[];
  iletisimAdi: string;
}

export interface Kart {
  grup: Group;
  /** "ayrıntı" parçaları (Düşük kademede gizlenir): ızgara, SMD, dekor yolları, silüetler */
  ayrinti: Object3D[];
  dokular: Texture[];
  yokEt(): void;
}

export function kartKur(d: Duzen, dk: Dekor, m: Malzemeler, s: KartSecenekleri): Kart {
  const grup = new Group();
  const ayrinti: Object3D[] = [];
  const geometriler: BufferGeometry[] = [];
  const geo = <T extends BufferGeometry>(g: T) => (geometriler.push(g), g);
  const kutu = geo(new BoxGeometry(1, 1, 1));
  const silindir = geo(new CylinderGeometry(1, 1, 1, 24));
  const silindirAz = geo(new CylinderGeometry(1, 1, 1, 14));

  // ── Tahta ──
  const tahtaEn = d.tahta.x1 - d.tahta.x0;
  const tahtaBoy = d.tahta.z1 - d.tahta.z0;
  const tahta = new Mesh(geo(new BoxGeometry(tahtaEn, 0.4, tahtaBoy)), m.tahta);
  tahta.position.set((d.tahta.x0 + d.tahta.x1) / 2, -0.2, (d.tahta.z0 + d.tahta.z1) / 2);
  tahta.receiveShadow = true;
  grup.add(tahta);

  // ── Serigrafi ızgarası (5 birim), yalnızca tahtanın üstünde ──
  const iz: number[] = [];
  for (let x = Math.ceil(d.tahta.x0 / 5) * 5; x <= d.tahta.x1; x += 5) iz.push(x, 0.01, d.tahta.z0, x, 0.01, d.tahta.z1);
  for (let z = Math.ceil(d.tahta.z0 / 5) * 5; z <= d.tahta.z1; z += 5) iz.push(d.tahta.x0, 0.01, z, d.tahta.x1, 0.01, z);
  const izgaraGeo = geo(new BufferGeometry());
  izgaraGeo.setAttribute('position', new Float32BufferAttribute(iz, 3));
  const izgara = new LineSegments(izgaraGeo, m.izgara);
  grup.add(izgara);
  ayrinti.push(izgara);

  // ── Güç konnektörü (kart kenarı; açılıştaki sinyal buradan girer) ──
  const konnektor = new Mesh(kutu, m.bacak);
  konnektor.scale.set(2.4, 0.9, 1.4);
  konnektor.position.set(d.ozel.konnektor.x, 0.45, d.ozel.konnektor.z);
  grup.add(konnektor);

  // ── Bakır yollar: ana hat + sapaklar + öğe bağları (bakır), yanlardaki koyu yollar ──
  const yanYollar = d.izler.filter((i) => i.genislik < 0.5);
  const anaYollar = d.izler.filter((i) => i.genislik >= 0.5);
  grup.add(ornekli(kutu, m.bakir, anaYollar.length, (i, o) => yolKutusu(o, anaYollar[i]!.a, anaYollar[i]!.b, anaYollar[i]!.genislik, 0.06, 0.03), { at: false, al: true }));
  grup.add(ornekli(kutu, m.koyu, yanYollar.length, (i, o) => yolKutusu(o, yanYollar[i]!.a, yanYollar[i]!.b, yanYollar[i]!.genislik, 0.06, 0.03), { at: false, al: true }));
  // Dekor yolları (ince)
  const dekorParca = dk.yollar.flatMap((y) => y.noktalar.slice(1).map((b, k) => ({ a: y.noktalar[k]!, b, w: y.genislik })));
  const dekorYollari = ornekli(kutu, m.ince, dekorParca.length, (i, o) => yolKutusu(o, dekorParca[i]!.a, dekorParca[i]!.b, dekorParca[i]!.w, 0.04, 0.02));
  grup.add(dekorYollari);
  ayrinti.push(dekorYollari);

  // ── Pad'ler (öğe çiplerinin altında) ──
  const ogeler = d.sapaklar.flatMap((sp) => sp.ogeler);
  grup.add(ornekli(kutu, m.pad, ogeler.length, (i, o) => (o.position.set(ogeler[i]!.merkez.x, 0.025, ogeler[i]!.merkez.z), o.scale.set(2.4, 0.05, 2.4)), { at: false, al: true }));

  // ── Via'lar: kavşak (0,7), öğe bağı (0,38), dekor yolu uçları (0,16); ortalarında delik ──
  const vialar = [
    ...d.sapaklar.map((sp) => ({ x: 0, z: sp.kavsakZ, r: d.olcu.kavsakVia })),
    ...ogeler.map((og) => ({ x: og.bag.x, z: og.bag.z, r: d.olcu.ogeVia })),
    ...dk.vialar.map((v) => ({ x: v.m.x, z: v.m.z, r: v.r })),
  ];
  grup.add(ornekli(silindirAz, m.via, vialar.length, (i, o) => (o.position.set(vialar[i]!.x, 0.04, vialar[i]!.z), o.scale.set(vialar[i]!.r, 0.08, vialar[i]!.r))));
  grup.add(ornekli(silindirAz, m.delik, vialar.length, (i, o) => (o.position.set(vialar[i]!.x, 0.045, vialar[i]!.z), o.scale.set(vialar[i]!.r * 0.45, 0.09, vialar[i]!.r * 0.45))));

  // ── Çipler ──
  const cipler: CipTanimi[] = [
    { x: d.ozel.hakkimdaCip.x, z: d.ozel.hakkimdaCip.z, yari: d.olcu.hakkimdaCipYari, h: 0.6, ad: 'BES-MCU' },
    ...ogeler.map((og) => ({ x: og.merkez.x, z: og.merkez.z, yari: d.olcu.ogeYari, h: 0.45 })),
    ...d.sapaklar.map((sp, k) => ({ x: sp.bolumCipi.merkez.x, z: sp.bolumCipi.merkez.z, yari: sp.bolumCipi.yari, h: 0.8, ad: s.bolumAdlari[k] ?? '' })),
    { x: d.ozel.iletisimCip.x, z: d.ozel.iletisimCip.z, yari: d.olcu.iletisimYari, h: 0.9, ad: s.iletisimAdi },
    ...dk.buyukCipler.map((c) => ({ x: c.merkez.x, z: c.merkez.z, yari: c.yari, h: 0.45, ad: c.model })),
  ];
  grup.add(ornekli(kutu, m.cip, cipler.length, (i, o) => (o.position.set(cipler[i]!.x, cipler[i]!.h / 2, cipler[i]!.z), o.scale.set(cipler[i]!.yari * 2, cipler[i]!.h, cipler[i]!.yari * 2)), { at: true, al: true }));
  // Bacaklar: her kenarda max(3, round(3·yarı)) bacak
  const bacaklar: [number, number][] = [];
  for (const c of cipler) {
    const n = Math.max(3, Math.round(c.yari * 3));
    for (let i = 0; i < n; i++) {
      const t = -c.yari + ((i + 0.5) * 2 * c.yari) / n;
      bacaklar.push([c.x + t, c.z - c.yari - 0.15], [c.x + t, c.z + c.yari + 0.15], [c.x - c.yari - 0.15, c.z + t], [c.x + c.yari + 0.15, c.z + t]);
    }
  }
  grup.add(ornekli(kutu, m.bacak, bacaklar.length, (i, o) => (o.position.set(bacaklar[i]![0], 0.05, bacaklar[i]![1]), o.scale.set(0.12, 0.08, 0.12))));
  // Serigrafi çerçeveleri (çipin 0,45 dışında)
  const cerceve: number[] = [];
  const kare = (x: number, z: number, r: number) => {
    const k = [
      [x - r, z - r],
      [x + r, z - r],
      [x + r, z + r],
      [x - r, z + r],
    ];
    for (let i = 0; i < 4; i++) cerceve.push(k[i]![0]!, 0.03, k[i]![1]!, k[(i + 1) % 4]![0]!, 0.03, k[(i + 1) % 4]![1]!);
  };
  for (const c of cipler) kare(c.x, c.z, c.yari + 0.45);
  for (const c of dk.kondansatorler) kare(c.merkez.x, c.merkez.z, c.r + 0.25);
  const cerceveGeo = geo(new BufferGeometry());
  cerceveGeo.setAttribute('position', new Float32BufferAttribute(cerceve, 3));
  grup.add(new LineSegments(cerceveGeo, m.serigrafi));

  // Çip üstlerindeki yazılar (prototip ustDoku): koyu gövde, pin-1 noktası, model adı, "2626 · TR"
  const yazili = cipler.filter((c) => c.ad);
  const ustCizimler: Cizer[] = yazili.map((c) => (x, w, h) => {
    x.fillStyle = R.cip;
    x.fillRect(0, 0, w, h);
    x.fillStyle = R.cipNokta;
    x.beginPath();
    x.arc(34, 34, 12, 0, 7);
    x.fill();
    x.textAlign = 'center';
    x.fillStyle = 'rgba(201, 214, 196, 0.75)';
    let boyut = 30;
    x.font = `600 ${boyut}px ${FONT.mono}`;
    while (x.measureText(c.ad!).width > w - 24 && boyut > 14) x.font = `600 ${--boyut}px ${FONT.mono}`;
    x.fillText(c.ad!, w / 2, h / 2 + 8);
    x.font = `400 20px ${FONT.mono}`;
    x.fillStyle = 'rgba(201, 214, 196, 0.45)';
    x.fillText('2626 · TR', w / 2, h / 2 + 42);
  });
  const ustAtlas = atlasKur(256, 256, ustCizimler, 4);
  const ustMalzeme = new MeshStandardMaterial({ map: ustAtlas.doku, roughness: 0.5, envMapIntensity: 0.25, polygonOffset: true, polygonOffsetFactor: -1 });
  grup.add(new Mesh(geo(yatikDortgenler(yazili.map((c, k) => ({ x: c.x, y: c.h + 0.002, z: c.z, en: c.yari * 2, boy: c.yari * 2, uv: ustAtlas.hucreler[k]! })))), ustMalzeme));

  // ── Dekor: elektrolitik kondansatörler (gövde + kalay kapak) ──
  const kd = dk.kondansatorler;
  grup.add(ornekli(silindir, m.kondansator, kd.length, (i, o) => (o.position.set(kd[i]!.merkez.x, kd[i]!.h / 2, kd[i]!.merkez.z), o.scale.set(kd[i]!.r, kd[i]!.h, kd[i]!.r)), { at: true, al: false }));
  grup.add(ornekli(silindir, m.bacak, kd.length, (i, o) => (o.position.set(kd[i]!.merkez.x, kd[i]!.h + 0.01, kd[i]!.merkez.z), o.scale.set(kd[i]!.r * 0.92, 0.04, kd[i]!.r * 0.92))));

  // ── SMD direnç ve kondansatörler ──
  for (const [tur, mat] of [
    ['direnc', m.direnc],
    ['kap', m.smd],
  ] as const) {
    const liste = dk.smd.filter((x) => x.tur === tur);
    const mesh = ornekli(kutu, mat, liste.length, (i, o) => (o.position.set(liste[i]!.merkez.x, 0.11, liste[i]!.merkez.z), o.rotation.set(0, liste[i]!.dik ? Math.PI / 2 : 0, 0), o.scale.set(0.7, 0.22, 0.36)), { at: true, al: false });
    grup.add(mesh);
    ayrinti.push(mesh);
  }

  // ── Pin header'lar (2 × 20 pin, sol kenar) ve USB-C (sağ kenar) ──
  grup.add(ornekli(kutu, m.cip, dk.pinHeaderlar.length, (i, o) => (o.position.set(dk.pinHeaderlar[i]!.x, 0.3, dk.pinHeaderlar[i]!.z), o.scale.set(1.2, 0.6, 12))));
  const pinler: [number, number][] = [];
  for (const p of dk.pinHeaderlar) for (let i = 0; i < 20; i++) for (let j = 0; j < 2; j++) pinler.push([p.x - 0.3 + j * 0.6, p.z - 5.6 + i * 0.59]);
  grup.add(ornekli(kutu, m.pin, pinler.length, (i, o) => (o.position.set(pinler[i]![0], 0.9, pinler[i]![1]), o.scale.set(0.14, 1.2, 0.14))));
  const usb = new Mesh(kutu, m.bacak);
  usb.scale.set(3, 0.9, 2);
  usb.position.set(dk.usb.x, 0.45, dk.usb.z);
  grup.add(usb);

  // ── Kristal osilatör (Hakkımda'nın yanında; titreşim halkası canli.ts'te) ──
  const kristal = new Mesh(kutu, m.kristal);
  kristal.scale.set(1.6, 0.5, 0.7);
  kristal.position.set(d.ozel.kristal.x, 0.25, d.ozel.kristal.z);
  grup.add(kristal);

  // ── Ufkun ötesi: silüetler (sisin içinde) ──
  const sl = dk.siluetler;
  const siluetler = ornekli(silindir, m.siluet, sl.length, (i, o) => (o.position.set(sl[i]!.x, sl[i]!.h / 2, sl[i]!.z), o.scale.set(sl[i]!.r, sl[i]!.h, sl[i]!.r)));
  grup.add(siluetler);
  ayrinti.push(siluetler);

  // ── Yere yatık serigrafi yazıları (süs; referans etiketleri, kart adı) ──
  const yazilar = dk.yazilar;
  const yerAtlas = atlasKur(
    256,
    64,
    yazilar.map((y) => (c) => {
      c.fillStyle = 'rgba(201, 214, 196, 0.55)';
      c.font = `500 34px ${FONT.mono}`;
      c.fillText(y.metin, 6, 44);
    }),
    4,
  );
  const yerMalzeme = new MeshStandardMaterial({ map: yerAtlas.doku, transparent: true, depthWrite: false, roughness: 0.8 });
  const yer = new Mesh(geo(yatikDortgenler(yazilar.map((y, k) => ({ x: y.x, y: 0.035, z: y.z, en: y.en, boy: y.en / 4, uv: yerAtlas.hucreler[k]! })))), yerMalzeme);
  grup.add(yer);

  return {
    grup,
    ayrinti,
    dokular: [ustAtlas.doku, yerAtlas.doku],
    yokEt() {
      for (const g of geometriler) g.dispose();
      ustMalzeme.dispose();
      yerMalzeme.dispose();
      ustAtlas.doku.dispose();
      yerAtlas.doku.dispose();
      grup.traverse((x) => {
        if (x instanceof InstancedMesh) x.dispose();
      });
    },
  };
}

/** Matris yardımcısı (canli.ts) */
export const birimMatris = new Matrix4();
