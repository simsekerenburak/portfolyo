// Şema görünümünün tarayıcı betiği (hemen iner; küçük kalmalı). JS'siz sayfa eksiksizdir; bu betik yalnızca süsler:
//   - proje kartlarındaki canlı mini ekranlar (src/pcb/ekranlar.ts; hareket azaltmada tek kare),
//   - "Kopyala" düğmeleri (doğrulama numarası, e-posta),
//   - CV: TR | EN seçici, "PDF indir", "Word indir" (src/cv/indir.ts ve kütüphaneler yalnızca tıklanınca iner),
//   - ilk açılışta ekranın altında kalan bölümlerin yumuşakça belirmesi.
import { ekranCiz, ekranDili } from '../pcb/ekranlar';
import type { EkranTuru } from '../icerik/sema';

const hareketAzalt = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function ekranlar(kok: HTMLElement): void {
  const tuvaller = [...kok.querySelectorAll<HTMLCanvasElement>('canvas[data-ekran]')];
  if (!tuvaller.length) return;
  const gorunur = new Set<HTMLCanvasElement>();
  const ciz = (s: number) => {
    for (const t of tuvaller) {
      if (!gorunur.has(t)) continue;
      const c = t.getContext('2d');
      if (c) ekranCiz(c, t.dataset.ekran as EkranTuru, t.width, t.height, s);
    }
  };
  let calisiyor = false;
  const dongu = (simdi: number) => {
    // 3D açıkken şema gizli: çizme (döngü 3D kapanınca yeniden başlar)
    if (document.documentElement.dataset.gorunum === '3d' || gorunur.size === 0) {
      calisiyor = false;
      return;
    }
    ciz(simdi / 1000);
    requestAnimationFrame(dongu);
  };
  // İlk kare: bütün ekranlar bir kez çizilir (ekran dışındakiler de boş kalmasın; hareket azaltmada tek kare budur)
  const ilkKare = () => {
    for (const t of tuvaller) {
      const c = t.getContext('2d');
      if (c) ekranCiz(c, t.dataset.ekran as EkranTuru, t.width, t.height, 2.6);
    }
  };
  ilkKare();
  const baslat = () => {
    if (hareketAzalt()) return;
    if (calisiyor) return;
    calisiyor = true;
    requestAnimationFrame(dongu);
  };
  const gozcu = new IntersectionObserver((girdiler) => {
    for (const g of girdiler) {
      const t = g.target as HTMLCanvasElement;
      if (g.isIntersecting) gorunur.add(t);
      else gorunur.delete(t);
    }
    baslat();
  });
  for (const t of tuvaller) gozcu.observe(t);
  // 3D'den şemaya dönülünce döngüyü yeniden başlat
  new MutationObserver(baslat).observe(document.documentElement, { attributes: true, attributeFilter: ['data-gorunum'] });
}

function kopyala(kok: HTMLElement, m: DOMStringMap): void {
  for (const b of kok.querySelectorAll<HTMLButtonElement>('button[data-kopyala]')) {
    b.hidden = !navigator.clipboard;
    const eski = b.textContent ?? '';
    b.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(b.dataset.kopyala ?? '');
        b.textContent = m.kopyalandi ?? eski;
      } catch {
        b.textContent = m.kopyalanamadi ?? eski;
      }
      setTimeout(() => (b.textContent = eski), 1500);
    });
  }
}

function cv(kok: HTMLElement, m: DOMStringMap): void {
  const secici = kok.querySelector<HTMLElement>('[data-cv-dil]');
  const dugmeler = [...kok.querySelectorAll<HTMLButtonElement>('button[data-cv]')];
  if (!secici || !dugmeler.length) return;
  let cvDil: 'tr' | 'en' = kok.dataset.dil === 'en' ? 'en' : 'tr';
  secici.hidden = false;
  for (const d of dugmeler) d.hidden = false;
  for (const b of secici.querySelectorAll<HTMLButtonElement>('button[data-l]')) {
    b.addEventListener('click', () => {
      cvDil = b.dataset.l === 'en' ? 'en' : 'tr';
      for (const x of secici.querySelectorAll('button[data-l]')) x.setAttribute('aria-pressed', String(x === b));
    });
  }
  for (const d of dugmeler) {
    d.addEventListener('click', async () => {
      const eski = d.textContent ?? '';
      d.disabled = true;
      d.textContent = m.hazirlaniyor ?? eski;
      try {
        const { cvIndir } = await import('../cv/indir');
        await cvIndir(d.dataset.cv === 'word' ? 'word' : 'pdf', cvDil);
        d.textContent = eski;
      } catch (hata) {
        console.warn('CV üretilemedi:', hata);
        d.textContent = m.indirilemedi ?? eski;
        setTimeout(() => (d.textContent = eski), 2500);
      } finally {
        d.disabled = false;
      }
    });
  }
}

/** Ekranın altındaki bölümler (ilk açılışta görünmeyenler) kaydırınca belirir. Hareket azaltmada yok. */
function belirme(kok: HTMLElement): void {
  if (hareketAzalt() || !('IntersectionObserver' in window)) return;
  const bolumler = [...kok.querySelectorAll<HTMLElement>('.bolum, .son')].filter((b) => b.getBoundingClientRect().top > window.innerHeight);
  const gozcu = new IntersectionObserver(
    (girdiler) => {
      for (const g of girdiler) {
        if (!g.isIntersecting) continue;
        g.target.classList.add('var');
        gozcu.unobserve(g.target);
      }
    },
    { threshold: 0.12 },
  );
  for (const b of bolumler) {
    b.classList.add('gel');
    gozcu.observe(b);
  }
}

export function semayiBaslat(): void {
  const kok = document.querySelector<HTMLElement>('[data-sema]');
  if (!kok) return;
  ekranDili(kok.dataset.dil ?? 'tr');
  const m = kok.querySelector<HTMLElement>('[data-sema-metinler]')?.dataset ?? {};
  ekranlar(kok);
  kopyala(kok, m);
  cv(kok, m);
  belirme(kok);
}
