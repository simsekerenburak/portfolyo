// Kameranın bakışı (CLAUDE.md §5.8, Burak 2026-11-23 akşam): kart YUKARIDAN ve EĞİK görülür (drone gibi).
// Eski "yere yakın, düz bakar, lens kaydırma" kararı iptal; bu dosya lens.ts'in yerini aldı.
// Saf: Three.js yok (tests/bakis.test.ts). Koordinatlar geometri.ts'teki gibi: tahta y = 0, ana hat +z.
//
// Eğik bakış: yolun s noktası P, gidiş yönü t (birim). Kamera P'nin `geri` kadar gerisinde ve `yukseklik` kadar
// yukarısında; P'nin `ileri` kadar ilerisindeki zemin noktasına bakar:
//   konum = P − t·geri + (0, yükseklik, 0),   hedef = P + t·ileri (y = 0)
//   aşağı eğim = atan(yükseklik / (geri + ileri))   (prototip: atan(6,2 / 21) ≈ 16,4°)
//
// Kuş bakışı: kartın sınır kutusunun merkezine, dikeyden `kusEgim` kadar eğik (ileriye doğru) bakan kamera.
// Uzaklık D, kutunun dört köşesi kadraja (pay bırakarak) sığana kadar ikili aramayla bulunur: D büyüdükçe
// her köşenin ekran koordinatı merkeze yaklaşır (tekdüze), bu yüzden arama doğrudur.

export interface Vektor {
  x: number;
  y: number;
  z: number;
}

/** Kameranın yeri ve baktığı nokta. */
export interface Poz {
  konum: Vektor;
  hedef: Vektor;
}

/** Prototip değerleri (Burak'ın onayladığı prototip-pcb.html; mimariye uyarlandı). */
export const BAKIS = {
  yukseklik: 6.2,
  geri: 9,
  ileri: 12,
  /** dikey görüş açısı (derece) */
  fov: 48,
  yakin: 0.1,
  uzak: 400,
  /** kuş bakışında dikeyden eğim (derece): tam tepeden değil, hafif eğik (derinlik hissi kalsın) */
  kusEgim: 12,
  /** kuş bakışında kadrajın kenarlarında bırakılan pay (oran) */
  kusPay: 0.06,
} as const;

/**
 * Dikey görüş açısı (derece). Yatay ekranda prototipin 48°'si. Dikey (telefon) ekranda yatay görüş çok daralır
 * (390 × 844'te 48° dikey → 23° yatay); açı en-boy oranı küçüldükçe doğrusal büyür, en fazla 72°:
 *   enBoy ≥ 1 → 48;  enBoy < 1 → min(72, 48 + 45·(1 − enBoy))
 */
export function dikeyFov(enBoy: number): number {
  return enBoy >= 1 ? BAKIS.fov : Math.min(72, BAKIS.fov + 45 * (1 - Math.max(0, enBoy)));
}

/** Bakış ayarlarının biçimi (BAKIS ve sapaktaki değişkeni). */
export type BakisAyari = { [K in keyof typeof BAKIS]: number };

/** Yolun s noktasından eğik bakış pozu. nokta: yol.ts → noktaAl çıktısı (x, z, tx, tz). */
export function egikPoz(nokta: { x: number; z: number; tx: number; tz: number }, b: Pick<BakisAyari, "geri" | "ileri" | "yukseklik"> = BAKIS): Poz {
  return {
    konum: { x: nokta.x - nokta.tx * b.geri, y: b.yukseklik, z: nokta.z - nokta.tz * b.geri },
    hedef: { x: nokta.x + nokta.tx * b.ileri, y: 0, z: nokta.z + nokta.tz * b.ileri },
  };
}

/** Eğik bakışın aşağı eğimi (derece). */
export function egimDerece(b: BakisAyari = BAKIS): number {
  return (Math.atan(b.yukseklik / (b.geri + b.ileri)) * 180) / Math.PI;
}

