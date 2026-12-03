// Kartın canlı parçaları (prototip-pcb.html → darbeler, ledVeKristal, vurgu, açılıştaki yol ışığı):
//   - sinyal darbeleri: bakır yollarda akan parlak noktalar (baş + 4 iz), başın çevresinde yumuşak parıltı
//   - LED'ler: PWR (yeşil, sabit), HB (turuncu, kalp atışı), CLK (sarı, 2 Hz); kristalin titreşim halkası
//   - parlama katmanı: yolların üstünde ince parçalar. Açılışta sinyal cephesi geçtikçe yanar (acilis.ts),
//     tabela / bölüm üstüne gelince o sapağın yolu turuncu yanar (vurgu).
// Bloom (son işlem) yerine toplamalı karışımlı parıltı noktaları: telefonda ucuz, 3D parçası küçük kalır.
import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  Points,
  PointsMaterial,
  SphereGeometry,
  TorusGeometry,
} from 'three';
import { yolParlakligi } from '../acilis';
import type { Duzen } from '../duzen';
import type { Nokta } from '../geometri';
import { RENK_3D as R } from '../renkler';

/** Çok parçalı çizginin boyu ve üstünde d uzaklıktaki nokta (prototip uzun / noktada). */
export function cizgiBoyu(p: readonly Nokta[]): number {
  let L = 0;
  for (let i = 1; i < p.length; i++) L += Math.hypot(p[i]!.x - p[i - 1]!.x, p[i]!.z - p[i - 1]!.z);
  return L;
}
export function cizgideNokta(p: readonly Nokta[], d: number): Nokta {
  let kalan = d;
  for (let i = 1; i < p.length; i++) {
    const a = p[i - 1]!;
    const b = p[i]!;
    const s = Math.hypot(b.x - a.x, b.z - a.z);
    if (kalan <= s) {
      const k = s === 0 ? 0 : kalan / s;
      return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k };
    }
    kalan -= s;
  }
  return p[p.length - 1]!;
}

interface ParlamaParcasi {
  a: Nokta;
  b: Nokta;
  w: number;
  /** konnektörden (ana hattın başı) yol boyunca uzaklık: açılışta bu sırayla yanar */
  d0: number;
  /** sapağın sırası (ana hat: −1) */
  grup: number;
}

/** Yolları kısa parçalara böler (≈ 2 birim) ve her parçanın konnektöre yol uzaklığını yazar. */
function parlamaParcalari(d: Duzen): ParlamaParcasi[] {
  const sonuc: ParlamaParcasi[] = [];
  const bol = (a: Nokta, b: Nokta, w: number, d0: number, grup: number) => {
    const L = Math.hypot(b.x - a.x, b.z - a.z);
    const n = Math.max(1, Math.round(L / 2));
    for (let k = 0; k < n; k++) {
      const p = { x: a.x + ((b.x - a.x) * k) / n, z: a.z + ((b.z - a.z) * k) / n };
      const q = { x: a.x + ((b.x - a.x) * (k + 1)) / n, z: a.z + ((b.z - a.z) * (k + 1)) / n };
      sonuc.push({ a: p, b: q, w, d0: d0 + (L * k) / n, grup });
    }
    return d0 + L;
  };
  const bas = d.olcu.anaBasZ;
  bol({ x: 0, z: bas }, { x: 0, z: d.zSon }, 1.3, 0, -1);
  d.sapaklar.forEach((sp, k) => {
    const [, K, D, E] = sp.yol as [Nokta, Nokta, Nokta, Nokta];
    const dK = K.z - bas;
    const dD = bol(K, D, 1.3, dK, k);
    bol(D, E, 1.3, dD, k);
    for (const og of sp.ogeler) bol(og.bag, og.merkez, 0.7, dD + Math.abs(og.bag.x - D.x), k);
  });
  return sonuc;
}

/** Yumuşak parıltı dokusu: merkezden kenara sönen sıcak beyaz (radyal gradyan). */
function parintiDokusu(): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d')!;
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255, 243, 224, 1)');
  g.addColorStop(0.35, 'rgba(255, 154, 74, 0.55)');
  g.addColorStop(1, 'rgba(255, 122, 26, 0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  return new CanvasTexture(c);
}

const DARBE_SAYISI = 22;
const IZ = 5;

export interface CanliDurum {
  /** açılış sürerken sinyal cephesi (birim); bitince null */
  cephe: number | null;
  /** üstüne gelinen sapak (vurgu) */
  vurgu: number | null;
  /** açılışta LED'ler yandı mı */
  ledler: boolean;
  /** açılış bitti: rastgele darbeler başlar */
  hazir: boolean;
}

