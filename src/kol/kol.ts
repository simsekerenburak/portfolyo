// Robot kol katmanı (CLAUDE.md §4.4, §5; M3: prototip-pcb.html → kol()). Ekranın üstündeki tavan rayına asılı
// kartezyen gantry + iki bağlantılı kol, 2D canvas'a çizilir (3D sahnenin üstünde, pointer-events: none).
// Her eksen kritik sönümlü yayla hedefe gider (src/hareket/yay.ts): kol imlece yapışmaz, motor gibi gecikmeli gelir.
// Ters kinematik src/kol/kinematik.ts, taşıma evreleri src/kol/durum.ts (ikisi de saf ve testli).
import { yay } from '../hareket/yay';
import { ilerle, kolDurumu, tasimaHedefi, type KolDurumu, type Tasima } from './durum';
import { gantryHedefi, ik2, kolOlculeri, type IkSonucu } from './kinematik';

const RENK = {
  ray: '#2A4A3A',
  rayIsik: '#3D6650',
  tasiyici: '#3D6650',
  direk: '#2F5442',
  link1: '#FF7A1A',
  link2: '#F09A55',
  eklem: '#F4EBDD',
  kontur: '#2A1404',
  parmak: '#F4EBDD',
  cipGovde: '#1A1F1A',
  cipBacak: '#C9BFA8',
  muh: '#9FD86A',
  muhSoluk: 'rgba(159, 216, 106, 0.35)',
} as const;

/** Yaylı eksen: konum ve hız */
interface Eksen {
  x: number;
  v: number;
}

export interface KolGirdisi {
  W: number;
  H: number;
  simdi: number;
  /** imleç (ekran pikseli) ve son hareket zamanı (ms) */
  imlec: { x: number; y: number };
  sonHareket: number;
  /** açılış sürüyor mu ve açılışın zamanı (sn) */
  acilis: { surer: boolean; t: number };
  /** rehber açıksa kolun göstereceği nokta */
  rehberHedefi: { x: number; y: number } | null;
  tasima: Tasima | null;
  /** öğe çipinin ekrandaki yeri */
  cipEkran: (bi: number, i: number) => { x: number; y: number };
  muhendis: boolean;
}

export interface KolCiktisi {
  tasima: Tasima | null;
  kartAcildi: boolean;
  /** tutucunun ucu: kart bunun altına konur */
  uc: { x: number; y: number };
  durum: KolDurumu;
  ik: IkSonucu;
  tasiyiciX: number;
  direkY: number;
  hedef: { x: number; y: number };
}

export class Kol {
  private tasiyici: Eksen = { x: 0, v: 0 };
  private direk: Eksen = { x: 10, v: 0 };
  private ucX: Eksen = { x: 0, v: 0 };
  private ucY: Eksen = { x: 40, v: 0 };
  private kavrama: Eksen = { x: 1, v: 0 };
  private gorunurluk = 0;
  /** tavan rayının yüksekliği (piksel). Masaüstünde 34; telefonda üst çubuğun altına iner (kur.ts ayarlar). */
  rayY = 34;
  /** imleci izlerken hafif saydam (CLAUDE.md açık karar 1: içeriğin üstünden geçerken 0,85) */
  private saydamlik = 1;
  private baglam: CanvasRenderingContext2D;

  constructor(private tuval: HTMLCanvasElement) {
    this.baglam = tuval.getContext('2d')!;
  }

  /** Ekran boyutu değişince (dpr dahil) */
  boyut(W: number, H: number, dpr: number): void {
    this.tuval.width = Math.round(W * dpr);
    this.tuval.height = Math.round(H * dpr);
    this.baglam.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (this.tasiyici.x === 0) {
      this.tasiyici.x = W / 2;
      this.ucX.x = W / 2;
    }
  }

  /** Açılış atlanınca / hareket azaltmada kol hemen görünür */
  hemenGoster(): void {
    this.gorunurluk = 1;
  }

