// Kameraya dönük yazılar (CLAUDE.md §3.1 yazı kuralı: anlam taşıyan bütün yazılar dik ve kameraya dönük).
// Hepsi Sprite (her zaman kameraya bakan dörtgen) + canvas dokusu (prototip sprite()):
//   Hakkımda panosu (yolun sağında) · İletişim panosu (hattın sonunda) · tabelalar (direk üstünde, "8 proje") ·
//   bölüm çiplerinin adı · öğe etiketleri: düz krem etiket, yetkinlikte seviye LED'leri, projede canlı mini ekran.
// Kuş bakışında etiketler büyür (okunur kalsın); sapağa girince o sapağın tabelası gizlenir (yol açılsın).
import { CylinderGeometry, Group, InstancedMesh, Object3D, Sprite, SpriteMaterial, Vector3, type Material, type Texture } from 'three';
import type { EkranTuru } from '../../icerik/sema';
import type { SiteVerisi } from '../../icerik/site';
import type { Duzen } from '../duzen';
import { EKRAN_CIZIMLERI, yuvarlakYol } from '../ekranlar';
import { ETIKET_OLCU as O, type Etiket3d, type PanoYeri } from '../pano';
import { RENK_3D as R } from '../renkler';
import type { Malzemeler } from './malzeme';
import { FONT, tuvalDokusu, type Cizer, type TuvalDokusu } from './yazi';

export type HedefTuru = 'tabela' | 'bolum' | 'oge';

/** Tıklanabilir nesne: DOM düğmesi bunun izdüşümüne taşınır (etkilesim.ts). */
export interface Hedef {
  tur: HedefTuru;
  bi: number;
  i: number | null;
  sprite: Sprite;
  /** çipin gövdesi (kol buraya uzanır; düğme etiketten çipe kadar uzanır) */
  cip: Vector3;
  etiket: string;
}

interface Etiket {
  sprite: Sprite;
  en: number;
  boy: number;
  buyut: number;
}

/** Canlı ekran dokusu: 384 × 255 (çizim 512 × 340 düzeninde, 0,75 ölçekle). Her güncelleme GPU'ya doku yükler. */
const EKRAN_EN = 384;
const EKRAN_BOY = 255;
const EKRAN_OLCEK = EKRAN_EN / 512;
/** saniyede en fazla bu kadar güncelleme ve aynı anda en fazla bu kadar ekran (en yakınlar) */
const EKRAN_HZ = 12;
const EKRAN_EN_FAZLA = 4;

export interface CanliEkran {
  tuval: TuvalDokusu;
  ekran: EkranTuru;
  ad: string;
  sprite: Sprite;
}

/** Yazıyı en genişliğe sığana kadar küçültür (uzun kısa adlar: "First Step into AI"). */
function sigdir(c: CanvasRenderingContext2D, metin: string, agirlik: string, boyut: number, aile: string, en: number): void {
  let b = boyut;
  c.font = `${agirlik} ${b}px ${aile}`;
  while (c.measureText(metin).width > en && b > 18) c.font = `${agirlik} ${--b}px ${aile}`;
}

export interface EtiketMetinleri {
  hakkimdaUst: string;
  iletisimUst: string;
  iletisimBaslik: string;
  dil: string;
}

