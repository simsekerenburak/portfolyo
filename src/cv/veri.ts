// Özgeçmiş verisi (CLAUDE.md §7, Burak 2026-11-30): sitedeki içerikten üretilir, her build'de kendiliğinden güncel.
// Saf (tests/cv.test.ts). Build'de /cv/<dil>.json olarak yazılır (src/pages/cv/[dil].json.ts); tarayıcıda PDF
// (src/cv/pdf.ts, pdfmake) ve Word (src/cv/word.ts, docx) bu veriden, yalnızca düğmeye basılınca üretilir.
//
// Kurallar: eğitimde mezuniyet yılı YOK ("4. sınıf · devam ediyor"); devam eden stajda ok (→) yerine
// "– devam" / "– present"; Kapsam stajında sitedekinden fazla ayrıntı yok (aynı kayıttan gelir).
import { stajTarihi } from '../icerik/bicim';
import { siteVerisiKur, type SiteGirdisi } from '../icerik/site';
import { METINLER, type Dil } from '../i18n';

export interface CvSatiri {
  baslik: string;
  /** sağdaki küçük yazı: tarih, yer, tür */
  meta: string;
  metin?: string;
  etiketler?: string[];
}

export interface CvYetkinlik {
  ad: string;
  seviye: string;
  araclar: string[];
  kanit: string;
}

export interface CvVerisi {
  surum: 1;
  dil: Dil;
  ad: string;
  unvan: string;
  yer: string;
  iletisim: { eposta: string; github: { yazi: string; adres: string }; linkedin: { yazi: string; adres: string } };
  basliklar: { profil: string; egitim: string; deneyim: string; proje: string; yet: string; belge: string };
  profil: string;
  egitim: CvSatiri;
  deneyim: CvSatiri[];
  projeler: CvSatiri[];
  yetkinlikler: CvYetkinlik[];
  belgeler: CvSatiri[];
  alt: string;
  /** PDF/Word belge başlığı: "Burak Eren Şimşek · Özgeçmiş" */
  belgeBasligi: string;
  /** indirilen dosyanın adı (uzantısız): "Burak-Eren-Simsek-CV", "Burak-Eren-Simsek-CV-EN" */
  dosyaAdi: string;
}

/** Dosya adı için ASCII: "Burak Eren Şimşek" → "Burak-Eren-Simsek" (Türkçe harfler sadeleşir, boşluk → tire). */
export function asciiAd(ad: string): string {
  const harita: Record<string, string> = { ç: 'c', Ç: 'C', ğ: 'g', Ğ: 'G', ı: 'i', İ: 'I', ö: 'o', Ö: 'O', ş: 's', Ş: 'S', ü: 'u', Ü: 'U' };
  return ad
    .replace(/[çÇğĞıİöÖşŞüÜ]/g, (c) => harita[c]!)
    .replace(/[^A-Za-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function cvVerisiKur(g: SiteGirdisi): CvVerisi {
  const site = siteVerisiKur(g);
  const m = METINLER[g.dil];
  const c = m.cv;
  const bolum = (id: string) => site.bolumler.find((b) => b.id === id)!;
  return {
    surum: 1,
    dil: g.dil,
    ad: site.hakkimda.ad,
    unvan: site.hakkimda.unvan,
    yer: c.yer,
    iletisim: {
      eposta: site.iletisim.eposta,
      github: { yazi: site.iletisim.githubYazi, adres: site.iletisim.github },
      linkedin: { yazi: site.iletisim.linkedinYazi, adres: site.iletisim.linkedin },
    },
    basliklar: { ...c.basliklar },
    profil: c.profil,
    egitim: { baslik: c.egitim.okul, meta: c.egitim.durum, metin: c.egitim.bolum },
    deneyim: g.stajlar.map((s) => ({
      baslik: s.ad,
      meta: `${stajTarihi(s.baslangic, s.bitis, g.dil, 'cv')} · ${s.sehir}`,
      metin: s.aciklama,
    })),
    projeler: bolum('projeler').ogeler.map((o) => ({ baslik: o.baslik, meta: o.ustSatir, metin: o.aciklama, etiketler: [...o.etiketler] })),
    yetkinlikler: bolum('yetkinlikler').ogeler.map((o) => ({ ad: o.baslik, seviye: o.seviyeAdi ?? '', araclar: [...o.etiketler], kanit: o.kanit ?? '' })),
    // Özgeçmiş kartı (tur: cv) CV'nin kendisinde listelenmez
    belgeler: g.belgeler
      .filter((b) => b.tur !== 'cv')
      .map((b) => {
        const o = bolum('belgeler').ogeler.find((x) => x.id === `belgeler-${b.id}`)!;
        return { baslik: o.baslik, meta: o.ustSatir, metin: o.aciklama };
      }),
    alt: c.alt,
    belgeBasligi: `${site.hakkimda.ad} · ${c.baslik}`,
    // TR varsayılan dil: ek yok; EN "-EN" (Burak, 2026-11-30)
    dosyaAdi: `${asciiAd(site.hakkimda.ad)}-CV${g.dil === "en" ? "-EN" : ""}`,
  };
}
