// Kaydırma döngüsü (CLAUDE.md §5.8, §2.2): girdi → hedef s → kamera yayla izler → kare çizilir.
// İsteğe bağlı çizim: kamera hareket etmiyorsa döngü durur (pil); yeni girdi gelince yeniden başlar.
// Girdinin mantığı saf modüllerde (kaydirma.ts, yay.ts, yol.ts); burası yalnızca DOM olaylarını onlara bağlar.
// M2: yalnızca ana hat (sapaklara giriş M3'te, kamera durum makinesiyle).
import type { Object3D, PerspectiveCamera } from 'three';
import { oturdu, SERTLIK, yay } from '../../hareket/yay';
import { egikPoz } from '../bakis';
import { panelOpakligi, panoYaziOpakligi } from '../hakkimda';
import {
  ataletAdim,
  dokunmaBasla,
  dokunmaHareket,
  dokunmaHizi,
  hedefIlerlet,
  KAYDIRMA,
  klavyeAdimi,
  tekerlekPikseli,
  type Dokunma,
} from '../kaydirma';
import { noktaAl, type Yol } from '../yol';


export interface DonguSecenekleri {
  kamera: PerspectiveCamera;
  yol: Yol;
  ciz: () => void;
  /** kamerayla birlikte z'de taşınan nesneler (ufuk silüetleri) */
  takipciler: Object3D[];
  /** Hakkımda paneli (HTML): kamera ilerledikçe söner */
  panel: HTMLElement | null;
  /** 3D Hakkımda panosunun yazısı: panel tamamen söndükten sonra belirir (hakkimda.ts; ikisi asla aynı anda değil) */
  panoYazisi?: (o: number) => void;
  /** kamera her yeni yere konduğunda: konum ve ileri yön (ışık kamerayı izler) */
  kameraDegisti?: (x: number, z: number, tx: number, tz: number) => void;
  /** kamera hareket ederken her karenin süresi (ms): kalite kademesi bunlara bakar */
  kareOlctu?: (ms: number) => void;
  /** kamera durunca (son kare çizildikten sonra) */
  durdu?: () => void;
  /** s değerinin yazıldığı öğe: data-s (durunca), data-hareket (hareket ederken); uçtan uca deneme okur */
  kok: HTMLElement;
}

