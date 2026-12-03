// 3D görünümün DOM arayüzü (Pcb.astro'daki öğeler). Three.js içe aktarmaz; sahneyle konuşması kur.ts'teki
// geri çağrılar üzerinden. Bölümler: konum + ipucu + Kuş bakışı düğmesi, detay kartı, terminal, rehber (tanıtım turu),
// mühendis paneli, açılış perdesi, ekran okuyucu duyuruları.
import type { Bolum, Oge } from '../icerik/site';
import { doldur } from '../icerik/kalip';
import type { Mod } from './gezinti';
import { komutCalistir, gecmisteGez, type TerminalEylemi } from './terminal';
import type { PcbVerisi } from './veri';

export interface ArayuzGeriCagrilari {
  kus(): void;
  geri(): void;
  rehber(): void;
  muhendis(): void;
  fener(): void;
  sema(): void;
  kartKapat(): void;
  demoKol(): void;
  terminalEylemi(e: TerminalEylemi): void;
  /** terminal açılıp kapandı (sahne tuş ve tekerlek almasın) */
  terminalDurumu(acik: boolean): void;
  muhendisAcikMi(): boolean;
}

const sec = <T extends HTMLElement = HTMLElement>(kok: HTMLElement, s: string) => kok.querySelector<T>(s)!;

