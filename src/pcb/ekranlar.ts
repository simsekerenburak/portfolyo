// Proje çiplerinin canlı mini ekranları (prototip-pcb.html → ANIM). Aynı çizimler iki yerde kullanılır:
// 3D'de çipin üstündeki ekranın canvas dokusu, şema görünümünde proje kartının üstündeki <canvas>.
// Yalnızca CanvasRenderingContext2D'ye çizer; Three.js ve DOM yok. Renkler "mavi yok" kuralına uyar (renk testi
// bu dosyadaki bütün renk değişmezlerini tarar).
//
// Her çizim (c, w, h, s): c bağlam, w × h çizim alanı (piksel), s saniye cinsinden zaman.
import type { EkranTuru } from '../icerik/sema';
import { ik2 } from '../kol/kinematik';

export const EKRAN_RENK = {
  zemin: '#0B1410',
  cerceve: '#2E6A50',
  yay: '#2F5A44',
  yildizSoluk: '#4E6F5C',
  sari: '#FFD166',
  krem: '#F4EBDD',
  turuncu: '#FF7A1A',
  turuncuAcik: '#FF9A4A',
  turuncuKoyu: '#2A1404',
  lcdZemin: '#22381F',
  yesil: '#9FD86A',
  yesilKoyu: '#6FBF4A',
  satir: '#1C3A2B',
  satir2: '#2F5A44',
  soluk: '#C9D6C4',
  gri: '#8FA898',
  saksi: '#8A5A2E',
  balonYazi: '#2A2418',
  turuncuSis: 'rgba(255, 122, 26, 0.08)',
} as const;

const R = EKRAN_RENK;
type Ciz = (c: CanvasRenderingContext2D, w: number, h: number, s: number) => void;

const MENU = ['Burger', 'Dürüm', 'Patates', 'Ayran', 'Tatlı'];
const ISIMLER = ['TR631 · Ali K.', 'TR704 · Ece D.', 'TR712 · Can Y.', 'TR718 · Su A.', 'TR720 · Efe T.', 'TR733 · Nur S.'];
const BITKI_SOZ = {
  tr: ['Biraz su lütfen!', 'Güneş bugün harika', 'Şarkı önerim hazır', 'Toprağım nemli, mutluyum'],
  en: ['Some water, please!', 'Lovely sun today', 'Song pick is ready', 'Moist soil, happy me'],
};
let dil: 'tr' | 'en' = 'tr';
/** Bitki ekranındaki balon yazısının dili. */
export function ekranDili(d: string): void {
  dil = d === 'en' ? 'en' : 'tr';
}

