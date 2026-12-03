// Açılış hareketi "Kartı çalıştır" (CLAUDE.md §9 M4 son iş, Burak 2026-11-23; M3'te prototipten taşındı).
// Saf zaman çizelgesi (tests/acilis.test.ts): t saniyesinde neyin ne kadar açık olduğunu söyler; çizim sahne3d'de.
//
//   0     – 0,5 s : ekran karanlık, altta "BES-PCB rev 1.0 · güç veriliyor…"
//   0,4 s →       : karttaki konnektörden giren turuncu sinyal bakır yolları sırayla yakar (cephe 70 birim/s)
//   0,5   – 1,0 s : karanlık perde açılır
//   0,7   – 2,3 s : ışıklar (gökyüzü, güneş) yükselir, arka plan karadan sis yeşiline döner
//   1,4 s →       : robot kol raydan belirir
//   2,4 s →       : LED'ler yanar
//   3,2 s         : bitti (kamera bu sürede kuş bakışına yakın yüksekten Hakkımda'nın önüne iner)
// Tıklama, tuş ya da kaydırma açılışı hemen bitirir. prefers-reduced-motion'da hiç oynamaz. Aynı oturumda ikinci
// açılışta (sessionStorage) zaman 2 kat hızlı akar (≈ 1,6 s).

export const ACILIS = {
  sure: 3.2,
  perde: { bas: 0.5, son: 1.0 },
  isik: { bas: 0.7, sure: 1.6 },
  yol: { bas: 0.4, hiz: 70, tepe: 3.2, sonum: 9 },
  kol: 1.4,
  led: 2.4,
  /** ikinci açılışta zamanın akış hızı */
  ikinciKezHiz: 2,
} as const;

export interface AcilisKaresi {
  /** karanlık perdenin opaklığı (1 → 0) */
  perde: number;
  /** ışıkların oranı (0 → 1) */
  isik: number;
  /** sinyal cephesinin konnektörden uzaklığı (birim) */
  yolCephesi: number;
  kolGorunur: boolean;
  ledler: boolean;
  bitti: boolean;
}

const kirp01 = (x: number) => Math.min(1, Math.max(0, x));

export function acilisKaresi(t: number): AcilisKaresi {
  const a = ACILIS;
  return {
    perde: t < a.perde.bas ? 1 : kirp01(1 - (t - a.perde.bas) / (a.perde.son - a.perde.bas)),
    isik: kirp01((t - a.isik.bas) / a.isik.sure),
    yolCephesi: (t - a.yol.bas) * a.yol.hiz,
    kolGorunur: t > a.kol,
    ledler: t > a.led,
    bitti: t > a.sure,
  };
}

/**
 * Bir yol parçasının parlaklığı (emisyon şiddeti): cephe parçaya d0 uzaklıkta ulaşır, sonra yavaşça söner.
 *   k = cephe − d0;  k < 0 → 0 (sinyal henüz gelmedi);  aksi hâlde max(0, tepe − k / sönüm)
 */
export function yolParlakligi(cephe: number, d0: number): number {
  const k = cephe - d0;
  return k < 0 ? 0 : Math.max(0, ACILIS.yol.tepe - k / ACILIS.yol.sonum);
}

/** Bu oturumda açılış görüldü mü? (sessionStorage; kapalıysa false) */
export function acilisGoruldu(depo: () => Pick<Storage, 'getItem'>): boolean {
  try {
    return depo().getItem('pcbGiris') === '1';
  } catch {
    return false;
  }
}

export function acilisGorulduYaz(depo: () => Pick<Storage, 'setItem'>): void {
  try {
    depo().setItem('pcbGiris', '1');
  } catch {
    /* depolama yok: ikinci açılış da tam sürer */
  }
}