export function donguKur(sec: DonguSecenekleri) {
  const { kamera, yol, ciz, takipciler, panel, kok } = sec;
  const L = yol.uzunluk;
  const hareketAzalt = window.matchMedia('(prefers-reduced-motion: reduce)');
  let s = 0;
  let v = 0;
  let hedef = 0;
  let atalet = 0;
  let dokunma: Dokunma | null = null;
  let calisiyor = false;
  let onceki = 0;
  let panelOpaklik = -1;
  let panoOpaklik = -1;
  /** Kare başına JS süresi (ms; mantık + çizim komutlarının hazırlanması, §2.2 bütçesi ≤ 4 ms). Durunca yazılır. */
  let jsToplam = 0;
  let jsEnCok = 0;
  let jsKare = 0;

  /** Kamerayı yolun s noktasına göre eğik konuma koyar (bakis.ts: 9 geride, 6,2 yukarıda, 12 ileriye bakar). */
  const kameraKoy = () => {
    const p = noktaAl(yol, s);
    const poz = egikPoz(p);
    kamera.position.set(poz.konum.x, poz.konum.y, poz.konum.z);
    kamera.lookAt(poz.hedef.x, poz.hedef.y, poz.hedef.z);
    for (const t of takipciler) t.position.z = p.z;
    sec.kameraDegisti?.(p.x, p.z, p.tx, p.tz);
    // Hakkımda: önce HTML panel söner, ancak sonra 3D panonun yazısı belirir (hakkimda.ts)
    const yo = panoYaziOpakligi(s);
    if (yo !== panoOpaklik) {
      panoOpaklik = yo;
      sec.panoYazisi?.(yo);
    }
    if (panel) {
      const o = panelOpakligi(s);
      if (o !== panelOpaklik) {
        panelOpaklik = o;
        panel.style.opacity = String(o);
        // Görünmeyen panelin linkleri Tab ile odaklanmasın, ekran okuyucu okumasın
        panel.inert = o < 0.05;
        panel.style.visibility = o === 0 ? 'hidden' : '';
      }
    }
  };

  const kare = (zaman: number) => {
    const t0 = performance.now();
    const dt = onceki ? (zaman - onceki) / 1000 : 1 / 60;
    if (onceki) sec.kareOlctu?.(zaman - onceki);
    onceki = zaman;
    if (atalet !== 0) {
      const a = ataletAdim(atalet, dt);
      atalet = a.v;
      hedef = hedefIlerlet(hedef, s, a.delta, L);
    }
    if (hareketAzalt.matches) {
      // Hareket azaltma + "3D'yi yine de aç": animasyon yok, kamera hedefe anında konur (§3.2)
      s = hedef;
      v = 0;
    } else {
      [s, v] = yay(s, v, hedef, SERTLIK.kameraIlerleme, dt);
    }
    const durdu = atalet === 0 && oturdu(s, v, hedef, 1e-3);
    if (durdu) {
      s = hedef;
      v = 0;
    }
    kameraKoy();
    ciz();
    const js = performance.now() - t0;
    jsToplam += js;
    jsEnCok = Math.max(jsEnCok, js);
    jsKare++;
    if (durdu) {
      calisiyor = false;
      onceki = 0;
      kok.dataset.s = s.toFixed(2);
      kok.dataset.panoYazi = String(panoOpaklik);
      delete kok.dataset.hareket;
      kok.dataset.kareJs = `${(jsToplam / jsKare).toFixed(2)}/${jsEnCok.toFixed(2)}`; // ortalama / en çok
      jsToplam = jsEnCok = jsKare = 0;
      sec.durdu?.();
    } else {
      requestAnimationFrame(kare);
    }
  };

  const uyandir = () => {
    if (calisiyor) return;
    calisiyor = true;
    // Kamera hareket ederken işaret (uçtan uca deneme durmasını bekler; data-s yalnızca durunca yazılır)
    kok.dataset.hareket = '';
    onceki = 0;
    requestAnimationFrame(kare);
  };
  const ilerle = (delta: number) => {
    hedef = hedefIlerlet(hedef, s, delta, L);
    uyandir();
  };

  // ── Tekerlek: sayfa kaymaz, kamera ilerler (yalnızca 3D açıkken; dinleyici yokEt'te kalkar) ──
  const tekerlek = (e: WheelEvent) => {
    if (e.ctrlKey) return; // Ctrl + tekerlek: tarayıcı yakınlaştırması
    e.preventDefault();
    atalet = 0;
    ilerle(tekerlekPikseli(e.deltaY, e.deltaMode, window.innerHeight) * KAYDIRMA.birimPx);
  };

  // ── Dokunma: dikey sürükleme ilerletir, parmak kalkınca atalet. Pencerede dinlenir: parmak Hakkımda panelinin
  //    üstünde de olsa kaydırır (telefonda panel ekranın büyük kısmını kaplar). Dokunup bırakma (tıklama) etkilenmez. ──
  const dokunmaBaslat = (e: TouchEvent) => {
    const t = e.touches[0];
    if (!t || e.touches.length > 1) return;
    atalet = 0;
    dokunma = dokunmaBasla(t.clientY, e.timeStamp / 1000);
  };
  const dokunmaSurdur = (e: TouchEvent) => {
    const t = e.touches[0];
    if (!dokunma || !t) return;
    e.preventDefault();
    const r = dokunmaHareket(dokunma, t.clientY, e.timeStamp / 1000);
    dokunma = r.durum;
    ilerle(r.delta);
  };
  const dokunmaBitir = (e: TouchEvent) => {
    if (!dokunma) return;
    atalet = dokunmaHizi(dokunma, e.timeStamp / 1000);
    dokunma = null;
    if (atalet !== 0) uyandir();
  };

  // ── Klavye: ↓ ↑ PageDown PageUp Space Home End (§3.5). Yazı alanları ve değiştirici tuşlar tarayıcıya kalır. ──
  const klavye = (e: KeyboardEvent) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented) return;
    const hedefOge = e.target instanceof HTMLElement ? e.target : null;
    if (hedefOge?.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"]')) return;
    // Odak bir düğme ya da linkteyse Space ve Enter onu çalıştırır
    if (e.key === ' ' && hedefOge?.closest('button, a[href], summary')) return;
    const adim = klavyeAdimi(e.key, e.shiftKey);
    if (adim === null) return;
    e.preventDefault();
    atalet = 0;
    if (adim === 'bas' || adim === 'son') {
      // Home / End: hattın başı / sonu (§3.5). "Önde en fazla 12" sınırı burada uygulanmaz; yol boyunca yay taşır.
      hedef = adim === 'bas' ? 0 : L;
      uyandir();
    } else ilerle(adim);
  };

  const boyut = () => uyandir();

  window.addEventListener('wheel', tekerlek, { passive: false });
  window.addEventListener('touchstart', dokunmaBaslat, { passive: true });
  window.addEventListener('touchmove', dokunmaSurdur, { passive: false });
  window.addEventListener('touchend', dokunmaBitir);
  window.addEventListener('touchcancel', dokunmaBitir);
  window.addEventListener('keydown', klavye);
  window.addEventListener('resize', boyut);

  kameraKoy();
  kok.dataset.s = s.toFixed(2);
  kok.dataset.panoYazi = String(panoOpaklik);

  return {
    /** bir kare çizdirir (boyut değişince, dokular hazır olunca) */
    uyandir,
    yokEt() {
      window.removeEventListener('wheel', tekerlek);
      window.removeEventListener('touchstart', dokunmaBaslat);
      window.removeEventListener('touchmove', dokunmaSurdur);
      window.removeEventListener('touchend', dokunmaBitir);
      window.removeEventListener('touchcancel', dokunmaBitir);
      window.removeEventListener('keydown', klavye);
      window.removeEventListener('resize', boyut);
      if (panel) {
        panel.style.opacity = '';
        panel.style.visibility = '';
        panel.inert = false;
      }
      delete kok.dataset.s;
      delete kok.dataset.hareket;
      delete kok.dataset.kareJs;
      delete kok.dataset.panoYazi;
    },
  };
}