export const EKRAN_CIZIMLERI: Record<EkranTuru, Ciz> = {
  /** teleskop: gökyüzü yayı boyunca yıldızı izleyen tüp */
  yildiz(c, w, h, s) {
    c.strokeStyle = R.yay;
    c.lineWidth = 3;
    c.beginPath();
    c.arc(w / 2, h - 10, h * 0.75, Math.PI, 0);
    c.stroke();
    const a = Math.PI + ((s * 0.18) % 1) * Math.PI;
    const sx = w / 2 + Math.cos(a) * h * 0.7;
    const sy = h - 10 + Math.sin(a) * h * 0.7;
    c.fillStyle = R.yildizSoluk;
    for (let i = 0; i < 14; i++) c.fillRect((i * 73) % w, (i * 41) % Math.max(1, h - 40), 3, 3);
    c.fillStyle = R.sari;
    c.beginPath();
    c.arc(sx, sy, 8, 0, 7);
    c.fill();
    c.strokeStyle = R.krem;
    c.lineWidth = 12;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(w / 2, h - 14);
    c.lineTo(w / 2 + Math.cos(a) * h * 0.42, h - 14 + Math.sin(a) * h * 0.42);
    c.stroke();
  },
  /** ses dalgası (sesli komut) */
  ses(c, w, h, s) {
    c.fillStyle = R.turuncu;
    const n = 22;
    const bw = w / n;
    for (let k = 0; k < n; k++) {
      const hh = 10 + Math.abs(Math.sin(s * 6 + k * 0.7) * Math.sin(s * 2.3 + k)) * (h - 30);
      c.fillRect(k * bw + 3, h / 2 - hh / 2, bw - 6, hh);
    }
  },
  /** LCD'de yanıp sönen saat ve titreşen buzzer */
  lcd(c, w, h, s) {
    c.fillStyle = R.lcdZemin;
    c.fillRect(20, 24, w * 0.6, h - 48);
    const yanik = Math.floor(s * 2) % 2 === 1;
    c.fillStyle = R.yesil;
    c.font = `600 ${Math.round(h * 0.29)}px 'JetBrains Mono', monospace`;
    if (yanik) c.fillText('08:00', 34, h / 2 + h * 0.1);
    const v = yanik ? Math.sin(s * 60) * 4 : 0;
    c.strokeStyle = R.turuncu;
    c.lineWidth = 6;
    c.beginPath();
    c.arc(w * 0.82 + v, h / 2, 26, 0, 7);
    c.stroke();
    c.beginPath();
    c.arc(w * 0.82 + v, h / 2, 10, 0, 7);
    c.stroke();
  },
  /** iki bağlantılı kol kutuyu sağa sola taşır (sitenin kolunun aynı IK'sı) */
  kol(c, w, h, s) {
    const p = (Math.sin(s * 1.2) + 1) / 2;
    const k = ik2(w / 2, 10, 60 + p * (w - 120), h - 34, h * 0.45, h * 0.42);
    c.strokeStyle = R.turuncu;
    c.lineWidth = 14;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(w / 2, 10);
    c.lineTo(k.ex, k.ey);
    c.lineTo(k.fx, k.fy);
    c.stroke();
    c.fillStyle = R.krem;
    c.fillRect(k.fx - 20, k.fy + 6, 40, 26);
  },
  /** menü listesi, sepet ve sesli komut dalgası (MAMA) */
  menu(c, w, h, s) {
    const sec = Math.floor(s * 0.8) % 5;
    c.font = "500 24px 'Inter', sans-serif";
    c.textAlign = 'left';
    for (let k = 0; k < 5; k++) {
      const y = 8 + k * 38;
      c.fillStyle = k === sec ? R.turuncu : R.satir;
      c.fillRect(8, y, w * 0.62, 32);
      c.fillStyle = k === sec ? R.turuncuKoyu : R.soluk;
      c.fillText(MENU[k]!, 20, y + 23);
    }
    const sx = w * 0.74;
    const sy = h * 0.2;
    c.strokeStyle = R.krem;
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(sx, sy);
    c.lineTo(sx + 14, sy);
    c.lineTo(sx + 26, sy + 56);
    c.lineTo(sx + 74, sy + 56);
    c.lineTo(sx + 84, sy + 18);
    c.lineTo(sx + 20, sy + 18);
    c.stroke();
    c.fillStyle = R.krem;
    c.beginPath();
    c.arc(sx + 32, sy + 70, 7, 0, 7);
    c.arc(sx + 70, sy + 70, 7, 0, 7);
    c.fill();
    const n = 1 + (Math.floor(s * 0.8) % 9);
    c.fillStyle = R.turuncu;
    c.beginPath();
    c.arc(sx + 84, sy - 4, 18, 0, 7);
    c.fill();
    c.fillStyle = R.turuncuKoyu;
    c.font = "700 22px 'Inter Tight', sans-serif";
    c.textAlign = 'center';
    c.fillText(String(n), sx + 84, sy + 4);
    c.textAlign = 'left';
    c.fillStyle = R.yesil;
    for (let k = 0; k < 7; k++) {
      const hh = 6 + Math.abs(Math.sin(s * 7 + k)) * 26;
      c.fillRect(sx - 6 + k * 14, h - 30 - hh / 2, 8, hh);
    }
  },
  /** konuşan bitki: saksı, sallanan yapraklar, nem çubuğu, konuşma balonu (Green Whisper) */
  bitki(c, w, h, s) {
    const px = w * 0.24;
    const py = h - 14;
    c.fillStyle = R.saksi;
    c.beginPath();
    c.moveTo(px - 40, py - 52);
    c.lineTo(px + 40, py - 52);
    c.lineTo(px + 30, py);
    c.lineTo(px - 30, py);
    c.closePath();
    c.fill();
    const sal = Math.sin(s * 1.6) * 0.12;
    c.strokeStyle = R.yesilKoyu;
    c.lineWidth = 6;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(px, py - 52);
    c.quadraticCurveTo(px + 10 * sal * 8, py - 100, px + sal * 30, py - 130);
    c.stroke();
    c.fillStyle = R.yesil;
    const yapraklar: [number, number][] = [
      [-1, -90],
      [1, -108],
      [-1, -122],
    ];
    yapraklar.forEach(([d, y], k) => {
      c.save();
      c.translate(px + (sal * 20 * (k + 1)) / 3, py + y);
      c.rotate(d * 0.7 + sal);
      c.beginPath();
      c.ellipse(d * 18, 0, 20, 9, 0, 0, 7);
      c.fill();
      c.restore();
    });
    const nem = 0.35 + (0.3 * (Math.sin(s * 0.5) + 1)) / 2;
    c.fillStyle = R.satir;
    c.fillRect(w * 0.42, h - 40, w * 0.5, 14);
    c.fillStyle = R.yesil;
    c.fillRect(w * 0.42, h - 40, w * 0.5 * nem, 14);
    c.fillStyle = R.gri;
    c.font = "400 15px 'JetBrains Mono', monospace";
    c.fillText(`${dil === 'en' ? 'MOIST' : 'NEM'} %${Math.round(nem * 100)}`, w * 0.42, h - 48);
    const soz = BITKI_SOZ[dil][Math.floor(s / 2.2) % 4]!;
    const bx = w * 0.42;
    const by = 10;
    const bw = w * 0.55;
    const bh = 58;
    c.fillStyle = R.krem;
    c.beginPath();
    c.moveTo(bx + 12, by);
    c.arcTo(bx + bw, by, bx + bw, by + bh, 12);
    c.arcTo(bx + bw, by + bh, bx, by + bh, 12);
    c.lineTo(bx + 20, by + bh);
    c.lineTo(bx - 14, by + bh + 18);
    c.lineTo(bx + 6, by + bh - 2);
    c.arcTo(bx, by + bh, bx, by, 12);
    c.arcTo(bx, by, bx + bw, by, 12);
    c.fill();
    c.fillStyle = R.balonYazi;
    c.font = "600 21px 'Inter Tight', sans-serif";
    c.fillText(soz, bx + 14, by + 36, bw - 22);
  },
  /** sınıflandırma: noktalar ve kayan karar sınırı (Müşteri Ayrılma Tahmini) */
  grafik(c, w, h, s) {
    let r = 1234;
    const rn = () => (r = (r * 16807) % 2147483647) / 2147483647;
    const sinir = w * 0.5 + Math.sin(s * 0.8) * w * 0.08;
    c.strokeStyle = R.yay;
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(14, h - 12);
    c.lineTo(w - 8, h - 12);
    c.moveTo(14, h - 12);
    c.lineTo(14, 8);
    c.stroke();
    c.fillStyle = R.turuncuSis;
    c.fillRect(sinir, 8, w - 8 - sinir, h - 20);
    c.setLineDash([8, 6]);
    c.strokeStyle = R.turuncuAcik;
    c.beginPath();
    c.moveTo(sinir, 8);
    c.lineTo(sinir, h - 12);
    c.stroke();
    c.setLineDash([]);
    for (let i = 0; i < 34; i++) {
      const x = 20 + rn() * (w - 40);
      const y = 14 + rn() * (h - 34);
      const ayrilir = x > w * 0.5 + (rn() - 0.5) * 60;
      c.fillStyle = ayrilir ? R.turuncu : R.yesil;
      c.beginPath();
      c.arc(x, y, 6, 0, 7);
      c.fill();
    }
    c.fillStyle = R.gri;
    c.font = "400 15px 'JetBrains Mono', monospace";
    c.fillText(dil === 'en' ? 'stays' : 'kalır', 22, h - 18);
    c.fillText(dil === 'en' ? 'churns' : 'ayrılır', w - 74, h - 18);
  },
  /** kayan personel tablosu (İK Veritabanı) */
  tablo(c, w, _h, s) {
    c.font = "500 26px 'JetBrains Mono', monospace";
    const kay = (s * 30) % 40;
    for (let k = 0; k < 6; k++) {
      const y = 10 + k * 40 - kay;
      c.fillStyle = k % 2 ? R.satir2 : R.satir;
      c.fillRect(8, y, w - 16, 36);
      c.fillStyle = R.soluk;
      c.fillText(ISIMLER[(k + Math.floor(s * 0.75)) % 6]!, 20, y + 26);
    }
  },
};

/** Yuvarlak köşeli dikdörtgen yolu (yalnızca yol; doldurmak/çizmek çağırana kalır). */
export function yuvarlakYol(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

/** Ekranı koyu zemin + iç pay ile çizer (şemadaki kart ekranı): zemin temizlenir, çizim (10, 10)'dan başlar. */
export function ekranCiz(c: CanvasRenderingContext2D, tur: EkranTuru, w: number, h: number, s: number): void {
  c.clearRect(0, 0, w, h);
  c.save();
  c.translate(10, 10);
  EKRAN_CIZIMLERI[tur](c, w - 20, h - 20, s);
  c.restore();
}
