// İçerik koleksiyonlarını sitenin TEK veri yapısına (SiteVerisi) çevirir. Saf: koleksiyonu okumaz
// (o iş koleksiyonlar.ts'te), yalnızca dönüştürür (tests/site.test.ts).
//
// Aynı SiteVerisi üç yerde kullanılır, böylece metin tek kaynaktan gelir (CLAUDE.md §3.3):
//   1) Şema görünümü (yedek sayfa, SemaGorunumu.astro): HTML olarak basılır, arama motorları buradan okur.
//   2) 3D sahne: sayfadaki JSON adasından (src/pcb/veri.ts) okur: çip etiketleri, tabelalar, detay kartı, terminal.
//   3) CV (src/cv/veri.ts): build'de /cv/<dil>.json olarak yazılır, PDF/Word tıklanınca tarayıcıda üretilir.
import { METINLER, type Dil } from '../i18n';
import { KISI, TAM_AD } from '../kisi';
import { stajTarihi } from './bicim';
import type { Belge, Demo, EkranTuru, Proje, Staj, Yetkinlik } from './sema';

/** Sapakların sırası (CLAUDE.md §3.1): Projeler sol, Stajlar sağ, Yetkinlikler sol, Belgeler sağ. */
export const BOLUMLER = ['projeler', 'stajlar', 'yetkinlikler', 'belgeler'] as const;
export type BolumId = (typeof BOLUMLER)[number];

/** Bir öğe (proje, staj, yetkinlik alanı, belge): 3D'de küçük bir çip, şemada bir kart. */
export interface Oge {
  /** sayfa kimliği: "projeler-yildiz-takip" (şemadaki <article id>, 3D derin linki) */
  id: string;
  /** 3D çip etiketi, terminal listesi */
  kisaAd: string;
  baslik: string;
  /** üst satır: "2026 · takım projesi", "Eylül 2026 → · Sivas", "Seviye: İleri" */
  ustSatir: string;
  /** detay kartının ve CV'nin açıklaması ("Kanıt: …", "… Doğrulama: …" dahil); boş olabilir */
  aciklama: string;
  etiketler: string[];
  ekran?: EkranTuru;
  demo?: Demo;
  /** yetkinlik: 1 Temel · 2 Orta · 3 İleri */
  seviye?: 1 | 2 | 3;
  seviyeAdi?: string;
  /** yetkinlik: kanıt metni, "Kanıt:" öneki olmadan (şemada) */
  kanit?: string;
  /** belge: açıklamanın doğrulama numarası olmayan kısmı (şemada numara ayrı satırda, Kopyala düğmesiyle) */
  metin?: string;
  dogrulamaNo?: string;
  rozet?: string;
  /** staj: devam ediyor mu (şemadaki zaman çizelgesinde parlayan nokta) */
  devam?: boolean;
}

export interface Bolum {
  id: BolumId;
  ad: string;
  /** "proje", "staj", "alan", "belge" (tabelada "8 proje") */
  birim: string;
  /** şemadaki giriş cümlesi */
  alt: string;
  ogeler: Oge[];
}

export interface SiteVerisi {
  surum: 2;
  dil: Dil;
  hakkimda: {
    ad: string;
    unvan: string;
    /** 3D panosunun üç satırı */
    satirlar: string[];
    /** şemadaki tanıtım: satırlar + ek cümle */
    tanitim: string;
  };
  iletisim: {
    eposta: string;
    github: string;
    linkedin: string;
    /** adreslerin okunur hâli: "github.com/simsekerenburak" */
    githubYazi: string;
    linkedinYazi: string;
  };
  bolumler: Bolum[];
  sayilar: { proje: number; staj: number; sertifika: number; hackathon: number };
}

/** Koleksiyondan gelen bir proje: dosya adından slug + şemadan geçmiş veri. */
export interface ProjeKaydi {
  slug: string;
  veri: Proje;
}

/**
 * Koleksiyon kimliğini dil ve slug'a ayırır: "tr/yildiz-takip" → { dil: 'tr', slug: 'yildiz-takip' }.
 * Beklenmeyen bir yol (ör. dil klasörü dışında bir dosya) sessizce yutulmaz, build'i durdurur.
 */
export function kimlikCoz(id: string): { dil: Dil; slug: string } {
  const m = /^(tr|en)\/([a-z0-9]+(?:-[a-z0-9]+)*)$/.exec(id);
  if (!m) throw new Error(`Beklenmeyen proje kimliği "${id}": dosya src/content/projeler/<tr|en>/<slug>.md olmalı`);
  return { dil: m[1] as Dil, slug: m[2]! };
}

/** Sıraya göre (sira: 1 ilk). Aynı sıra iki kez geçerse build durur (sapaktaki yer belirsiz kalmasın). */
export function siraliProjeler(kayitlar: readonly ProjeKaydi[]): ProjeKaydi[] {
  const sirali = [...kayitlar].sort((a, b) => a.veri.sira - b.veri.sira);
  for (let i = 1; i < sirali.length; i++) {
    if (sirali[i]!.veri.sira === sirali[i - 1]!.veri.sira) {
      throw new Error(`Aynı sıra (${sirali[i]!.veri.sira}): ${sirali[i - 1]!.slug} ve ${sirali[i]!.slug}`);
    }
  }
  return sirali;
}

