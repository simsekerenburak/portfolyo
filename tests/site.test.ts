// SiteVerisi dönüşümü (src/icerik/site.ts), tarih biçimi (src/icerik/bicim.ts) ve CV verisi (src/cv/veri.ts).
// Gizlilik (CLAUDE.md §0.7): Kapsam stajında yalnızca "uzun dönem staj: gömülü sistemler ve mobil" yazar.
import { describe, expect, it } from 'vitest';
import { asciiAd, cvVerisiKur } from '../src/cv/veri';
import { doldur, stajTarihi } from '../src/icerik/bicim';
import { kimlikCoz, okunurAdres, siraliProjeler, siteVerisiKur, type ProjeKaydi } from '../src/icerik/site';
import { siteGirdisi } from './yardimci/icerik';

const TR = siteVerisiKur(siteGirdisi('tr'));
const EN = siteVerisiKur(siteGirdisi('en'));
const bolum = (v: typeof TR, id: string) => v.bolumler.find((b) => b.id === id)!;

describe('bicim: staj tarihi', () => {
  it.each([
    ['2026-09', undefined, 'tr', 'site', 'Eylül 2026 →'],
    ['2026-09', undefined, 'tr', 'cv', 'Eylül 2026 – devam'],
    ['2026-09', undefined, 'en', 'cv', 'Sep 2026 – present'],
    ['2026-08', '2026-09', 'tr', 'site', 'Ağu–Eyl 2026'],
    ['2026-07', '2026-08', 'en', 'cv', 'Jul–Aug 2026'],
    ['2026-07', '2026-07', 'tr', 'site', 'Temmuz 2026'],
    ['2025-12', '2026-01', 'tr', 'site', 'Ara 2025–Oca 2026'],
  ] as const)('%s → %s (%s, %s) = %s', (a, b, dil, bicim, beklenen) => {
    expect(stajTarihi(a, b, dil, bicim)).toBe(beklenen);
  });

  it('geçersiz tarih hata verir', () => {
    expect(() => stajTarihi('2026-13', undefined, 'tr')).toThrow();
  });

  it('doldur: kalıbı değerlerle doldurur, bilinmeyeni bırakır', () => {
    expect(doldur('{ad} sapağı, {sayi} {birim}', { ad: 'Projeler', sayi: 8, birim: 'proje' })).toBe('Projeler sapağı, 8 proje');
    expect(doldur('{x} {y}', { x: 1 })).toBe('1 {y}');
  });
});

describe('site: yardımcılar', () => {
  it('kimlikCoz', () => {
    expect(kimlikCoz('tr/yildiz-takip')).toEqual({ dil: 'tr', slug: 'yildiz-takip' });
    expect(() => kimlikCoz('de/x')).toThrow();
    expect(() => kimlikCoz('tr/Buyuk')).toThrow();
  });

  it('siraliProjeler: sıraya dizer, aynı sıra build’i durdurur', () => {
    const k = (slug: string, sira: number) => ({ slug, veri: { sira } }) as unknown as ProjeKaydi;
    expect(siraliProjeler([k('b', 2), k('a', 1)]).map((p) => p.slug)).toEqual(['a', 'b']);
    expect(() => siraliProjeler([k('a', 1), k('b', 1)])).toThrow(/Aynı sıra/);
  });

  it('okunurAdres: https://, www. ve son eğik çizgi atılır, yüzde kodlaması çözülür', () => {
    expect(okunurAdres('https://www.linkedin.com/in/burak-eren-%C5%9Fim%C5%9Fek-/')).toBe('linkedin.com/in/burak-eren-şimşek-');
    expect(okunurAdres('https://github.com/simsekerenburak')).toBe('github.com/simsekerenburak');
  });
});