export function etiketlerKur(d: Duzen, site: SiteVerisi, m: Malzemeler, t: EtiketMetinleri) {
  const grup = new Group();
  const etiketler: Etiket[] = [];
  const dokular: Texture[] = [];
  const malzemeler: Material[] = [];
  const hedefler: Hedef[] = [];
  const canlilar: CanliEkran[] = [];
  const tabelalar: Sprite[] = [];
  const buyuk = (s: string) => s.toLocaleUpperCase(t.dil);

  const sprite = (doku: Texture, en: number, boy: number, konum: Vector3, buyut: number) => {
    const mat = new SpriteMaterial({ map: doku, transparent: true, depthWrite: false });
    malzemeler.push(mat);
    dokular.push(doku);
    const s = new Sprite(mat);
    s.scale.set(en, boy, 1);
    s.position.copy(konum);
    grup.add(s);
    etiketler.push({ sprite: s, en, boy, buyut });
    return s;
  };
  const cizilmis = (w: number, h: number, ciz: Cizer) => tuvalDokusu(w, h, ciz).doku;

  // ── Hakkımda panosu (prototip: 9 × 4,9, yolun sağında) ──
  const h = site.hakkimda;
  const hakkimdaPano = sprite(
    cizilmis(1024, 560, (x, w, hh) => {
      yuvarlakYol(x, 8, 8, w - 16, hh - 16, 40);
      x.fillStyle = R.panoZemin;
      x.fill();
      x.lineWidth = 8;
      x.strokeStyle = R.turuncu;
      x.stroke();
      x.fillStyle = R.turuncuAcik;
      x.font = `500 34px ${FONT.govde}`;
      x.fillText(t.hakkimdaUst, 70, 96);
      x.fillStyle = R.krem;
      sigdir(x, h.ad, '600', 92, FONT.baslik, w - 130);
      x.fillText(h.ad, 66, 200);
      x.fillStyle = R.turuncu;
      sigdir(x, h.unvan, '600', 44, FONT.baslik, w - 130);
      x.fillText(h.unvan, 70, 268);
      x.fillStyle = R.kremSoluk;
      x.font = `400 34px ${FONT.govde}`;
      h.satirlar.forEach((l, i) => x.fillText(l, 70, 344 + i * 48, w - 130));
      x.fillStyle = R.krem;
      x.font = `500 30px ${FONT.govde}`;
      x.fillText(`github · linkedin · ${site.iletisim.eposta}`, 70, hh - 50, w - 130);
    }),
    O.hakkimda.en,
    O.hakkimda.boy,
    new Vector3(d.ozel.hakkimdaPano.x, O.hakkimda.y, d.ozel.hakkimdaPano.z),
    1,
  );

  // ── İletişim panosu (hattın sonunda) ──
  sprite(
    cizilmis(1024, 420, (x, w, hh) => {
      yuvarlakYol(x, 8, 8, w - 16, hh - 16, 40);
      x.fillStyle = R.panoZemin;
      x.fill();
      x.lineWidth = 8;
      x.strokeStyle = R.turuncu;
      x.stroke();
      x.fillStyle = R.turuncuAcik;
      x.font = `500 34px ${FONT.govde}`;
      x.fillText(t.iletisimUst, 70, 96);
      x.fillStyle = R.krem;
      x.font = `600 92px ${FONT.baslik}`;
      x.fillText(t.iletisimBaslik, 66, 200);
      x.fillStyle = R.kremSoluk;
      x.font = `400 36px ${FONT.govde}`;
      x.fillText(site.iletisim.eposta, 70, 280);
      x.fillText(site.iletisim.githubYazi, 70, 334);
    }),
    O.iletisim.en,
    O.iletisim.boy,
    new Vector3(d.ozel.iletisimCip.x, O.iletisim.y, d.ozel.iletisimCip.z),
    1,
  );

  // ── Sapaklar: tabela, bölüm adı, öğe etiketleri ──
  d.sapaklar.forEach((sp, bi) => {
    const b = site.bolumler[bi];
    if (!b) return;
    const ad = buyuk(b.ad);
    const tabelaAdi = `${b.ad}: ${b.ogeler.length} ${b.birim}`;
    const tabela = sprite(
      cizilmis(512, 512, (x, w, hh) => {
        x.beginPath();
        x.arc(w / 2, hh / 2, 236, 0, 7);
        x.fillStyle = R.tabelaZemin;
        x.fill();
        x.lineWidth = 26;
        x.strokeStyle = R.turuncu;
        x.stroke();
        x.textAlign = 'center';
        x.fillStyle = R.krem;
        sigdir(x, ad, '600', 58, FONT.baslik, 400);
        x.fillText(ad, w / 2, 170);
        x.fillStyle = R.turuncu;
        x.font = `600 190px ${FONT.baslik}`;
        x.fillText(String(b.ogeler.length), w / 2, 350);
        x.fillStyle = R.kremSoluk;
        x.font = `400 46px ${FONT.govde}`;
        x.fillText(b.birim, w / 2, 420);
      }),
      O.tabela.en,
      O.tabela.boy,
      new Vector3(sp.tabela.x, O.tabela.y, sp.tabela.z),
      2,
    );
    tabelalar.push(tabela);
    hedefler.push({ tur: 'tabela', bi, i: null, sprite: tabela, cip: new Vector3(sp.tabela.x, 1.5, sp.tabela.z), etiket: tabelaAdi });

    const bolumEtiketi = sprite(
      cizilmis(512, 150, (x, w, hh) => {
        x.fillStyle = R.krem;
        x.textAlign = 'center';
        sigdir(x, ad, '600', 64, FONT.baslik, w - 24);
        x.fillText(ad, w / 2, hh / 2 + 22);
      }),
      O.bolum.en,
      O.bolum.boy,
      new Vector3(sp.bolumCipi.merkez.x, O.bolum.y, sp.bolumCipi.merkez.z),
      1.8,
    );
    hedefler.push({ tur: 'bolum', bi, i: null, sprite: bolumEtiketi, cip: new Vector3(sp.bolumCipi.merkez.x, 0.8, sp.bolumCipi.merkez.z), etiket: tabelaAdi });

    sp.ogeler.forEach((og, i) => {
      const o = b.ogeler[i];
      if (!o) return;
      const cip = new Vector3(og.merkez.x, 0.6, og.merkez.z);
      let s: Sprite;
      if (o.ekran) {
        const tuval = tuvalDokusu(EKRAN_EN, EKRAN_BOY);
        s = sprite(tuval.doku, O.ekran.en, O.ekran.boy, new Vector3(og.merkez.x, O.ekran.y, og.merkez.z), 2.2);
        canlilar.push({ tuval, ekran: o.ekran, ad: o.kisaAd, sprite: s });
      } else if (o.seviye) {
        const seviye = o.seviye;
        const sevAd = o.seviyeAdi ?? '';
        const sevUst = buyuk(o.ustSatir.split(':')[0] ?? '');
        s = sprite(
          cizilmis(512, 250, (x, w) => {
            yuvarlakYol(x, 6, 6, w - 12, 138, 60);
            x.fillStyle = R.krem;
            x.fill();
            x.fillStyle = R.etiketYazi;
            x.textAlign = 'center';
            sigdir(x, o.kisaAd, '600', 56, FONT.baslik, w - 60);
            x.fillText(o.kisaAd, w / 2, 96);
            yuvarlakYol(x, 70, 158, w - 140, 84, 20);
            x.fillStyle = R.ekranZemin;
            x.fill();
            for (let k = 0; k < 3; k++) {
              yuvarlakYol(x, 92 + k * 66, 176, 54, 24, 6);
              x.fillStyle = k < seviye ? R.turuncu : '#2A2F2A';
              x.fill();
            }
            x.fillStyle = R.krem;
            x.textAlign = 'left';
            sigdir(x, sevAd, '600', 30, FONT.baslik, 136);
            x.fillText(sevAd, 300, 202);
            x.fillStyle = R.soluk;
            x.font = `400 18px ${FONT.mono}`;
            x.fillText(sevUst, 92, 232);
          }),
          O.seviye.en,
          O.seviye.boy,
          new Vector3(og.merkez.x, O.seviye.y, og.merkez.z),
          2.4,
        );
      } else {
        s = sprite(
          cizilmis(512, 150, (x, w, hh) => {
            yuvarlakYol(x, 6, 6, w - 12, hh - 12, 60);
            x.fillStyle = R.krem;
            x.fill();
            x.fillStyle = R.etiketYazi;
            x.textAlign = 'center';
            sigdir(x, o.kisaAd, '600', 56, FONT.baslik, w - 60);
            x.fillText(o.kisaAd, w / 2, hh / 2 + 20);
          }),
          O.duz.en,
          O.duz.boy,
          new Vector3(og.merkez.x, O.duz.y, og.merkez.z),
          2.4,
        );
      }
      hedefler.push({ tur: 'oge', bi, i, sprite: s, cip, etiket: `${o.baslik}, ${o.ustSatir}` });
    });
  });

  // Tabela direkleri (tek InstancedMesh)
  const direkGeo = new CylinderGeometry(0.08, 0.08, 1.5, 8);
  const direkler = new InstancedMesh(direkGeo, m.bacak, d.sapaklar.length);
  const o3 = new Object3D();
  d.sapaklar.forEach((sp, k) => {
    o3.position.set(sp.tabela.x, 0.75, sp.tabela.z);
    o3.updateMatrix();
    direkler.setMatrixAt(k, o3.matrix);
  });
  grup.add(direkler);
  const sifir = new Object3D();
  sifir.scale.set(0, 0, 0);
  sifir.updateMatrix();

  let ekranZamani = -1;
  return {
    grup,
    hedefler,
    canlilar,
    hakkimdaPano,
    /** Hakkımda panosunu src/pcb/pano.ts'in seçtiği yere ve boya koyar (ekran boyutu değişince yeniden seçilir) */
    panoyuYerlestir(yer: PanoYeri) {
      const e = etiketler.find((x) => x.sprite === hakkimdaPano)!;
      e.en = O.hakkimda.en * yer.olcek;
      e.boy = O.hakkimda.boy * yer.olcek;
      hakkimdaPano.position.set(yer.merkez.x, yer.merkez.y, yer.merkez.z);
      hakkimdaPano.scale.set(e.en, e.boy, 1);
    },
    /** Panonun yeri seçilirken kaçınılacak etiketler: Hakkımda dışındaki bütün kameraya dönük yazılar (kuş bakışı büyütmesi olmadan) */
    etiket3d(): Etiket3d[] {
      return etiketler
        .filter((x) => x.sprite !== hakkimdaPano)
        .map((x) => ({ merkez: { x: x.sprite.position.x, y: x.sprite.position.y, z: x.sprite.position.z }, en: x.en, boy: x.boy }));
    },
    /** Panonun opaklığı (bir etiket arkasında kalırsa soluklaşır) */
    panoOpakligi(o: number) {
      (hakkimdaPano.material as SpriteMaterial).opacity = o;
    },
    /** Kuş bakışında etiketler büyür */
    kusModu(acik: boolean) {
      for (const e of etiketler) {
        const k = acik ? e.buyut : 1;
        e.sprite.scale.set(e.en * k, e.boy * k, 1);
      }
    },
    /** Sapaktayken o sapağın tabelası ve direği gizlenir (yol açılsın; gizli tabela tıklanmaz) */
    sapakTabelasiniGizle(bi: number | null) {
      tabelalar.forEach((tb, k) => (tb.visible = k !== bi));
      d.sapaklar.forEach((sp, k) => {
        if (k === bi) direkler.setMatrixAt(k, sifir.matrix);
        else {
          o3.position.set(sp.tabela.x, 0.75, sp.tabela.z);
          o3.updateMatrix();
          direkler.setMatrixAt(k, o3.matrix);
        }
      });
      direkler.instanceMatrix.needsUpdate = true;
    },
    /**
     * Canlı mini ekranları çizer (≈ 20 kare/sn; yalnızca kameraya yakın ve kadrajdakiler; doku yükleme pahalı).
     * yakinMi: sprite kadrajda ve yeterince yakın mı.
     */
    ekranlariGuncelle(s: number, uzaklik: (sp: Sprite) => number | null, zorla = false) {
      if (!zorla && s - ekranZamani < 1 / EKRAN_HZ) return;
      ekranZamani = s;
      // kadrajdaki ekranlar, yakından uzağa; en fazla EKRAN_EN_FAZLA tanesi
      const secilen = zorla
        ? canlilar
        : canlilar
            .map((cn) => ({ cn, u: uzaklik(cn.sprite) }))
            .filter((x): x is { cn: CanliEkran; u: number } => x.u !== null)
            .sort((a, b) => a.u - b.u)
            .slice(0, EKRAN_EN_FAZLA)
            .map((x) => x.cn);
      for (const cn of secilen) {
        const x = cn.tuval.baglam;
        const w = 512;
        x.setTransform(EKRAN_OLCEK, 0, 0, EKRAN_OLCEK, 0, 0);
        x.clearRect(0, 0, w, 340);
        yuvarlakYol(x, 4, 4, w - 8, 236, 24);
        x.fillStyle = R.ekranZemin;
        x.fill();
        x.lineWidth = 4;
        x.strokeStyle = R.ekranCerceve;
        x.stroke();
        x.save();
        yuvarlakYol(x, 10, 10, w - 20, 224, 18);
        x.clip();
        x.translate(10, 10);
        EKRAN_CIZIMLERI[cn.ekran](x, w - 20, 224, s);
        x.restore();
        yuvarlakYol(x, 40, 256, w - 80, 76, 38);
        x.fillStyle = R.krem;
        x.fill();
        x.fillStyle = R.etiketYazi;
        x.textAlign = 'center';
        sigdir(x, cn.ad, '600', 44, FONT.baslik, w - 120);
        x.fillText(cn.ad, w / 2, 309);
        x.textAlign = 'left';
        cn.tuval.doku.needsUpdate = true;
      }
    },
    dokular,
    yokEt() {
      for (const mm of malzemeler) mm.dispose();
      for (const dd of dokular) dd.dispose();
      direkGeo.dispose();
      direkler.dispose();
    },
  };
}

export type Etiketler = ReturnType<typeof etiketlerKur>;