export function canliKur(d: Duzen) {
  const grup = new Group();
  const o3 = new Object3D();
  const renk = new Color();
  const turuncu = new Color(R.turuncu);
  const sifirMatris = (() => {
    const o = new Object3D();
    o.scale.set(0, 0, 0);
    o.updateMatrix();
    return o.matrix.clone();
  })();

  // ── Parlama katmanı ──
  const parcalar = parlamaParcalari(d);
  const kutu = new BoxGeometry(1, 1, 1);
  const parlamaMalzeme = new MeshBasicMaterial({ toneMapped: false });
  const parlama = new InstancedMesh(kutu, parlamaMalzeme, parcalar.length);
  parlama.visible = false;
  grup.add(parlama);
  let parlamaAcik = false;
  const parlamaGuncelle = (siddet: (p: ParlamaParcasi) => number) => {
    let herhangi = false;
    parcalar.forEach((p, i) => {
      const k = siddet(p);
      if (k <= 0.001) {
        parlama.setMatrixAt(i, sifirMatris);
        return;
      }
      herhangi = true;
      const dx = p.b.x - p.a.x;
      const dz = p.b.z - p.a.z;
      o3.position.set((p.a.x + p.b.x) / 2, 0.075, (p.a.z + p.b.z) / 2);
      o3.rotation.set(0, Math.atan2(dx, dz), 0);
      o3.scale.set(p.w, 0.05, Math.hypot(dx, dz) + 0.02);
      o3.updateMatrix();
      parlama.setMatrixAt(i, o3.matrix);
      parlama.setColorAt(i, renk.copy(turuncu).multiplyScalar(k));
    });
    parlama.instanceMatrix.needsUpdate = true;
    if (parlama.instanceColor) parlama.instanceColor.needsUpdate = true;
    parlama.visible = herhangi;
    parlamaAcik = herhangi;
  };

  // ── Sinyal darbeleri: 22 darbe × 5 küre (baş + iz), toplamalı ──
  const darbeGeo = new SphereGeometry(0.17, 10, 8);
  const darbeMalzeme = new MeshBasicMaterial({ toneMapped: false, transparent: true, blending: AdditiveBlending, depthWrite: false });
  const darbeMesh = new InstancedMesh(darbeGeo, darbeMalzeme, DARBE_SAYISI * IZ);
  for (let i = 0; i < DARBE_SAYISI * IZ; i++) {
    darbeMesh.setMatrixAt(i, sifirMatris);
    const k = i % IZ;
    darbeMesh.setColorAt(i, k === 0 ? new Color(R.parlama).multiplyScalar(1.6) : new Color(R.turuncuAcik).multiplyScalar(1.2 - k * 0.2));
  }
  grup.add(darbeMesh);
  const darbeler = Array.from({ length: DARBE_SAYISI }, () => ({ aktif: false, yol: [] as Nokta[], d: 0, L: 0, v: 0 }));
  const darbeAt = (yol: Nokta[], hiz?: number) => {
    const b = darbeler.find((x) => !x.aktif);
    if (!b) return;
    Object.assign(b, { aktif: true, yol, d: 0, L: cizgiBoyu(yol), v: hiz ?? 9 + Math.random() * 7 });
  };

  // Parıltı noktaları: darbe başları (22) + LED'ler (3)
  const parintiDoku = parintiDokusu();
  const noktaKonum = new Float32Array((DARBE_SAYISI + 3) * 3).fill(-999);
  const noktaGeo = new BufferGeometry();
  noktaGeo.setAttribute('position', new BufferAttribute(noktaKonum, 3));
  const noktaMalzeme = new PointsMaterial({ map: parintiDoku, size: 1.4, sizeAttenuation: true, transparent: true, depthWrite: false, blending: AdditiveBlending, toneMapped: false });
  const noktalar = new Points(noktaGeo, noktaMalzeme);
  noktalar.frustumCulled = false;
  grup.add(noktalar);

  // ── LED'ler ve kristal halkası ──
  const ledRenkleri = [R.ledYesil, R.turuncu, R.ledSari];
  const ledMalzemeler = ledRenkleri.map(() => new MeshBasicMaterial({ color: R.ledSonuk, toneMapped: false }));
  const ledler = d.ozel.ledler.map((p, i) => {
    const l = new Mesh(kutu, ledMalzemeler[i]);
    l.scale.set(0.55, 0.3, 0.38);
    l.position.set(p.x, 0.15, p.z);
    grup.add(l);
    return l;
  });
  const halkaGeo = new TorusGeometry(1, 0.05, 6, 40);
  const halkaMalzeme = new MeshBasicMaterial({ color: R.turuncuAcik, transparent: true, toneMapped: false });
  const halka = new Mesh(halkaGeo, halkaMalzeme);
  halka.rotation.x = -Math.PI / 2;
  halka.position.set(d.ozel.kristal.x, 0.1, d.ozel.kristal.z);
  grup.add(halka);

  const sonuk = new Color(R.ledSonuk);
  let sonVurgu: number | null = null;

  return {
    grup,
    darbeAt,
    /** aktif darbe sayısı (mühendis paneli) */
    aktifDarbe: () => darbeler.filter((b) => b.aktif).length,
    guncelle(dt: number, simdi: number, durum: CanliDurum) {
      // Parlama: açılışta cephe, sonra vurgu
      if (durum.cephe !== null) parlamaGuncelle((p) => yolParlakligi(durum.cephe!, p.d0));
      else if (durum.vurgu !== sonVurgu || (parlamaAcik && durum.vurgu === null)) {
        const v = durum.vurgu;
        parlamaGuncelle((p) => (v !== null && p.grup === v ? 0.92 : 0));
      }
      sonVurgu = durum.cephe !== null ? -2 : durum.vurgu;

      // Darbeler
      if (durum.hazir) {
        if (Math.random() < dt * 2.4) darbeAt(d.hatlar[Math.floor(Math.random() * d.hatlar.length)]!);
        if (durum.vurgu !== null && Math.random() < dt * 2.2) darbeAt(d.sapaklar[durum.vurgu]!.yol, 26);
      }
      darbeler.forEach((b, n) => {
        if (!b.aktif) {
          for (let k = 0; k < IZ; k++) darbeMesh.setMatrixAt(n * IZ + k, sifirMatris);
          noktaKonum[n * 3 + 1] = -999;
          return;
        }
        b.d += b.v * dt;
        if (b.d > b.L + 3) {
          b.aktif = false;
          return;
        }
        for (let k = 0; k < IZ; k++) {
          const dd = b.d - k * 0.45;
          if (dd < 0 || dd > b.L) {
            darbeMesh.setMatrixAt(n * IZ + k, sifirMatris);
            continue;
          }
          const p = cizgideNokta(b.yol, dd);
          o3.position.set(p.x, 0.2, p.z);
          o3.rotation.set(0, 0, 0);
          const olcek = k ? 1 - k * 0.15 : 1.2;
          o3.scale.set(olcek, olcek, olcek);
          o3.updateMatrix();
          darbeMesh.setMatrixAt(n * IZ + k, o3.matrix);
          if (k === 0) noktaKonum.set([p.x, 0.25, p.z], n * 3);
        }
      });
      darbeMesh.instanceMatrix.needsUpdate = true;

      // LED'ler: PWR sabit, HB kalp atışı (iki kısa vuruş / 1,4 sn), CLK 2 Hz
      const clk = Math.floor(simdi / 500) % 2 === 1;
      const hbt = simdi % 1400;
      const hb = hbt < 120 || (hbt > 260 && hbt < 360);
      const yanik = [durum.ledler, durum.ledler && hb, durum.ledler && clk];
      ledler.forEach((l, i) => {
        ledMalzemeler[i]!.color.copy(yanik[i] ? new Color(ledRenkleri[i]).multiplyScalar(1.9) : sonuk);
        const j = (DARBE_SAYISI + i) * 3;
        if (yanik[i]) noktaKonum.set([l.position.x, 0.35, l.position.z], j);
        else noktaKonum[j + 1] = -999;
      });
      noktaGeo.attributes.position!.needsUpdate = true;

      const ph = (simdi % 500) / 500;
      halka.scale.setScalar(0.9 + ph * 1.4);
      halkaMalzeme.opacity = durum.ledler ? (1 - ph) * 0.8 : 0;
    },
    yokEt() {
      for (const x of [kutu, darbeGeo, noktaGeo, halkaGeo]) x.dispose();
      for (const x of [parlamaMalzeme, darbeMalzeme, noktaMalzeme, halkaMalzeme, ...ledMalzemeler]) x.dispose();
      parintiDoku.dispose();
      parlama.dispose();
      darbeMesh.dispose();
    },
  };
}

export type Canli = ReturnType<typeof canliKur>;