export function arayuzKur(kok: HTMLElement, veri: PcbVerisi, cb: ArayuzGeriCagrilari) {
  const m = veri.metinler;
  const yer = sec(kok, '[data-yer]');
  const geri = sec<HTMLButtonElement>(kok, '[data-geri]');
  const ipucu = sec(kok, '[data-ipucu]');
  const kus = sec<HTMLButtonElement>(kok, '[data-kus]');
  const muhDugme = sec<HTMLButtonElement>(kok, '[data-muhendis]');
  const fenerDugme = sec<HTMLButtonElement>(kok, '[data-fener]');
  const terminalDugme = sec<HTMLButtonElement>(kok, '[data-terminal-ac]');
  const duyuru = sec(kok, '[data-duyuru]');

  kus.addEventListener('click', () => cb.kus());
  geri.addEventListener('click', () => cb.geri());
  sec(kok, '[data-rehber]').addEventListener('click', () => cb.rehber());
  muhDugme.addEventListener('click', () => cb.muhendis());
  fenerDugme.addEventListener('click', () => cb.fener());
  sec(kok, '[data-sema-ac]').addEventListener('click', () => cb.sema());

  // ── Telefonda "⋯" menüsü (Rehber, Terminal, Mühendis, Fener) ──
  const menu = sec(kok, '[data-menu]');
  const daha = sec<HTMLButtonElement>(kok, '[data-daha]');
  const menuyuKapat = () => {
    if (!menu.hasAttribute('data-acik')) return;
    menu.removeAttribute('data-acik');
    daha.setAttribute('aria-expanded', 'false');
  };
  daha.addEventListener('click', (e) => {
    e.stopPropagation();
    const ac = !menu.hasAttribute('data-acik');
    menu.toggleAttribute('data-acik', ac);
    daha.setAttribute('aria-expanded', String(ac));
    if (ac) menu.querySelector<HTMLButtonElement>('button')?.focus();
  });
  // menüden bir şey seçilince, dışarı tıklanınca ya da Esc'te kapanır
  menu.addEventListener('click', () => menuyuKapat());
  document.addEventListener('click', (e) => {
    if (!menu.contains(e.target as Node) && e.target !== daha) menuyuKapat();
  });
  menu.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    e.stopPropagation();
    menuyuKapat();
    daha.focus();
  });

  // ── Konum, ipucu, Kuş bakışı düğmesi ──
  const modGoster = (mod: Mod, bolum: Bolum | null) => {
    yer.textContent = mod === 'kus' ? m.pcb.kus : mod === 'sapak' && bolum ? bolum.ad : m.pcb.anaHat;
    geri.hidden = mod !== 'sapak';
    ipucu.textContent = mod === 'sapak' ? m.pcb.ipucuSapak : mod === 'kus' ? m.pcb.ipucuKus : m.pcb.ipucuAna;
    kus.textContent = mod === 'kus' ? m.pcb.yolaDon : m.pcb.kus;
    kus.setAttribute('aria-pressed', String(mod === 'kus'));
    kus.setAttribute('aria-label', mod === 'kus' ? m.pcb.kusCik : m.pcb.kus);
  };

  // ── Detay kartı ──
  const kart = sec(kok, '[data-kart]');
  const kartUst = sec(kok, '[data-kart-ust]');
  const kartBaslik = sec(kok, '[data-kart-baslik]');
  const kartMetin = sec(kok, '[data-kart-metin]');
  const kartHaplar = sec(kok, '[data-kart-haplar]');
  const kartDemo = sec(kok, '[data-kart-demo]');
  const kartIpucu = sec(kok, '[data-kart-ipucu]');
  sec(kok, '[data-kart-kapat]').addEventListener('click', (e) => {
    e.stopPropagation();
    cb.kartKapat();
  });
  const kartDoldur = (o: Oge, b: Bolum, sapakta: boolean) => {
    kartUst.textContent = `${b.ad}${o.ustSatir ? ` · ${o.ustSatir}` : ''}`;
    kartBaslik.textContent = o.baslik;
    kartMetin.textContent = o.aciklama;
    kartHaplar.replaceChildren();
    if (o.seviye) {
      const s = document.createElement('span');
      s.className = 'seviye';
      s.textContent = `${o.seviyeAdi ?? ''} ${'●'.repeat(o.seviye)}${'○'.repeat(3 - o.seviye)}`;
      kartHaplar.append(s);
    }
    for (const t of o.etiketler) {
      const s = document.createElement('span');
      s.textContent = t;
      kartHaplar.append(s);
    }
    kartDemo.replaceChildren();
    if (o.demo?.tur === 'baglanti') {
      const a = document.createElement('a');
      a.className = 'demo';
      a.href = o.demo.adres;
      a.target = '_blank';
      a.rel = 'noopener';
      a.textContent = o.demo.ad;
      kartDemo.append(a);
    } else if (o.demo) {
      const d = o.demo;
      const bt = document.createElement('button');
      bt.type = 'button';
      bt.className = 'demo';
      bt.textContent = d.ad;
      bt.addEventListener('click', (e) => {
        e.stopPropagation();
        if (d.tur === 'kol') cb.demoKol();
        else cb.sema();
      });
      kartDemo.append(bt);
    }
    kartIpucu.textContent = sapakta ? m.pcb.kartIpucuSapak : m.pcb.kartIpucu;
    kart.scrollTop = 0;
  };

  // ── Terminal ──
  const terminal = sec(kok, '[data-terminal]');
  const cikti = sec(kok, '[data-terminal-cikti]');
  const girdi = sec<HTMLInputElement>(kok, '[data-terminal-girdi]');
  const gecmis: string[] = [];
  let gecmisI = 0;
  const yaz = (metin: string, sinif?: string) => {
    const d = document.createElement('div');
    if (sinif) d.className = sinif;
    d.textContent = metin;
    cikti.append(d);
    cikti.scrollTop = cikti.scrollHeight;
  };
  const terminalAc = () => {
    terminal.hidden = false;
    terminalDugme.setAttribute('aria-expanded', 'true');
    if (!cikti.childNodes.length) {
      yaz(m.terminal.baslik, 'k');
      yaz(m.terminal.ipucu, 's');
    }
    cb.terminalDurumu(true);
    setTimeout(() => girdi.focus(), 30);
  };
  const terminalKapat = () => {
    if (terminal.hidden) return;
    terminal.hidden = true;
    terminalDugme.setAttribute('aria-expanded', 'false');
    girdi.blur();
    cb.terminalDurumu(false);
  };
  terminalDugme.addEventListener('click', () => (terminal.hidden ? terminalAc() : terminalKapat()));
  girdi.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Enter') {
      const v = girdi.value;
      girdi.value = '';
      if (!v.trim()) return;
      gecmis.push(v.trim());
      gecmisI = gecmis.length;
      yaz(`$ ${v.trim()}`, 'k');
      const r = komutCalistir(v, { site: veri.site, metin: m.terminal, dar: window.innerWidth < 620, muhendisAcik: cb.muhendisAcikMi() });
      for (const s of r.satirlar) yaz(s.metin, s.sinif);
      if (r.eylem?.tur === 'temizle') cikti.replaceChildren();
      else if (r.eylem?.tur === 'kapat') terminalKapat();
      else if (r.eylem) {
        if (r.eylem.tur !== 'muhendis' && r.eylem.tur !== 'baglanti') terminalKapat();
        cb.terminalEylemi(r.eylem);
      }
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      const g = gecmisteGez(gecmis, gecmisI, e.key === 'ArrowUp' ? -1 : 1);
      gecmisI = g.i;
      girdi.value = g.metin;
    } else if (e.key === 'Escape') terminalKapat();
  });

  // ── Rehber (tanıtım turu) ──
  const tur = sec(kok, '[data-tur]');
  const isaret = sec(kok, '[data-isaret]');
  const turIleri = sec<HTMLButtonElement>(kok, '[data-tur-ileri]');
  const turGeri = sec<HTMLButtonElement>(kok, '[data-tur-geri]');
  const adimlar = m.tur.adimlar;
  const turDurum = { acik: false, i: 0 };
  let turKapandi: () => void = () => {};
  const turGoster = () => {
    const a = adimlar[turDurum.i]!;
    sec(kok, '[data-tur-adim]').textContent = `${turDurum.i + 1} / ${adimlar.length}`;
    sec(kok, '[data-tur-baslik]').textContent = a.baslik;
    sec(kok, '[data-tur-metin]').textContent = a.metin;
    sec(kok, '[data-tur-noktalar]').innerHTML = adimlar.map((_, k) => `<i class="${k === turDurum.i ? 'on' : ''}"></i>`).join('');
    turGeri.style.visibility = turDurum.i ? 'visible' : 'hidden';
    turIleri.textContent = turDurum.i === adimlar.length - 1 ? m.tur.basla : m.tur.ileri;
  };
  const turKapat = () => {
    if (!turDurum.acik) return;
    turDurum.acik = false;
    tur.hidden = true;
    isaret.hidden = true;
    turKapandi();
  };
  turIleri.addEventListener('click', () => {
    if (turDurum.i < adimlar.length - 1) {
      turDurum.i++;
      turGoster();
    } else turKapat();
  });
  turGeri.addEventListener('click', () => {
    if (turDurum.i > 0) {
      turDurum.i--;
      turGoster();
    }
  });
  sec(kok, '[data-tur-atla]').addEventListener('click', turKapat);

  // ── Mühendis paneli ──
  const muh = sec(kok, '[data-muh]');

  // ── Açılış perdesi ──
  const perde = sec(kok, '[data-perde]');
  const atla = sec(kok, '[data-atla]');

  return {
    modGoster,
    duyur(metin: string) {
      duyuru.textContent = metin;
    },
    sapakDuyurusu(b: Bolum) {
      duyuru.textContent = doldur(m.pcb.sapakEtiketi, { ad: b.ad, sayi: b.ogeler.length, birim: b.birim });
    },
    kart: {
      el: kart,
      doldur: kartDoldur,
      goster(odakla: boolean) {
        kart.hidden = false;
        if (odakla) kartBaslik.focus({ preventScroll: true });
      },
      gizle() {
        kart.hidden = true;
      },
      /** kartı tutucunun altına koyar, ekrana sığdırır (prototip) */
      konumla(x: number, y: number, W: number, H: number) {
        const w = kart.offsetWidth;
        const h = kart.offsetHeight;
        kart.style.left = `${Math.max(8, Math.min(W - w - 8, x - w / 2))}px`;
        kart.style.top = `${Math.max(80, Math.min(H - h - 60, y + 22))}px`;
      },
      get acik() {
        return !kart.hidden;
      },
    },
    terminal: {
      el: terminal,
      ac: terminalAc,
      kapat: terminalKapat,
      get acik() {
        return !terminal.hidden;
      },
      degistir() {
        if (terminal.hidden) terminalAc();
        else terminalKapat();
      },
    },
    tur: {
      durum: turDurum,
      ac(kapaninca: () => void) {
        turKapandi = kapaninca;
        turDurum.acik = true;
        turDurum.i = 0;
        tur.hidden = false;
        isaret.hidden = false;
        turGoster();
        turIleri.focus({ preventScroll: true });
      },
      kapat: turKapat,
      ileri: () => turIleri.click(),
      isaretKonumla(x: number, y: number) {
        isaret.style.left = `${x}px`;
        isaret.style.top = `${y}px`;
      },
    },
    muh: {
      goster(acik: boolean) {
        muh.hidden = !acik;
        muhDugme.setAttribute('aria-pressed', String(acik));
      },
      yaz(html: string) {
        muh.innerHTML = html;
      },
    },
    fenerGoster(acik: boolean) {
      fenerDugme.setAttribute('aria-pressed', String(acik));
    },
    perde: {
      goster() {
        perde.hidden = false;
        atla.hidden = false;
        perde.style.opacity = '1';
      },
      opaklik(o: number) {
        perde.style.opacity = String(o);
      },
      gizle() {
        perde.hidden = true;
        atla.hidden = true;
      },
    },
    kusDugmesi: kus,
  };
}

export type Arayuz = ReturnType<typeof arayuzKur>;