const cikar = (a: Vektor, b: Vektor): Vektor => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const nokta3 = (a: Vektor, b: Vektor) => a.x * b.x + a.y * b.y + a.z * b.z;
const capraz3 = (a: Vektor, b: Vektor): Vektor => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });
const birim = (a: Vektor): Vektor => {
  const l = Math.hypot(a.x, a.y, a.z) || 1;
  return { x: a.x / l, y: a.y / l, z: a.z / l };
};

/**
 * Bir dünya noktasının kameranın normalize ekran koordinatları: (−1..1, −1..1) kadrajın içi.
 * İğne deliği kamera: ileri f = birim(hedef − konum), sağ r = birim(f × yukarı), üst u = r × f;
 * v = p − konum →  ekranX = (v·r) / (v·f) / (tan(fov/2)·enBoy),  ekranY = (v·u) / (v·f) / tan(fov/2).
 * Nokta kameranın arkasındaysa (v·f ≤ 0) null.
 */
export function ekranKoordinati(poz: Poz, p: Vektor, fovDerece: number, enBoy: number): { x: number; y: number } | null {
  const f = birim(cikar(poz.hedef, poz.konum));
  const r = birim(capraz3(f, { x: 0, y: 1, z: 0 }));
  const u = capraz3(r, f);
  const v = cikar(p, poz.konum);
  const derin = nokta3(v, f);
  if (derin <= 1e-9) return null;
  const t = Math.tan(((fovDerece / 2) * Math.PI) / 180);
  return { x: nokta3(v, r) / derin / (t * enBoy), y: nokta3(v, u) / derin / t };
}

/**
 * Kuş bakışı pozu: sınır kutusunun (x0..x1, z0..z1; y = 0) tamamı kadraja sığar.
 * Bakış yönü dikeyden kusEgim kadar +z'ye eğik: konum = merkez + D·(0, cos α, −sin α).
 * D ikili aramayla: her köşe |x|, |y| ≤ 1 − pay olacak en küçük D.
 */
export function kusPozu(sinir: { x0: number; x1: number; z0: number; z1: number }, enBoy: number, b: BakisAyari = BAKIS): Poz {
  const merkez: Vektor = { x: (sinir.x0 + sinir.x1) / 2, y: 0, z: (sinir.z0 + sinir.z1) / 2 };
  const a = (b.kusEgim * Math.PI) / 180;
  const poz = (D: number): Poz => ({ konum: { x: merkez.x, y: D * Math.cos(a), z: merkez.z - D * Math.sin(a) }, hedef: merkez });
  const koseler: Vektor[] = [
    { x: sinir.x0, y: 0, z: sinir.z0 },
    { x: sinir.x1, y: 0, z: sinir.z0 },
    { x: sinir.x0, y: 0, z: sinir.z1 },
    { x: sinir.x1, y: 0, z: sinir.z1 },
  ];
  const sigar = (D: number) =>
    koseler.every((k) => {
      const e = ekranKoordinati(poz(D), k, b.fov, enBoy);
      return e !== null && Math.abs(e.x) <= 1 - b.kusPay && Math.abs(e.y) <= 1 - b.kusPay;
    });
  let alt = 1;
  let ust = 4000;
  for (let i = 0; i < 60; i++) {
    const orta = (alt + ust) / 2;
    if (sigar(orta)) ust = orta;
    else alt = orta;
  }
  return poz(ust);
}

/** Yumuşak geçiş eğrisi (ease-in-out): t ∈ [0,1] → 3t² − 2t³ (başta ve sonda hız 0). */
export function yumusak(t: number): number {
  const u = Math.min(1, Math.max(0, t));
  return u * u * (3 - 2 * u);
}

/** İki poz arasında doğrusal karışım (konum ve hedef ayrı ayrı), k ∈ [0,1]. */
export function karistir(a: Poz, b: Poz, k: number): Poz {
  const l = (p: Vektor, q: Vektor): Vektor => ({ x: p.x + (q.x - p.x) * k, y: p.y + (q.y - p.y) * k, z: p.z + (q.z - p.z) * k });
  return { konum: l(a.konum, b.konum), hedef: l(a.hedef, b.hedef) };
}