  kare(dt: number, g: KolGirdisi): KolCiktisi {
    const { W, H, simdi } = g;
    const { L1, L2 } = kolOlculeri(W, H);
    const RY = this.rayY;
    let gx = g.imlec.x;
    let gy = Math.max(RY + 40, g.imlec.y);
    let acik = 1;
    let tasima = g.tasima;
    let kartAcildi = false;
    const bosta = !tasima && simdi - g.sonHareket > 1300;
    const nefes = Math.sin(simdi / 900);
    const uc = { x: this.ucX.x, y: this.ucY.x };

    if (g.acilis.surer) {
      gx = W * 0.5;
      gy = RY + (L1 + L2) * 0.6 * Math.min(1, Math.max(0, g.acilis.t - 1.6)) + 30;
    } else if (tasima) {
      const cip = g.cipEkran(tasima.bi, tasima.i);
      const merkez = { x: W / 2, y: H * 0.38 };
      const sonuc = ilerle(tasima, uc, cip, merkez);
      tasima = sonuc.tasima;
      kartAcildi = sonuc.kartAcildi;
      if (tasima) {
        // taşıma komşu öğeye geçmiş olabilir: hedef çip her zaman güncel taşımanınki
        const h = tasimaHedefi(tasima, g.cipEkran(tasima.bi, tasima.i), merkez);
        gx = h.x;
        gy = h.y;
        acik = h.acik;
      }
    } else if (g.rehberHedefi) {
      gx = g.rehberHedefi.x;
      gy = Math.max(RY + 60, g.rehberHedefi.y - 40);
    } else if (bosta) {
      // Dinlenme (Burak, 2026-12-03: tabelaların ve panonun önüne düşmesin): taşıyıcı yerinde kalır, direk kısalır,
      // kol yukarı, rayın içine katlanır. IK'da dirsek açısı θ1 = yön + δ (δ ≈ 17,6°, iyice katlanmış kolda);
      // dirsek tam yukarı (θ1 = −90°) baksın diye uç, tabandan −107,6° yönünde 22 px öteye hedeflenir.
      const d = 22;
      const yon = (-107.6 * Math.PI) / 180;
      gx = this.tasiyici.x + Math.cos(yon) * d;
      gy = RY + 6 + Math.sin(yon) * d;
      acik = 0.35;
    }

    const gh = gantryHedefi(gx, gy, W, H, L1, L2, RY);
    const direkHedef = g.acilis.surer ? 10 : bosta ? 6 + nefes * 2 : gh.direk;
    const tasiyiciHedef = bosta ? this.tasiyici.x : gh.tasiyici;
    [this.tasiyici.x, this.tasiyici.v] = yay(this.tasiyici.x, this.tasiyici.v, tasiyiciHedef, 18, dt);
    [this.direk.x, this.direk.v] = yay(this.direk.x, this.direk.v, direkHedef, 30, dt);
    [this.ucX.x, this.ucX.v] = yay(this.ucX.x, this.ucX.v, gx, 70, dt);
    [this.ucY.x, this.ucY.v] = yay(this.ucY.x, this.ucY.v, gy, 70, dt);
    [this.kavrama.x, this.kavrama.v] = yay(this.kavrama.x, this.kavrama.v, acik, 40, dt);
    this.gorunurluk = Math.min(1, this.gorunurluk + dt * (!g.acilis.surer || g.acilis.t > 1.4 ? 1.5 : 0));
    const takip = !tasima && !g.acilis.surer && !g.rehberHedefi;
    this.saydamlik += ((takip ? 0.85 : 1) - this.saydamlik) * Math.min(1, dt * 6);

    const bx = this.tasiyici.x;
    const by = RY + this.direk.x;
    const k = ik2(bx, by, this.ucX.x, this.ucY.x, L1, L2);
    this.ciz(W, H, RY, bx, by, k, L1, L2, { x: gx, y: gy }, g.muhendis, tasima);
    return {
      tasima,
      kartAcildi,
      uc: { x: k.fx, y: k.fy },
      durum: kolDurumu({ acilis: g.acilis.surer, tanitim: g.rehberHedefi !== null, tasima, bosta }),
      ik: k,
      tasiyiciX: bx,
      direkY: by,
      hedef: { x: gx, y: gy },
    };
  }

