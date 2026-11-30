// Çip gövdeleri (CLAUDE.md §3.1): bölüm çipleri (sapak uçları) ve öğe çipleri (sapak içi, B seçeneği).
// Gövdeler ve bacaklar InstancedMesh (2 çizim çağrısı). Üstlerinde yatık yazı YOK (Burak, 2026-11-23 akşam):
// adları kameraya bakan etiketlerde (etiketler.ts). Hakkımda ve İletişim dik panolar (panolar.ts).
import { BoxGeometry, Group, InstancedMesh, Matrix4, Object3D } from 'three';
import type { Duzen } from '../duzen';
import type { Malzemeler } from './malzeme';

/** Çip gövdesinin tahtadan yüksekliği (bacakların üstünde 0,03 boşluk) */
const TABAN = 0.03;
const YUKSEKLIK = { bolum: 0.45, oge: 0.3 } as const;

export function ciplerKur(duzen: Duzen, m: Malzemeler): Group {
  const grup = new Group();
  const kutuGeo = new BoxGeometry(1, 1, 1);
  const o = new Object3D();

  // ── Gövdeler: birim kutu, örnek başına ölçek ──
  const govdeler = new InstancedMesh(kutuGeo, m.grafit, duzen.cipler.length);
  duzen.cipler.forEach((c, i) => {
    const h = YUKSEKLIK[c.tur];
    o.position.set(c.merkez.x, TABAN + h / 2, c.merkez.z);
    o.scale.set(c.yariX * 2, h, c.yariZ * 2);
    o.updateMatrix();
    govdeler.setMatrixAt(i, o.matrix);
  });
  govdeler.castShadow = true;
  govdeler.receiveShadow = true;
  grup.add(govdeler);

  // ── Bacaklar: bölüm çipinde uzun kenarlarda (±z), öğe çipinde dört kenarda (QFP gibi) ──
  const bacaklar: Matrix4[] = [];
  const bacak = (x: number, z: number, disX: boolean) => {
    o.position.set(x, 0.05, z);
    o.scale.set(disX ? 0.34 : 0.16, 0.06, disX ? 0.16 : 0.34);
    o.updateMatrix();
    bacaklar.push(o.matrix.clone());
  };
  for (const c of duzen.cipler) {
    const adim = c.tur === 'oge' ? 0.42 : 0.5;
    const dizi = (yari: number) => {
      const n = Math.max(1, Math.floor((yari * 2 - 0.3) / adim));
      return Array.from({ length: n }, (_, j) => (j - (n - 1) / 2) * adim);
    };
    if (c.tur === 'oge') {
      for (const yan of [-1, 1]) for (const dz of dizi(c.yariZ)) bacak(c.merkez.x + yan * (c.yariX + 0.12), c.merkez.z + dz, true);
    }
    for (const yan of [-1, 1]) for (const dx of dizi(c.yariX)) bacak(c.merkez.x + dx, c.merkez.z + yan * (c.yariZ + 0.12), false);
  }
  const bacakMesh = new InstancedMesh(kutuGeo, m.kalay, bacaklar.length);
  bacaklar.forEach((mt, i) => bacakMesh.setMatrixAt(i, mt));
  bacakMesh.castShadow = true;
  grup.add(bacakMesh);
  return grup;
}