describe('siteVerisiKur', () => {
  it('dört bölüm sapak sırasıyla; öğe sayıları içerikle aynı', () => {
    expect(TR.bolumler.map((b) => b.id)).toEqual(['projeler', 'stajlar', 'yetkinlikler', 'belgeler']);
    expect(TR.bolumler.map((b) => b.ogeler.length)).toEqual([8, 3, 5, 7]);
    expect(TR.sayilar).toEqual({ proje: 8, staj: 3, sertifika: 6, hackathon: 1 });
  });

  it('kimlikler <bölüm>-<öğe> biçiminde ve benzersiz; iki dilde aynı', () => {
    const idler = TR.bolumler.flatMap((b) => b.ogeler.map((o) => o.id));
    expect(new Set(idler).size).toBe(idler.length);
    for (const id of idler) expect(id).toMatch(/^(projeler|stajlar|yetkinlikler|belgeler)-[a-z0-9-]+$/);
    expect(EN.bolumler.flatMap((b) => b.ogeler.map((o) => o.id))).toEqual(idler);
  });

  it('Hakkımda: prototipteki üç satır + şemadaki ek cümle', () => {
    expect(TR.hakkimda.ad).toBe('Burak Eren Şimşek');
    expect(TR.hakkimda.satirlar).toEqual(['Sivas Cumhuriyet Üniversitesi, 4. sınıf.', 'STM32 ve ESP32 ile gömülü sistemler,', 'yapay zekâyla buluşan projeler.']);
    expect(TR.hakkimda.tanitim).toMatch(/projeler\. Şu an Kapsam Elektromekanik’te uzun dönem stajdayım\.$/);
  });

  it('staj üst satırı: tarih · şehir (prototip biçimi)', () => {
    expect(bolum(TR, 'stajlar').ogeler.map((o) => o.ustSatir)).toEqual(['Eylül 2026 → · Sivas', 'Ağu–Eyl 2026 · Hatay', 'Tem–Ağu 2026 · Antakya']);
    expect(bolum(TR, 'stajlar').ogeler.map((o) => o.devam)).toEqual([true, false, false]);
  });

  it('GİZLİLİK: Kapsam kaydı yalnızca izin verilen bilgiyi taşır (iki dilde)', () => {
    expect(bolum(TR, 'stajlar').ogeler[0]).toEqual({
      id: 'stajlar-kapsam',
      kisaAd: 'Kapsam',
      baslik: 'Kapsam Elektromekanik',
      ustSatir: 'Eylül 2026 → · Sivas',
      aciklama: 'Uzun dönem staj: gömülü sistemler ve mobil.',
      etiketler: ['Gömülü sistemler', 'Mobil'],
      devam: true,
    });
    expect(bolum(EN, 'stajlar').ogeler[0]!.aciklama).toBe('Long-term internship: embedded systems and mobile.');
  });

  it('yetkinlik: üst satır "Seviye: …", açıklama "Kanıt: …", seviye 1–3', () => {
    const g = bolum(TR, 'yetkinlikler').ogeler[0]!;
    expect(g.ustSatir).toBe('Seviye: İleri');
    expect(g.aciklama).toBe(`Kanıt: ${g.kanit}`);
    expect(bolum(TR, 'yetkinlikler').ogeler.map((o) => o.seviye)).toEqual([3, 2, 2, 1, 1]);
    expect(bolum(EN, 'yetkinlikler').ogeler.map((o) => o.seviyeAdi)).toEqual(['Advanced', 'Intermediate', 'Intermediate', 'Basic', 'Basic']);
  });

  it('belge: açıklamaya "Doğrulama: <no>" eklenir; şema metni numarasız', () => {
    const b = bolum(TR, 'belgeler').ogeler;
    expect(b[2]!.aciklama).toBe('Doğrulama: 912010295');
    expect(b[4]!.aciklama).toBe('Doğrulama: CERT-094BCBC0');
    expect(b[4]!.metin).toBe('');
    expect(b[6]!.aciklama).toBe('25,5 saatlik eğitim. Doğrulama: UC-593389b9-5056-430c-9ac2-48217381e84d');
    expect(b.map((o) => o.rozet)).toEqual(['NASA', 'CV', 'BTK', 'TYZA', 'AI', 'HW', 'U']);
    expect(b[1]!.demo).toEqual({ tur: 'cv', ad: 'Özgeçmişi aç' });
  });

  it('iletişim adresleri okunur hâlde', () => {
    expect(TR.iletisim.githubYazi).toBe('github.com/simsekerenburak');
    expect(TR.iletisim.linkedinYazi).toBe('linkedin.com/in/burak-eren-şimşek-');
  });
});

describe('cvVerisiKur', () => {
  const CV_TR = cvVerisiKur(siteGirdisi('tr'));
  const CV_EN = cvVerisiKur(siteGirdisi('en'));

  it('dosya adları: Burak-Eren-Simsek-CV ve -EN', () => {
    expect(asciiAd('Burak Eren Şimşek')).toBe('Burak-Eren-Simsek');
    expect(asciiAd('Çağrı Gül İnce Öz Ünal')).toBe('Cagri-Gul-Ince-Oz-Unal');
    expect(CV_TR.dosyaAdi).toBe('Burak-Eren-Simsek-CV');
    expect(CV_EN.dosyaAdi).toBe('Burak-Eren-Simsek-CV-EN');
  });

  it('eğitim: mezuniyet yılı yok, "4. sınıf · devam ediyor"', () => {
    expect(CV_TR.egitim).toEqual({ baslik: 'Sivas Cumhuriyet Üniversitesi', meta: '4. sınıf · devam ediyor', metin: 'Bilgisayar Mühendisliği lisans' });
    expect(JSON.stringify(CV_TR.egitim)).not.toMatch(/20\d\d/);
    expect(CV_EN.egitim.meta).toBe('4th year · ongoing');
  });

  it('hiçbir yerde ok (→) yok: devam eden staj "– devam" / "– present"', () => {
    expect(JSON.stringify(CV_TR)).not.toContain('→');
    expect(JSON.stringify(CV_EN)).not.toContain('→');
    expect(CV_TR.deneyim[0]!.meta).toBe('Eylül 2026 – devam · Sivas');
    expect(CV_EN.deneyim[0]!.meta).toBe('Sep 2026 – present · Sivas');
  });

  it('Kapsam CV’de de sitedeki kadar: başka ayrıntı yok', () => {
    expect(CV_TR.deneyim[0]).toEqual({ baslik: 'Kapsam Elektromekanik', meta: 'Eylül 2026 – devam · Sivas', metin: 'Uzun dönem staj: gömülü sistemler ve mobil.' });
  });

  it('8 proje, 5 yetkinlik, 6 belge (Özgeçmiş kartı CV’de yok); EN çevirileri', () => {
    expect(CV_TR.projeler).toHaveLength(8);
    expect(CV_TR.yetkinlikler.map((y) => y.seviye)).toEqual(['İleri', 'Orta', 'Orta', 'Temel', 'Temel']);
    expect(CV_TR.belgeler.map((b) => b.baslik)).toEqual(['NASA Space Apps Challenge 2026', 'Yapay Zekâ ile İçerik Üretimi', 'Yapay Zeka için Python', 'Yapay Zekaya İlk Adım', 'Data Science & ML Bootcamp', 'Flutter & Dart']);
    expect(CV_EN.projeler[0]!.baslik).toBe('Autonomous Star Tracking System');
    expect(CV_EN.basliklar.belge).toBe('Certificates & events');
  });
});
