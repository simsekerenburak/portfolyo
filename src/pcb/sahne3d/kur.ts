// 3D parçasının giriş noktası (CLAUDE.md §2.2): giris.ts bu modülü dinamik import() ile indirir.
// Three.js yalnızca src/pcb/sahne3d/ altında içe aktarılır; yerleşim, gezinme, kamera, kol, terminal saf modüllerden.
//
// Parçalar: kart.ts (tahta, yollar, çipler, dekor) · etiketler.ts (kameraya dönük panolar, tabelalar, çip adları,
// canlı ekranlar) · canli.ts (darbeler, LED'ler, açılıştaki yol ışığı, vurgu) · ../arayuz.ts (DOM) · ../../kol/kol.ts
// (robot kol) · ../../kol/demo.ts (deneme alanı). Bu dosya döngüyü, girdiyi ve hepsinin birbirine bağlanmasını yapar.
//
// Renk: renk yönetimi kapalı + doğrusal çıkış = prototipin (three r128) renk davranışı: #1A5A3C ekranda #1A5A3C.
import {
  Color,
  ColorManagement,
  DirectionalLight,
  Fog,
  HemisphereLight,
  LinearSRGBColorSpace,
  PCFShadowMap,
  PerspectiveCamera,
  Plane,
  PMREMGenerator,
  PointLight,
  Raycaster,
  Scene,
  Vector2,
  Vector3,
  WebGLRenderer,
  type Material,
  type Sprite,
  type SpriteMaterial,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { parcaKimligi } from '../../i18n/adres';
import { al, birak, komsu, type Tasima } from '../../kol/durum';
import { demoKur } from '../../kol/demo';
import { Kol } from '../../kol/kol';
import { acilisGoruldu, acilisGorulduYaz, acilisKaresi, ACILIS } from '../acilis';
import { arayuzKur } from '../arayuz';
import { BAKIS, dikeyFov, type Poz } from '../bakis';
import { dekorKur } from '../dekor';
import { duzenKur } from '../duzen';
import { ekranDili } from '../ekranlar';
import {
  adresParcasi,
  adrestenDurum,
  anaHattaDon,
  basSon,
  esc,
  kavsagaAtla,
  kaydir,
  kusDegistir,
  ogeninU,
  sapagaGir,
  type Gezinti,
} from '../gezinti';
import type { Sahne3d } from '../giris';
import { baslangicKademesi, KADEMELER, kademeKarari, OLCUM, type Kademe } from '../kalite';
import { hedefPoz, KAMERA_ORAN, pozFarki, sisAraligi, yaklas } from '../kamera';
import { dokunmaAdimi, klavyeEylemi, tekerlekAdimi } from '../kaydirma';
import { RENK_3D as R } from '../renkler';
import type { TerminalEylemi } from '../terminal';
import { kesisir, panoYeriSec, type EkranKutusu } from '../pano';
import type { PcbVerisi } from '../veri';
import { canliKur } from './canli';
import { etiketlerKur, type Hedef } from './etiketler';
import { kartKur } from './kart';
import { malzemelerKur } from './malzeme';
import { fontlariBekle } from './yazi';

export interface KurSecenekleri {
  tuval: HTMLCanvasElement;
  veri: PcbVerisi;
  /** 3D katmanının kabı (Pcb.astro .pcb): arayüz öğeleri ve e2e için data-* durum bilgileri */
  kok: HTMLElement;
  /** WebGL bağlamı kaybolursa (giris.ts şema görünümüne düşer) */
  kayboldu: () => void;
  /** "Şema görünümü" düğmesi, terminaldeki sema, Özgeçmiş kartındaki "Özgeçmişi aç" */
  semayaGec: () => void;
}

/** Prototipin ışık şiddetleri (r128) × π: fiziksel birimde aynı görünüş */
/**
 * Işık şiddetleri: prototipin değerleri (gök 0,62 · güneş 1,25 · fener 2,4) × ISIK_OLCEK. Kuramsal çarpan π (r155'ten beri
 * fiziksel ışık birimi) ama 0.187'deki RoomEnvironment yansıması r128'dekinden güçlü; prototipin ekran görüntüsüyle aynı
 * noktalarda piksel ölçülerek seçildi (2026-11-30): çarpan 2, ortam yansıması 0,45 → tahta (47,105,73) ↔ prototip (46,109,74).
 */
const ISIK_OLCEK = 2;
const ORTAM_SIDDETI = 0.45;
const ISIK = { gok: 0.62 * ISIK_OLCEK, gunes: 1.25 * ISIK_OLCEK, fener: 2.4 * ISIK_OLCEK, fenerliOrtam: 0.12 * ISIK_OLCEK } as const;
const TUR_ANAHTARI = 'pcbTur';

export async function kur({ tuval, veri, kok, kayboldu, semayaGec }: KurSecenekleri): Promise<Sahne3d> {
  ColorManagement.enabled = false;
  await fontlariBekle();
  const { site, metinler: m } = veri;
  const dil = site.dil;
  ekranDili(dil);
  const duzen = duzenKur(site.bolumler.map((b) => b.ogeler.length));
  const dekor = dekorKur(duzen);
  const azHareket = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ── Çizici ──
  const renderer = new WebGLRenderer({ canvas: tuval, antialias: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = LinearSRGBColorSpace;
  renderer.shadowMap.type = PCFShadowMap;
  const ekranBilgisi = () => ({ en: window.innerWidth, boy: window.innerHeight, dpr: window.devicePixelRatio || 1, dokunmatik: window.matchMedia('(pointer: coarse)').matches });
  let kademe: Kademe = baslangicKademesi(ekranBilgisi());

  // ── Sahne, ortam, kamera, ışıklar ──
  const sahne = new Scene();
  const arka = new Color(R.zemin);
  const karanlik = new Color(R.karanlik);
  sahne.background = arka.clone();
  const sis = new Fog(R.zemin, 48, 140);
  sahne.fog = sis;
  const pmrem = new PMREMGenerator(renderer);
  const ortam = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  sahne.environment = ortam;
  sahne.environmentIntensity = ORTAM_SIDDETI;
  const kamera = new PerspectiveCamera(BAKIS.fov, 1, BAKIS.yakin, BAKIS.uzak);
  const gok = new HemisphereLight(R.isikGok, R.isikYer, 0);
  const gunes = new DirectionalLight(R.isikGunes, 0);
  gunes.shadow.camera.left = gunes.shadow.camera.bottom = -28;
  gunes.shadow.camera.right = gunes.shadow.camera.top = 28;
  gunes.shadow.camera.near = 1;
  gunes.shadow.camera.far = 120;
  gunes.shadow.bias = -0.0006;
  gunes.shadow.normalBias = 0.02;
  const fener = new PointLight(R.fener, 0, 22, 1.6);
  sahne.add(gok, gunes, gunes.target, fener);

  const malzemeler = malzemelerKur();
  const kart = kartKur(duzen, dekor, malzemeler, { bolumAdlari: site.bolumler.map((b) => b.ad.toLocaleUpperCase(dil)), iletisimAdi: m.sema.iletisim.toLocaleUpperCase(dil) });
  const etiketler = etiketlerKur(duzen, site, malzemeler, { hakkimdaUst: m.pcb.panoUst, iletisimUst: m.pcb.panoIletisimUst, iletisimBaslik: m.sema.iletisim, dil });
  const canli = canliKur(duzen);
  sahne.add(kart.grup, etiketler.grup, canli.grup);

  const kademeUygula = (k: Kademe) => {
    kademe = k;
    const a = KADEMELER[k];
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, a.pikselOraniUst));
    renderer.shadowMap.enabled = a.golgeHaritasi;
    gunes.castShadow = a.golgeHaritasi;
    if (a.golgeHaritasi) gunes.shadow.mapSize.set(2048, 2048);
    for (const x of kart.ayrinti) x.visible = a.ayrinti;
    sahne.traverse((o) => {
      const mat = (o as { material?: Material | Material[] }).material;
      for (const mm of Array.isArray(mat) ? mat : mat ? [mat] : []) mm.needsUpdate = true;
    });
    kok.dataset.kademe = k;
  };

  // ── Arayüz, kol, deneme alanı ──
  const kol = new Kol(kok.querySelector<HTMLCanvasElement>('[data-kol]')!);
  let W = 1;
  let H = 1;
  const boyut = () => {
    W = tuval.clientWidth || window.innerWidth;
    H = tuval.clientHeight || window.innerHeight;
    renderer.setSize(W, H, false);
    kamera.aspect = W / H;
    kamera.fov = dikeyFov(W / H);
    kamera.updateProjectionMatrix();
    const sinir = arayuzSinirlari();
    // Hakkımda panosu: ekrana sığan, hiçbir etiketi örtmeyen yer (src/pcb/pano.ts)
    etiketler.panoyuYerlestir(
      panoYeriSec({ W, H, etiketler: etiketler.etiket3d(), ustSinir: sinir.ust, altSinir: sinir.alt, taban: { x: duzen.ozel.hakkimdaPano.x, z: duzen.ozel.hakkimdaPano.z } }),
    );
    // Telefonda tavan rayı üst çubuğun altına iner (kol düğmelerin üstüne binmesin); masaüstünde ekranın üstünde
    kol.rayY = W <= 600 ? sinir.ustCubuk + 22 : 34;
    kol.boyut(W, H, window.devicePixelRatio || 1);
  };
  /** Arayüz şeritlerinin sınırları (piksel): üst düğmelerin alt kenarı, alttaki ipucu / şema düğmesinin üst kenarı */
  function arayuzSinirlari() {
    const kutu = (sec: string) => kok.querySelector<HTMLElement>(sec)?.getBoundingClientRect();
    const ustCubuk = Math.max(...['.ust', '.konum'].map((x) => kutu(x)?.bottom ?? 0), 50);
    const alt = Math.min(...['.ipucu', '.sema-dugmesi'].map((x) => kutu(x)?.top ?? H), H - 40);
    return { ustCubuk, ust: ustCubuk + 10, alt: alt - 10 };
  }

  // ── Durum ──
  const bolumIdleri = site.bolumler.map((b) => b.id);
  const derin = adrestenDurum(parcaKimligi(location.hash), site.bolumler, duzen);
  let g: Gezinti = derin.gezinti;
  let sY = g.s;
  let uY = g.u;
  let tasima: Tasima | null = null;
  let bekleyenAlma: { bi: number; i: number; zaman: number } | null = null;
  let vurgu: number | null = null;
  let muhendis = false;
  let fenerAcik = false;
  let terminalAcik = false;
  let durdu = false;
  let raf = 0;
  let fps = 60;
  let kartOdakla = false;
  let sonAdres = location.hash;
  const imlec = { x: window.innerWidth / 2, y: window.innerHeight * 0.45 };
  let sonHareket = performance.now();
  const acilis = { surer: !azHareket && derin.oge === null && !location.hash, t: 0, bas: 0, hiz: 1 };

  const turGoruldu = () => {
    try {
      return localStorage.getItem(TUR_ANAHTARI) === '1';
    } catch {
      return true;
    }
  };

  const bolum = (bi: number | null) => (bi === null ? null : site.bolumler[bi] ?? null);

  const modDegisti = (onceki: Gezinti['mod'], oncekiBi: number | null) => {
    etiketler.sapakTabelasiniGizle(g.mod === 'sapak' ? g.bi : null);
    etiketler.kusModu(g.mod === 'kus');
    arayuz.modGoster(g.mod, bolum(g.bi));
    if (g.mod === 'sapak' && (onceki !== 'sapak' || oncekiBi !== g.bi)) {
      vurgu = null;
      arayuz.sapakDuyurusu(site.bolumler[g.bi!]!);
    }
    // sapaktan ana hatta kaydırarak dönünce kamera kavşağa sıçrar (prototip: ss = s)
    if (onceki === 'sapak' && g.mod === 'ana') sY = g.s;
    kok.dataset.mod = g.mod;
  };
  const gec = (yeni: Gezinti) => {
    const onceki = g.mod;
    const oncekiBi = g.bi;
    g = yeni;
    if (onceki !== g.mod || oncekiBi !== g.bi) modDegisti(onceki, oncekiBi);
  };

  const demo = demoKur(kok.querySelector<HTMLElement>('[data-demo]')!, m.demo, () => {
    onceki = 0;
  });
  const demoAc = () => {
    tasima = birak(tasima);
    demo.ac();
  };

  const turAc = () => {
    tasima = birak(tasima);
    if (g.mod !== 'ana') gec(g.mod === 'kus' ? kusDegistir(g) : anaHattaDon(g, duzen));
    if (g.mod !== 'ana') gec({ ...g, mod: 'ana', bi: null });
    arayuz.tur.ac(() => {
      try {
        localStorage.setItem(TUR_ANAHTARI, '1');
      } catch {
        /* depolama yok */
      }
    });
  };

  const terminalEylemi = (e: TerminalEylemi) => {
    switch (e.tur) {
      case 'kus':
        tasima = birak(tasima);
        if (g.mod !== 'kus') gec(kusDegistir(g));
        break;
      case 'sema':
        semayaGec();
        break;
      case 'muhendis':
        muhendisDegistir();
        break;
      case 'demo-kol':
        demoAc();
        break;
      case 'baglanti':
        window.open(e.adres, '_blank', 'noopener');
        break;
      case 'ac':
        tasima = birak(tasima);
        gec(sapagaGir(g, e.bi, duzen, e.i !== null ? ogeninU(e.i) : 0));
        if (e.i !== null) bekleyenAlma = { bi: e.bi, i: e.i, zaman: performance.now() + 900 };
        break;
      default:
        break;
    }
  };

  const muhendisDegistir = () => {
    muhendis = !muhendis;
    arayuz.muh.goster(muhendis);
  };

  const arayuz = arayuzKur(kok, veri, {
    kus: () => {
      tasima = birak(tasima);
      gec(kusDegistir(g));
    },
    geri: () => gec(anaHattaDon(g, duzen)),
    rehber: turAc,
    muhendis: muhendisDegistir,
    fener: () => {
      fenerAcik = !fenerAcik;
      arayuz.fenerGoster(fenerAcik);
    },
    sema: () => {
      tasima = birak(tasima);
      semayaGec();
    },
    kartKapat: () => (tasima = birak(tasima)),
    demoKol: demoAc,
    terminalEylemi,
    terminalDurumu: (acik) => {
      terminalAcik = acik;
      if (acik) tasima = birak(tasima);
    },
    muhendisAcikMi: () => muhendis,
  });

  // ── Tıklanabilir nesnelerin DOM düğmeleri (CLAUDE.md §3.5: fare, dokunma, klavye, ekran okuyucu tek yol) ──
  const kap = kok.querySelector<HTMLElement>('[data-hedefler]')!;
  const dugmeler = etiketler.hedefler.map((h) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', h.etiket);
    b.dataset.hedef = h.tur === 'oge' ? site.bolumler[h.bi]!.ogeler[h.i!]!.id : `${h.tur}-${bolumIdleri[h.bi]}`;
    // üst üste binen düğmelerde (özellikle kuş bakışında) tabela önce, sonra bölüm, sonra öğe
    b.style.zIndex = h.tur === 'tabela' ? '3' : h.tur === 'bolum' ? '2' : '1';
    b.addEventListener('click', (e) => hedefSecildi(h, e.detail === 0));
    if (h.tur !== 'oge') {
      b.addEventListener('pointerenter', () => (vurgu = g.mod !== 'sapak' && !acilis.surer ? h.bi : null));
      b.addEventListener('pointerleave', () => (vurgu = null));
    }
    // ekran dışındaki nesneye klavyeyle gelinirse kamera onu görüş alanına getirir
    b.addEventListener('focus', () => {
      if (!b.classList.contains('disi') || g.mod === 'kus') return;
      if (h.tur === 'oge') gec(sapagaGir(g, h.bi, duzen, ogeninU(h.i!)));
      else gec({ ...(g.mod === 'sapak' ? anaHattaDon(g, duzen) : g), s: duzen.sapaklar[h.bi]!.kavsakZ - 6 });
    });
    kap.append(b);
    return b;
  });

  function hedefSecildi(h: Hedef, klavyeIle: boolean) {
    if (acilis.surer) return acilisBitir();
    if (tasima) {
      tasima = birak(tasima);
      return;
    }
    vurgu = null;
    if (h.tur === 'oge') {
      const i = h.i!;
      if (g.mod !== 'sapak' || g.bi !== h.bi) {
        gec(sapagaGir(g, h.bi, duzen, ogeninU(i)));
        bekleyenAlma = { bi: h.bi, i, zaman: performance.now() + 900 };
      } else tasima = al(h.bi, i);
      kartOdakla = klavyeIle;
    } else gec(sapagaGir(g, h.bi, duzen));
  }

  // ── Açılış ──
  const acilisBitir = () => {
    if (!acilis.surer) return;
    acilis.surer = false;
    arayuz.perde.gizle();
    kol.hemenGoster();
    sahne.background = arka.clone();
    acilisGorulduYaz(() => sessionStorage);
    kok.dataset.acilis = 'bitti';
    if (!turGoruldu()) setTimeout(() => !durdu && turAc(), 600);
  };

  // ── Girdi ──
  const dinleyiciler: [EventTarget, string, EventListener, AddEventListenerOptions?][] = [];
  const dinle = <E extends Event>(hedef: EventTarget, tur: string, f: (e: E) => void, secenek?: AddEventListenerOptions) => {
    hedef.addEventListener(tur, f as EventListener, secenek);
    dinleyiciler.push([hedef, tur, f as EventListener, secenek]);
  };
  const etkin = () => !durdu && !demo.acik && document.documentElement.dataset.gorunum === '3d';
  const kartEl = arayuz.kart.el;
  const terminalEl = arayuz.terminal.el;
  const yaziAlani = (t: EventTarget | null) => t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));

  dinle<WheelEvent>(
    window,
    'wheel',
    (e) => {
      if (!etkin()) return;
      const t = e.target as Node | null;
      // kartın, terminalin üstünde: kendi içeriği kayar, sahne oynamaz
      if (t && (kartEl.contains(t) || terminalEl.contains(t))) return;
      e.preventDefault();
      if (acilis.surer) return acilisBitir();
      if (tasima) return; // kart açıkken tekerlek sahneyi oynatmaz
      gec(kaydir(g, tekerlekAdimi(e.deltaY, e.deltaMode, H), duzen));
    },
    { passive: false },
  );
  let dokunmaY: number | null = null;
  dinle<TouchEvent>(
    window,
    'touchstart',
    (e) => {
      const t = e.target as Node | null;
      const engel = !etkin() || tasima !== null || (t && (kartEl.contains(t) || terminalEl.contains(t)));
      dokunmaY = engel ? null : (e.touches[0]?.clientY ?? null);
      if (acilis.surer && etkin()) acilisBitir();
    },
    { passive: true },
  );
  dinle<TouchEvent>(
    window,
    'touchmove',
    (e) => {
      if (dokunmaY === null || !etkin()) return;
      const y = e.touches[0]?.clientY ?? dokunmaY;
      gec(kaydir(g, dokunmaAdimi(dokunmaY, y), duzen));
      dokunmaY = y;
    },
    { passive: true },
  );
  dinle<PointerEvent>(window, 'pointermove', (e) => {
    imlec.x = e.clientX;
    imlec.y = e.clientY;
    sonHareket = performance.now();
  });
  dinle<PointerEvent>(window, 'pointerdown', (e) => {
    imlec.x = e.clientX;
    imlec.y = e.clientY;
    sonHareket = performance.now();
  });
  dinle<MouseEvent>(tuval, 'click', () => {
    if (acilis.surer) return acilisBitir();
    if (tasima?.evre === 'tut') tasima = birak(tasima);
  });
  dinle<MouseEvent>(kok.querySelector('[data-perde]')!, 'click', () => acilisBitir());
  // Terminal: ~ ya da ` (Türkçe Q klavyede " tuşu aynı yerde); yazı alanı odaktayken yazının kendisidir
  dinle<KeyboardEvent>(
    window,
    'keydown',
    (e) => {
      if (!etkin() || yaziAlani(document.activeElement)) return;
      if (e.key === '`' || e.key === '~' || e.key === '"') {
        e.preventDefault();
        arayuz.terminal.degistir();
      }
    },
    { capture: true },
  );
  dinle<KeyboardEvent>(window, 'keydown', (e) => {
    if (!etkin() || terminalAcik || e.defaultPrevented) return;
    if (arayuz.tur.durum.acik) {
      if (e.key === 'Escape') arayuz.tur.kapat();
      else if ((e.key === 'ArrowRight' || e.key === 'Enter') && !(document.activeElement instanceof HTMLButtonElement)) arayuz.tur.ileri();
      return;
    }
    if (acilis.surer) {
      if (!['Shift', 'Control', 'Alt', 'Meta', 'Tab'].includes(e.key)) acilisBitir();
      return;
    }
    if (yaziAlani(e.target)) return;
    const ey = klavyeEylemi(e.key, { shift: e.shiftKey, alt: e.altKey, ctrl: e.ctrlKey, meta: e.metaKey });
    if (!ey) return;
    // Odak bir düğmedeyken Space düğmeye basar
    if (e.key === ' ' && document.activeElement instanceof HTMLButtonElement) return;
    e.preventDefault();
    switch (ey.tur) {
      case 'kaydir':
        tasima = birak(tasima);
        gec(kaydir(g, ey.dy, duzen));
        break;
      case 'bas':
      case 'son':
        gec(basSon(g, ey.tur, duzen));
        break;
      case 'yan':
        if (tasima?.evre === 'tut' && g.mod === 'sapak') tasima = komsu(tasima, site.bolumler[tasima.bi]!.ogeler.length, ey.yon);
        else if (g.mod === 'ana') gec(kavsagaAtla(g, ey.yon, duzen));
        else if (g.mod === 'sapak' && g.bi !== null) {
          const n = site.bolumler[g.bi]!.ogeler.length;
          const i = Math.max(0, Math.min(n - 1, Math.round(g.u / 6) + ey.yon));
          gec(sapagaGir(g, g.bi, duzen, ogeninU(i)));
        }
        break;
      case 'esc':
        if (tasima) tasima = birak(tasima);
        else gec(esc(g, duzen));
        break;
    }
  });
  dinle<HashChangeEvent>(window, 'hashchange', () => {
    const d = adrestenDurum(parcaKimligi(location.hash), site.bolumler, duzen);
    sonAdres = location.hash;
    tasima = birak(tasima);
    gec(d.gezinti);
    if (d.oge) bekleyenAlma = { ...d.oge, zaman: performance.now() + 900 };
  });
  dinle<UIEvent>(window, 'resize', boyut);
  dinle<Event>(tuval, 'webglcontextlost', (e) => {
    e.preventDefault();
    kayboldu();
  });

  // ── Yardımcılar: izdüşüm ──
  const tmp = new Vector3();
  const tmp2 = new Vector3();
  const yukari = new Vector3();
  const ekranda = (p: Vector3) => {
    tmp.copy(p).project(kamera);
    return { x: ((tmp.x + 1) / 2) * W, y: ((1 - tmp.y) / 2) * H, z: tmp.z };
  };
  const cipEkran = (bi: number, i: number) => {
    const og = duzen.sapaklar[bi]?.ogeler[i];
    return og ? ekranda(tmp2.set(og.merkez.x, 0.6, og.merkez.z)) : { x: W / 2, y: H / 2 };
  };
  /** Canlı ekranın kameraya uzaklığı; kadraj dışındaysa ya da çok uzaksa null (güncellenmez) */
  const ekranUzakligi = (s: Sprite) => {
    const u = s.position.distanceTo(kamera.position);
    if (u > 70 && g.mod !== 'kus') return null;
    tmp.copy(s.position).project(kamera);
    return tmp.z < 1 && Math.abs(tmp.x) < 1.1 && Math.abs(tmp.y) < 1.1 ? u : null;
  };
  /** Ekranda görünen etiketlerin kutuları (panonun arkasında kalıp kalmadıklarını ölçmek için) */
  const etiketKutulari: EkranKutusu[] = [];
  /** Kameraya dönük bir sprite'ın ekran kutusu (piksel) ve kameraya uzaklığı */
  const spriteKutusu = (sp: Sprite): EkranKutusu | null => {
    const m0 = tmp.copy(sp.position).project(kamera);
    if (m0.z > 1) return null;
    const cx = ((m0.x + 1) / 2) * W;
    const cy = ((1 - m0.y) / 2) * H;
    const u = tmp2.copy(sp.position).addScaledVector(yukari, sp.scale.y / 2).project(kamera);
    const yh = Math.abs(((u.y - m0.y) / 2) * H);
    const yw = (yh * sp.scale.x) / sp.scale.y;
    return { x0: cx - yw, x1: cx + yw, y0: cy - yh, y1: cy + yh, derinlik: sp.position.distanceTo(kamera.position) };
  };
  /** Pano bir etiketin önüne düşerse (arkasında etiket kalırsa) soluklaşır: hedef opaklık */
  let panoHedefOpaklik = 1;
  let panoOpaklik = 1;
  const panoyuDenetle = () => {
    const pk = spriteKutusu(etiketler.hakkimdaPano);
    // Kamera yaklaştıkça pano büyür: ekrandan taşacak hâle gelince (kenara değer ya da ekranın yarısından büyük) söner.
    const tasiyor = !!pk && (pk.x0 < 0 || pk.x1 > W || pk.y0 < 0 || pk.x1 - pk.x0 > W * 0.55 || pk.y1 - pk.y0 > H * 0.55);
    panoHedefOpaklik = tasiyor ? 0 : pk && etiketKutulari.some((e) => e.derinlik > pk.derinlik && kesisir(pk, e)) ? 0.12 : 1;
  };
  const hedefleriKonumla = () => {
    yukari.set(0, 1, 0).applyQuaternion(kamera.quaternion);
    etiketKutulari.length = 0;
    for (const sp of [...etiketler.hedefler.map((h) => h.sprite)]) {
      if (!sp.visible) continue;
      const kk = spriteKutusu(sp);
      if (kk && kk.x1 > 0 && kk.x0 < W && kk.y1 > 0 && kk.y0 < H) etiketKutulari.push(kk);
    }
    panoyuDenetle();
    etiketler.hedefler.forEach((h, k) => {
      const b = dugmeler[k]!;
      if (!h.sprite.visible || acilis.surer) {
        b.hidden = true;
        return;
      }
      const m0 = tmp.copy(h.sprite.position).project(kamera);
      const cx = ((m0.x + 1) / 2) * W;
      const cy = ((1 - m0.y) / 2) * H;
      const arkada = m0.z > 1;
      const u = tmp2.copy(h.sprite.position).addScaledVector(yukari, h.sprite.scale.y / 2).project(kamera);
      const yh = Math.max(10, Math.abs(((u.y - m0.y) / 2) * H));
      const yw = Math.max(10, (yh * h.sprite.scale.x) / h.sprite.scale.y);
      // Kameranın dibindeki etiket (ör. sapaktan dönünce tabela) ekranı kapatmasın: boyu ekranın %30'unu aşınca söner.
      // Ekranın altından taşan (kameranın hemen önündeki) etiket de söner: alt düğmelerin üstüne binmesin.
      const altTasma = Math.max(0, (cy + yh - H * 0.86) / (H * 0.06));
      const yakinOpaklik = arkada ? 0 : Math.min(1, Math.max(0, 1 - ((2 * yh) / H - 0.3) / 0.12), Math.max(0, 1 - altTasma));
      const mat = h.sprite.material as SpriteMaterial;
      if (Math.abs(mat.opacity - yakinOpaklik) > 0.01) mat.opacity += (yakinOpaklik - mat.opacity) * 0.35;
      b.hidden = yakinOpaklik < 0.3;
      if (b.hidden) return;
      let x0 = cx - yw;
      let x1 = cx + yw;
      let y0 = cy - yh;
      let y1 = cy + yh;
      const c = tmp2.copy(h.cip).project(kamera);
      if (c.z < 1) {
        const px = ((c.x + 1) / 2) * W;
        const py = ((1 - c.y) / 2) * H;
        const r = yh * 0.45;
        x0 = Math.min(x0, px - r);
        x1 = Math.max(x1, px + r);
        y0 = Math.min(y0, py - r);
        y1 = Math.max(y1, py + r);
      }
      const disi = arkada || x1 < 0 || x0 > W || y1 < 0 || y0 > H;
      b.classList.toggle('disi', disi);
      if (disi) return;
      b.style.transform = `translate(${x0.toFixed(1)}px, ${y0.toFixed(1)}px)`;
      b.style.width = `${(x1 - x0).toFixed(1)}px`;
      b.style.height = `${(y1 - y0).toFixed(1)}px`;
    });
  };
  const turHedefi = (i: number): { x: number; y: number } => {
    const sp0 = duzen.sapaklar[0];
    switch (i) {
      case 0:
        return ekranda(tmp2.copy(etiketler.hakkimdaPano.position));
      case 1:
        return ekranda(tmp2.set(0, 0, sY + 8));
      case 2:
        return sp0 ? ekranda(tmp2.set(sp0.tabela.x, 3.2, sp0.tabela.z)) : { x: W / 2, y: H / 2 };
      case 3: {
        const og = sp0?.ogeler[0];
        return og ? ekranda(tmp2.set(og.merkez.x, 2.4, og.merkez.z)) : { x: W / 2, y: H / 2 };
      }
      default: {
        const r = arayuz.kusDugmesi.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      }
    }
  };

  // ── Başlangıç ──
  boyut();
  kademeUygula(kademe);
  modDegisti('ana', null);
  let poz: Poz = acilis.surer ? hedefPoz({ ...g, mod: 'kus' }, duzen, W / H) : hedefPoz(g, duzen, W / H);
  if (acilis.surer) {
    acilis.hiz = acilisGoruldu(() => sessionStorage) ? ACILIS.ikinciKezHiz : 1;
    arayuz.perde.goster();
    sahne.background = karanlik.clone();
    kok.dataset.acilis = 'surer';
  } else {
    kol.hemenGoster();
    kok.dataset.acilis = 'bitti';
    if (derin.oge) bekleyenAlma = { ...derin.oge, zaman: performance.now() + 300 };
    else if (!turGoruldu() && !location.hash) setTimeout(() => !durdu && turAc(), 600);
  }
  if (location.hash) sonAdres = location.hash;

  const ray = new Raycaster();
  const zemin = new Plane(new Vector3(0, 1, 0), 0);
  const zeminNoktasi = new Vector3();
  const ndc = new Vector2();
  const sureler: number[] = [];
  let onceki = 0;
  let muhZaman = 0;
  let isikOrani = acilis.surer ? 0 : 1;
  /** ilk karede bütün canlı ekranlar bir kez çizilir (uzaktakiler boş kalmasın) */
  let ilkEkranlar = true;
  /** düğmeler yalnızca kamera ya da etiketler değişince yeniden konumlanır */
  const sonPoz = { k: '' };

  const dongu = (simdi: number) => {
    if (durdu) return;
    raf = requestAnimationFrame(dongu);
    if (demo.acik) {
      onceki = simdi;
      return;
    }
    const dt = onceki ? Math.min(0.033, (simdi - onceki) / 1000) : 0;
    const kareSuresi = onceki ? simdi - onceki : 0;
    onceki = simdi;
    const jsBas = performance.now();

    // Açılış
    let cephe: number | null = null;
    let ledler = true;
    if (acilis.surer) {
      if (!acilis.bas) acilis.bas = simdi;
      acilis.t = ((simdi - acilis.bas) / 1000) * acilis.hiz;
      const k = acilisKaresi(acilis.t);
      arayuz.perde.opaklik(k.perde);
      isikOrani = k.isik;
      cephe = k.yolCephesi;
      ledler = k.ledler;
      (sahne.background as Color).copy(karanlik).lerp(arka, isikOrani);
      if (k.bitti) {
        acilisBitir();
        isikOrani = 1;
      }
    }
    if (bekleyenAlma && simdi >= bekleyenAlma.zaman) {
      tasima = al(bekleyenAlma.bi, bekleyenAlma.i);
      bekleyenAlma = null;
    }

    // Kamera: s ve u yumuşar (prototip: oran 5), kamera hedef poza üstel yaklaşır
    const a = azHareket ? 1 : Math.min(1, dt * 5);
    sY += (g.s - sY) * a;
    uY += (g.u - uY) * a;
    const hedef = hedefPoz({ mod: g.mod, s: sY, u: uY, bi: g.bi }, duzen, W / H);
    const oran = azHareket ? 1e6 : acilis.surer ? KAMERA_ORAN.acilis : g.mod === 'kus' ? KAMERA_ORAN.kus : KAMERA_ORAN.normal;
    poz = yaklas(poz, hedef, dt || 1 / 60, oran);
    kamera.position.set(poz.konum.x, poz.konum.y, poz.konum.z);
    kamera.lookAt(poz.hedef.x, poz.hedef.y, poz.hedef.z);
    const sa = sisAraligi(poz.konum.y);
    sis.near = sa.yakin;
    sis.far = sa.uzak;
    gunes.target.position.set(poz.hedef.x, 0, poz.hedef.z);
    gunes.position.set(poz.hedef.x - 22, 30, poz.konum.z - 26);

    // Işıklar (açılışta yükselir; fener açıkken ortam kararır)
    if (fenerAcik && !acilis.surer) {
      ndc.set((imlec.x / W) * 2 - 1, -(imlec.y / H) * 2 + 1);
      ray.setFromCamera(ndc, kamera);
      if (ray.ray.intersectPlane(zemin, zeminNoktasi)) fener.position.set(zeminNoktasi.x, 3, zeminNoktasi.z);
      fener.intensity = ISIK.fener;
      gok.intensity = gunes.intensity = ISIK.fenerliOrtam;
    } else {
      fener.intensity = 0;
      gok.intensity = ISIK.gok * isikOrani;
      gunes.intensity = ISIK.gunes * isikOrani;
    }

    if (Math.abs(panoOpaklik - panoHedefOpaklik) > 0.003) {
      panoOpaklik += (panoHedefOpaklik - panoOpaklik) * Math.min(1, azHareket ? 1 : dt * 8);
      etiketler.panoOpakligi(panoOpaklik);
    }
    canli.guncelle(dt, simdi, { cephe, vurgu, ledler: ledler && (!acilis.surer || acilis.t > ACILIS.led), hazir: !acilis.surer });
    etiketler.ekranlariGuncelle(simdi / 1000, ekranUzakligi, ilkEkranlar);
    ilkEkranlar = false;
    renderer.render(sahne, kamera);

    // Robot kol ve detay kartı
    const ko = kol.kare(dt, {
      W,
      H,
      simdi,
      imlec,
      sonHareket,
      acilis: { surer: acilis.surer, t: acilis.t },
      rehberHedefi: arayuz.tur.durum.acik ? turHedefi(arayuz.tur.durum.i) : null,
      tasima,
      cipEkran,
      muhendis,
    });
    tasima = ko.tasima;
    if (ko.kartAcildi && tasima) {
      arayuz.kart.doldur(site.bolumler[tasima.bi]!.ogeler[tasima.i]!, site.bolumler[tasima.bi]!, g.mod === 'sapak');
      arayuz.kart.goster(kartOdakla);
      kartOdakla = false;
    }
    if (tasima?.evre === 'tut') arayuz.kart.konumla(ko.uc.x, ko.uc.y, W, H);
    else if (arayuz.kart.acik) arayuz.kart.gizle();
    if (arayuz.tur.durum.acik) {
      const th = turHedefi(arayuz.tur.durum.i);
      arayuz.tur.isaretKonumla(th.x, th.y);
    }
    const pozAnahtari = `${poz.konum.x.toFixed(3)},${poz.konum.y.toFixed(3)},${poz.konum.z.toFixed(3)},${poz.hedef.x.toFixed(3)},${poz.hedef.z.toFixed(3)},${g.mod},${g.bi},${W},${H},${acilis.surer}`;
    if (pozAnahtari !== sonPoz.k) {
      sonPoz.k = pozAnahtari;
      hedefleriKonumla();
    }

    // Adres (history.replaceState: geçmişe kayıt eklenmez, Geri siteden çıkar)
    const acikOge = tasima?.evre === 'tut' ? site.bolumler[tasima.bi]!.ogeler[tasima.i]!.id : null;
    const adres = adresParcasi(g, bolumIdleri, acikOge);
    if (adres !== sonAdres && !acilis.surer) {
      sonAdres = adres;
      history.replaceState(history.state, '', `${location.pathname}${location.search}${adres}`);
    }

    // Mühendis paneli (saniyede ~8 kez)
    fps = fps * 0.92 + (dt > 0 ? 1 / dt : 60) * 0.08;
    if (muhendis && simdi - muhZaman > 120) {
      muhZaman = simdi;
      const mh = m.muhendis;
      const d = (x: number) => ((x * 180) / Math.PI).toFixed(1).padStart(6);
      const sat = (ad: string, deger: string) => `${ad.padEnd(12)}${deger.padStart(7)}`;
      const inf = renderer.info.render;
      arayuz.muh.yaz(
        [
          `<b>${mh.baslik}</b>`,
          sat(mh.durum, ko.durum),
          sat(mh.omuz, `${d(ko.ik.t1)}°`),
          sat(mh.dirsek, `${d(ko.ik.t2)}°`),
          sat(mh.mast, `${(ko.direkY - 34).toFixed(0)} px`),
          sat(mh.araba, `${ko.tasiyiciX.toFixed(0)} px`),
          sat(mh.erisim, ko.ik.ulasildi ? mh.evet : mh.sinir),
          '',
          sat(mh.kamera, mh.modlar[g.mod]),
          sat(mh.konum, (g.mod === 'sapak' ? uY : sY).toFixed(1)),
          sat(mh.sinyal, String(canli.aktifDarbe())),
          sat(mh.fps, fps.toFixed(0)),
          sat(mh.cizim, String(inf.calls)),
          sat(mh.ucgen, String(inf.triangles)),
        ].join('\n'),
      );
    }

    // Kalite kademesi: yalnızca kamera hareket ederken çizilen kareler ölçülür
    if (!acilis.surer && kareSuresi > 0 && pozFarki(poz, hedef) > 0.02) {
      sureler.push(kareSuresi);
      if (sureler.length >= OLCUM.kareSayisi) {
        const karar = kademeKarari(kademe, sureler);
        sureler.length = 0;
        if (karar.tur === 'dusur') kademeUygula(karar.yeni);
        else if (karar.tur === 'duz-oner') kok.dataset.duzOner = '1';
      }
    }
    const yaz = (ad: string, deger: string) => {
      if (kok.dataset[ad] !== deger) kok.dataset[ad] = deger;
    };
    yaz('s', sY.toFixed(2));
    yaz('cizim', String(renderer.info.render.calls));
    yaz('ucgen', String(renderer.info.render.triangles));
    yaz('acikKart', acikOge ?? '');
    yaz('panoOpaklik', panoOpaklik.toFixed(2));
    if (acilis.surer) yaz('acilisT', acilis.t.toFixed(1));
    kok.dataset.kareJs = (performance.now() - jsBas).toFixed(2);
  };

  // İlk kare hazır olsun (giris.ts sonra görünür yapar)
  dongu(performance.now());

  return {
    duraklat() {
      durdu = true;
      cancelAnimationFrame(raf);
      tasima = birak(tasima);
      arayuz.terminal.kapat();
    },
    devam() {
      if (!durdu) return;
      durdu = false;
      onceki = 0;
      raf = requestAnimationFrame(dongu);
    },
    yokEt() {
      durdu = true;
      cancelAnimationFrame(raf);
      for (const [h, t, f, s] of dinleyiciler) h.removeEventListener(t, f, s);
      demo.yokEt();
      for (const b of dugmeler) b.remove();
      kart.yokEt();
      etiketler.yokEt();
      canli.yokEt();
      malzemeler.yokEt();
      ortam.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      for (const ad of ['kademe', 's', 'mod', 'cizim', 'ucgen', 'acikKart', 'acilis', 'acilisT', 'kareJs', 'duzOner', 'panoOpaklik']) delete kok.dataset[ad];
    },
  };
}
