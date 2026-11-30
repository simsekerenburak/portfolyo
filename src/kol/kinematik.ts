// Robot kolun kinematiği (CLAUDE.md §5.1–5.2). Saf: DOM yok (tests/kinematik.test.ts).
// Koordinatlar ekran pikseli: x sağa, y AŞAĞI. Açılar radyan, +x ekseninden saat yönünde (y aşağı olduğu için).
//
// Ters kinematik (IK) nedir? İleri kinematik "eklem açıları → ucun yeri"ni hesaplar. Ters kinematik tersini:
// "ucun gitmesini istediğimiz yer → eklem açıları". İki bağlantılı (L1, L2) düzlemsel kolda kapalı bir çözüm var:
// taban–hedef uzaklığı d olan üçgende kosinüs teoremi dirsek açısını verir:
//   d² = L1² + L2² + 2·L1·L2·cos θ2   →   cos θ2 = (d² − L1² − L2²) / (2·L1·L2)
// θ2'nin iki çözümü (±) iki dirsek duruşudur ("dirsek yukarı" / "dirsek aşağı"). Omuz açısı:
//   θ1 = atan2(dy, dx) − atan2(L2·sin θ2, L1 + L2·cos θ2)

const kirp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

export interface IkSonucu {
  /** omuz ve dirsek açıları (radyan) */
  t1: number;
  t2: number;
  /** dirsek ve uç noktası */
  ex: number;
  ey: number;
  fx: number;
  fy: number;
  /** hedef erişim alanının içinde miydi (d ≤ L1 + L2) */
  ulasildi: boolean;
  /** tabanla hedef arası gerçek uzaklık */
  d0: number;
}

/**
 * Taban (bx, by)'den hedef (tx, ty)'ye iki bağlantılı IK.
 * yon = −1: θ2 < 0 (sitenin kolu, prototipte "dirsek yukarı"); yon = +1: θ2 > 0.
 * d erişim aralığına sıkıştırılır: |L1 − L2| + 1 ≤ d ≤ L1 + L2 − 0,5. Erişim dışındaki hedefte kol hedefe doğru
 * tam uzanır; tabana çok yakın hedefte katlanır. Hiçbir girdide NaN üretmez (acos'un girdisi [−1, 1]'e kırpılır).
 */
export function ik2(bx: number, by: number, tx: number, ty: number, L1: number, L2: number, yon: 1 | -1 = -1): IkSonucu {
  let dx = tx - bx;
  let dy = ty - by;
  const d0 = Math.hypot(dx, dy);
  const guvenli = d0 || 1;
  if (d0 === 0) dx = 1; // hedef tam tabanda: herhangi bir yön seç
  const d = kirp(guvenli, Math.abs(L1 - L2) + 1, L1 + L2 - 0.5);
  dx *= d / (d0 || 1);
  dy *= d / (d0 || 1);
  const c2 = kirp((d * d - L1 * L1 - L2 * L2) / (2 * L1 * L2), -1, 1);
  const t2 = yon * Math.acos(c2);
  const t1 = Math.atan2(dy, dx) - Math.atan2(L2 * Math.sin(t2), L1 + L2 * Math.cos(t2));
  const ex = bx + L1 * Math.cos(t1);
  const ey = by + L1 * Math.sin(t1);
  return { t1, t2, ex, ey, fx: ex + L2 * Math.cos(t1 + t2), fy: ey + L2 * Math.sin(t1 + t2), ulasildi: d0 <= L1 + L2, d0 };
}

/** İleri kinematik: açılardan uç noktası (ik2'nin sınaması için). */
export function ileri(bx: number, by: number, t1: number, t2: number, L1: number, L2: number): { x: number; y: number } {
  return { x: bx + L1 * Math.cos(t1) + L2 * Math.cos(t1 + t2), y: by + L1 * Math.sin(t1) + L2 * Math.sin(t1 + t2) };
}

/** Gantry ölçüleri ekran boyutundan (prototip): L1 = 0,2·kısa kenar, L2 = 0,18·kısa kenar, ray y = 34. */
export function kolOlculeri(W: number, H: number) {
  const k = Math.min(W, H);
  return { L1: k * 0.2, L2: k * 0.18, rayY: 34 };
}

/**
 * Fazlalığın çözümü (§5.1): 4 serbestlik derecesi (taşıyıcı x, direk boyu, θ1, θ2), hedef 2 boyutlu.
 *   taşıyıcı hedefi:  x* = clamp(hedef.x − 0,5·L1, 40, W − 40)  (kol hep hafif açılı dursun, tekil duruşa girmesin)
 *   direk hedefi:     z* = clamp(hedef.y − rayY − 0,8·(L1 + L2), 20, 0,5·H)  (kolu rahat mesafede tutar)
 * Kalan iki eklem ik2 ile çözülür.
 */
export function gantryHedefi(gx: number, gy: number, W: number, H: number, L1: number, L2: number, rayY: number) {
  return {
    tasiyici: kirp(gx - L1 * 0.5, 40, Math.max(40, W - 40)),
    direk: kirp(gy - rayY - (L1 + L2) * 0.8, 20, Math.max(20, H * 0.5)),
  };
}