/** "https://www.linkedin.com/in/burak-eren-%C5%9Fim%C5%9Fek-/" → "linkedin.com/in/burak-eren-şimşek-" */
export function okunurAdres(adres: string): string {
  return decodeURIComponent(adres.replace(/^https:\/\/(www\.)?/, '').replace(/\/$/, ''));
}

export function projeOgesi({ slug, veri: p }: ProjeKaydi): Oge {
  return {
    id: `projeler-${slug}`,
    kisaAd: p.kisaAd,
    baslik: p.baslik,
    ustSatir: p.ustSatir,
    aciklama: p.aciklama,
    etiketler: [...p.etiketler],
    ...(p.ekran ? { ekran: p.ekran } : {}),
    ...(p.demo ? { demo: { ...p.demo } } : {}),
  };
}

export function stajOgesi(s: Staj, dil: Dil): Oge {
  return {
    id: `stajlar-${s.id}`,
    kisaAd: s.kisaAd,
    baslik: s.ad,
    ustSatir: `${stajTarihi(s.baslangic, s.bitis, dil)} · ${s.sehir}`,
    aciklama: s.aciklama,
    etiketler: [...s.etiketler],
    devam: s.bitis === undefined,
  };
}

/** Yetkinlik: üst satır "Seviye: İleri", açıklama "Kanıt: …" (prototipteki detay kartı). */
export function yetkinlikOgesi(a: Yetkinlik, dil: Dil): Oge {
  const m = METINLER[dil];
  const seviyeAdi = m.seviyeler[a.seviye - 1]!;
  return {
    id: `yetkinlikler-${a.id}`,
    kisaAd: a.kisaAd,
    baslik: a.ad,
    ustSatir: `${m.etiketler.seviye}: ${seviyeAdi}`,
    aciklama: `${m.etiketler.kanit}: ${a.kanit}`,
    etiketler: [...a.araclar],
    seviye: a.seviye,
    seviyeAdi,
    kanit: a.kanit,
  };
}

/** Belge: açıklama + "Doğrulama: <no>" (detay kartı ve CV), şemada numara ayrı. */
export function belgeOgesi(b: Belge, dil: Dil): Oge {
  const dogrulama = b.dogrulamaNo ? `${METINLER[dil].etiketler.dogrulama}: ${b.dogrulamaNo}` : '';
  return {
    id: `belgeler-${b.id}`,
    kisaAd: b.kisaAd,
    baslik: b.ad,
    ustSatir: b.ustSatir,
    aciklama: [b.aciklama ?? '', dogrulama].filter(Boolean).join(' '),
    etiketler: [...b.etiketler],
    metin: b.aciklama ?? '',
    rozet: b.rozet,
    ...(b.dogrulamaNo ? { dogrulamaNo: b.dogrulamaNo } : {}),
    ...(b.demo ? { demo: { ...b.demo } } : {}),
  };
}

export interface SiteGirdisi {
  dil: Dil;
  /** sıralı (siraliProjeler) */
  projeler: readonly ProjeKaydi[];
  stajlar: readonly Staj[];
  alanlar: readonly Yetkinlik[];
  belgeler: readonly Belge[];
}

export function siteVerisiKur(g: SiteGirdisi): SiteVerisi {
  const m = METINLER[g.dil];
  const bolum = (id: BolumId, ogeler: Oge[]): Bolum => ({ id, ad: m.bolumler[id].ad, birim: m.bolumler[id].birim, alt: m.bolumler[id].alt, ogeler });
  return {
    surum: 2,
    dil: g.dil,
    hakkimda: {
      ad: TAM_AD,
      unvan: m.hakkimda.unvan,
      satirlar: [...m.hakkimda.satirlar],
      tanitim: `${m.hakkimda.satirlar.join(' ')} ${m.hakkimda.ek}`,
    },
    iletisim: {
      eposta: KISI.eposta,
      github: KISI.github,
      linkedin: KISI.linkedin,
      githubYazi: okunurAdres(KISI.github),
      linkedinYazi: okunurAdres(KISI.linkedin),
    },
    bolumler: [
      bolum('projeler', g.projeler.map(projeOgesi)),
      bolum('stajlar', g.stajlar.map((s) => stajOgesi(s, g.dil))),
      bolum('yetkinlikler', g.alanlar.map((a) => yetkinlikOgesi(a, g.dil))),
      bolum('belgeler', g.belgeler.map((b) => belgeOgesi(b, g.dil))),
    ],
    sayilar: {
      proje: g.projeler.length,
      staj: g.stajlar.length,
      sertifika: g.belgeler.filter((b) => b.tur === 'sertifika').length,
      hackathon: g.belgeler.filter((b) => b.etiketler.includes('Hackathon')).length,
    },
  };
}
