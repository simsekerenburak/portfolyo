// Robot Kol deneme alanı ("Kolu sen yönet", prototip-pcb.html → demo). Bitirme projesindeki uç değiştirebilen kolun
// basit ikizi: fare ya da parmakla bir hedef gösterilir, kol ters kinematikle (src/kol/kinematik.ts) oraya uzanır.
//   Tutucu ucu: kutuları tutup taşı · Kalem ucu: basılı tutarak çiz · Dirsek yukarı / aşağı (IK'nın iki çözümü) ·
//   L1 / L2 kaydırıcıları (bağlantı boyları) · Temizle · Esc ya da Kapat.
// Açıkken 3D döngüsü durur (kur.ts): ekran kartı bu alana ayrılır.
import { yay } from '../hareket/yay';
import { ik2 } from './kinematik';

export interface DemoMetinleri {
  omuz: string;
  dirsekAci: string;
  mesafe: string;
  erisim: string;
  evet: string;
  sinirDisi: string;
  ucAdi: string;
  tutucu: string;
  kalem: string;
}

const RENK = {
  zemin: '#0B1F17',
  izgara: 'rgba(31, 78, 57, 0.5)',
  sinir: 'rgba(159, 216, 106, 0.35)',
  iz: '#FF7A1A',
  kutular: ['#FF7A1A', '#9FD86A', '#F4EBDD'],
  kutuCizgi: '#0B1F17',
  taban: '#2A4A3A',
  tabanUst: '#3D6650',
  link1: '#FF7A1A',
  link2: '#F09A55',
  eklem: '#F4EBDD',
  kontur: '#2A1404',
  hedef: '#9FD86A',
} as const;

interface Kutu {
  x: number;
  y: number;
  renk: string;
}