  private ciz(W: number, H: number, RY: number, bx: number, by: number, k: IkSonucu, L1: number, L2: number, hedef: { x: number; y: number }, muhendis: boolean, tasima: Tasima | null) {
    const c = this.baglam;
    c.clearRect(0, 0, W, H);
    c.globalAlpha = this.gorunurluk * this.saydamlik;
    // Rayın üstü çizilmez: kol katlanınca rayın içine girer; telefonda üst çubuğun üstüne binmez
    c.save();
    c.beginPath();
    c.rect(0, RY - 18, W, H);
    c.clip();
    // Tavan rayı
    c.fillStyle = RENK.ray;
    c.fillRect(0, RY - 12, W, 14);
    c.fillStyle = RENK.rayIsik;
    c.fillRect(0, RY, W, 4);
    // Mühendis modu: erişim yayı (r = L1 + L2), hedef artısı, θ1/θ2 yayları
    if (muhendis) {
      c.save();
      c.setLineDash([6, 8]);
      c.strokeStyle = RENK.muhSoluk;
      c.lineWidth = 1.5;
      c.beginPath();
      c.arc(bx, by, L1 + L2, 0, Math.PI);
      c.stroke();
      c.setLineDash([]);
      c.strokeStyle = RENK.muh;
      c.beginPath();
      c.moveTo(hedef.x - 10, hedef.y);
      c.lineTo(hedef.x + 10, hedef.y);
      c.moveTo(hedef.x, hedef.y - 10);
      c.lineTo(hedef.x, hedef.y + 10);
      c.stroke();
      c.beginPath();
      c.arc(bx, by, 30, 0, k.t1, k.t1 < 0);
      c.stroke();
      c.beginPath();
      c.arc(k.ex, k.ey, 24, k.t1, k.t1 + k.t2, k.t2 < 0);
      c.stroke();
      c.fillStyle = RENK.muh;
      c.font = "12px 'JetBrains Mono', monospace";
      c.fillText(`θ1 ${((k.t1 * 180) / Math.PI).toFixed(1)}°`, bx + 34, by + 18);
      c.fillText(`θ2 ${((k.t2 * 180) / Math.PI).toFixed(1)}°`, k.ex + 28, k.ey + 4);
      c.restore();
    }
    // Taşıyıcı ve teleskopik direk
    c.fillStyle = RENK.tasiyici;
    c.fillRect(bx - 28, RY - 18, 56, 24);
    c.fillStyle = RENK.direk;
    c.fillRect(bx - 7, RY, 14, by - RY);
    // Bağlantılar
    c.lineCap = 'round';
    c.strokeStyle = RENK.link1;
    c.lineWidth = 15;
    c.beginPath();
    c.moveTo(bx, by);
    c.lineTo(k.ex, k.ey);
    c.stroke();
    c.strokeStyle = RENK.link2;
    c.lineWidth = 10;
    c.beginPath();
    c.moveTo(k.ex, k.ey);
    c.lineTo(k.fx, k.fy);
    c.stroke();
    for (const [x, y, r] of [
      [bx, by, 9],
      [k.ex, k.ey, 8],
      [k.fx, k.fy, 6],
    ] as const) {
      c.fillStyle = RENK.eklem;
      c.strokeStyle = RENK.kontur;
      c.lineWidth = 2;
      c.beginPath();
      c.arc(x, y, r, 0, 7);
      c.fill();
      c.stroke();
    }
    // Tutucunun iki parmağı (açıklık 0..1)
    const o = 6 + this.kavrama.x * 10;
    c.strokeStyle = RENK.parmak;
    c.lineWidth = 4;
    for (const d of [-o, o]) {
      c.beginPath();
      c.moveTo(k.fx + d, k.fy);
      c.lineTo(k.fx + d, k.fy + 18);
      c.stroke();
    }
    // Taşınan çip (kaldırırken ve geri götürürken)
    if (tasima && (tasima.evre === 'kaldir' || tasima.evre === 'don')) {
      c.fillStyle = RENK.cipGovde;
      c.fillRect(k.fx - 16, k.fy + 16, 32, 22);
      c.fillStyle = RENK.cipBacak;
      for (let i = 0; i < 4; i++) c.fillRect(k.fx - 14 + i * 8, k.fy + 38, 3, 4);
    }
    c.restore();
    c.globalAlpha = 1;
  }
}