export function demoKur(kok: HTMLElement, m: DemoMetinleri, kapandi: () => void) {
  const tuval = kok.querySelector<HTMLCanvasElement>('[data-demo-tuval]')!;
  const bilgi = kok.querySelector<HTMLElement>('[data-demo-bilgi]')!;
  const c = tuval.getContext('2d')!;
  const L1g = kok.querySelector<HTMLInputElement>('[data-demo-l1]')!;
  const L2g = kok.querySelector<HTMLInputElement>('[data-demo-l2]')!;
  const d = {
    uc: 'tutucu' as 'tutucu' | 'kalem',
    dirsek: -1 as 1 | -1,
    L1: 180,
    L2: 160,
    hx: 0,
    hy: 0,
    tx: { x: 0, v: 0 },
    ty: { x: 0, v: 0 },
    fx: 0,
    fy: 0,
    basili: false,
    iz: [] as ([number, number] | null)[],
    kutular: [] as Kutu[],
    tutulan: null as Kutu | null,
    acik: false,
    W: 0,
    H: 0,
    onceki: 0,
  };

  const boyut = () => {
    const r = tuval.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    d.W = r.width;
    d.H = r.height;
    tuval.width = Math.round(r.width * dpr);
    tuval.height = Math.round(r.height * dpr);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  const konum = (e: PointerEvent): [number, number] => {
    const r = tuval.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  const segmentler = (sec: string, al: (b: HTMLButtonElement) => void) => {
    const dugmeler = [...kok.querySelectorAll<HTMLButtonElement>(`[data-seg="${sec}"] button`)];
    for (const b of dugmeler) {
      b.addEventListener('click', () => {
        al(b);
        for (const x of dugmeler) x.setAttribute('aria-pressed', String(x === b));
      });
    }
  };
  segmentler('uc', (b) => {
    d.uc = b.dataset.v === 'kalem' ? 'kalem' : 'tutucu';
    d.tutulan = null;
  });
  segmentler('dirsek', (b) => (d.dirsek = b.dataset.v === '1' ? 1 : -1));
  L1g.addEventListener('input', () => (d.L1 = Number(L1g.value)));
  L2g.addEventListener('input', () => (d.L2 = Number(L2g.value)));
  kok.querySelector('[data-demo-temizle]')!.addEventListener('click', () => (d.iz = []));
  kok.querySelector('[data-demo-kapat]')!.addEventListener('click', () => kapat());

  tuval.addEventListener('pointerdown', (e) => {
    tuval.setPointerCapture(e.pointerId);
    [d.hx, d.hy] = konum(e);
    d.basili = true;
    if (d.uc === 'tutucu') d.tutulan = d.kutular.find((b) => Math.hypot(b.x - d.fx, b.y - (d.fy + 22)) < 45) ?? null;
    else d.iz.push(null);
  });
  tuval.addEventListener('pointermove', (e) => ([d.hx, d.hy] = konum(e)));
  tuval.addEventListener('pointerup', () => {
    d.basili = false;
    if (d.tutulan) {
      d.tutulan.y = d.H - 70;
      d.tutulan = null;
    }
  });
  const yenidenBoyut = () => d.acik && boyut();
  window.addEventListener('resize', yenidenBoyut);
  const tus = (e: KeyboardEvent) => {
    if (d.acik && e.key === 'Escape') {
      e.preventDefault();
      kapat();
    }
  };
  window.addEventListener('keydown', tus);

  const derece = (x: number) => ((x * 180) / Math.PI).toFixed(1).padStart(7);
  const dongu = (simdi: number) => {
    if (!d.acik) return;
    const dt = d.onceki ? Math.min(0.033, (simdi - d.onceki) / 1000) : 0;
    d.onceki = simdi;
    const { W, H } = d;
    const bx = W * 0.5;
    const by = H - 24;
    [d.tx.x, d.tx.v] = yay(d.tx.x, d.tx.v, d.hx, 60, dt);
    [d.ty.x, d.ty.v] = yay(d.ty.x, d.ty.v, d.hy, 60, dt);
    const k = ik2(bx, by, d.tx.x, d.ty.x, d.L1, d.L2, d.dirsek);
    d.fx = k.fx;
    d.fy = k.fy;
    if (d.tutulan) {
      d.tutulan.x = k.fx;
      d.tutulan.y = k.fy + 22;
    }
    if (d.uc === 'kalem' && d.basili) {
      const son = d.iz.at(-1);
      if (!son || Math.hypot(son[0] - k.fx, son[1] - k.fy) > 2) d.iz.push([k.fx, k.fy]);
    }
    c.fillStyle = RENK.zemin;
    c.fillRect(0, 0, W, H);
    c.strokeStyle = RENK.izgara;
    c.lineWidth = 1;
    c.beginPath();
    for (let x = 0; x < W; x += 28) c.moveTo(x, 0), c.lineTo(x, H);
    for (let y = 0; y < H; y += 28) c.moveTo(0, y), c.lineTo(W, y);
    c.stroke();
    // erişim sınırları: dış (L1 + L2) ve iç (|L1 − L2|)
    c.setLineDash([6, 8]);
    c.strokeStyle = RENK.sinir;
    c.beginPath();
    c.arc(bx, by, d.L1 + d.L2, Math.PI, 0);
    c.stroke();
    c.beginPath();
    c.arc(bx, by, Math.abs(d.L1 - d.L2), Math.PI, 0);
    c.stroke();
    c.setLineDash([]);
    // kalem izi
    c.strokeStyle = RENK.iz;
    c.lineWidth = 3;
    c.lineJoin = 'round';
    c.beginPath();
    let ilk = true;
    for (const p of d.iz) {
      if (!p) {
        ilk = true;
        continue;
      }
      if (ilk) c.moveTo(p[0], p[1]);
      else c.lineTo(p[0], p[1]);
      ilk = false;
    }
    c.stroke();
    for (const b of d.kutular) {
      c.fillStyle = b.renk;
      c.fillRect(b.x - 18, b.y - 18, 36, 36);
      c.strokeStyle = RENK.kutuCizgi;
      c.lineWidth = 2;
      c.strokeRect(b.x - 18, b.y - 18, 36, 36);
    }
    c.fillStyle = RENK.taban;
    c.fillRect(bx - 60, by, 120, 24);
    c.fillStyle = RENK.tabanUst;
    c.fillRect(bx - 34, by - 14, 68, 16);
    c.lineCap = 'round';
    c.strokeStyle = RENK.link1;
    c.lineWidth = 18;
    c.beginPath();
    c.moveTo(bx, by);
    c.lineTo(k.ex, k.ey);
    c.stroke();
    c.strokeStyle = RENK.link2;
    c.lineWidth = 12;
    c.beginPath();
    c.moveTo(k.ex, k.ey);
    c.lineTo(k.fx, k.fy);
    c.stroke();
    for (const [x, y, r] of [
      [bx, by, 11],
      [k.ex, k.ey, 9],
      [k.fx, k.fy, 7],
    ] as const) {
      c.fillStyle = RENK.eklem;
      c.strokeStyle = RENK.kontur;
      c.lineWidth = 2;
      c.beginPath();
      c.arc(x, y, r, 0, 7);
      c.fill();
      c.stroke();
    }
    const aci = Math.atan2(k.fy - k.ey, k.fx - k.ex);
    c.strokeStyle = RENK.eklem;
    if (d.uc === 'kalem') {
      c.lineWidth = 6;
      c.beginPath();
      c.moveTo(k.fx, k.fy);
      c.lineTo(k.fx + Math.cos(aci) * 16, k.fy + Math.sin(aci) * 16);
      c.stroke();
    } else {
      const o = d.tutulan ? 8 : 14;
      c.lineWidth = 5;
      for (const dd of [-o, o]) {
        c.beginPath();
        c.moveTo(k.fx + dd, k.fy);
        c.lineTo(k.fx + dd, k.fy + 18);
        c.stroke();
      }
    }
    c.strokeStyle = RENK.hedef;
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(d.hx - 9, d.hy);
    c.lineTo(d.hx + 9, d.hy);
    c.moveTo(d.hx, d.hy - 9);
    c.lineTo(d.hx, d.hy + 9);
    c.stroke();
    bilgi.textContent = `${m.omuz.padEnd(10)}${derece(k.t1)}°\n${m.dirsekAci.padEnd(10)}${derece(k.t2)}°\n${m.mesafe.padEnd(10)}${k.d0.toFixed(0).padStart(7)} px\n${m.erisim.padEnd(10)}${(k.ulasildi ? m.evet : m.sinirDisi).padStart(7)}\n${m.ucAdi.padEnd(10)}${(d.uc === 'kalem' ? m.kalem : m.tutucu).padStart(7)}`;
    requestAnimationFrame(dongu);
  };

  const kapat = () => {
    if (!d.acik) return;
    d.acik = false;
    kok.hidden = true;
    kapandi();
  };

  return {
    get acik() {
      return d.acik;
    },
    ac() {
      kok.hidden = false;
      d.acik = true;
      d.onceki = 0;
      boyut();
      const s = Math.min(d.W * 1.25, d.H);
      d.L1 = Math.round(s * 0.28);
      d.L2 = Math.round(s * 0.25);
      L1g.value = String(d.L1);
      L2g.value = String(d.L2);
      d.hx = d.tx.x = d.W * 0.6;
      d.hy = d.ty.x = d.H * 0.5;
      d.iz = [];
      d.kutular = [0, 1, 2].map((i) => ({ x: d.W * 0.5 + (i - 1) * 90, y: d.H - 70, renk: RENK.kutular[i]! }));
      kok.querySelector<HTMLButtonElement>('[data-demo-kapat]')?.focus();
      requestAnimationFrame(dongu);
    },
    kapat,
    yokEt() {
      d.acik = false;
      window.removeEventListener('resize', yenidenBoyut);
      window.removeEventListener('keydown', tus);
    },
  };
}
