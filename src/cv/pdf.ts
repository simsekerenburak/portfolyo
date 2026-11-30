// CV → PDF (pdfmake 0.2.23, tarayıcıda). Yalnızca "PDF indir"e basılınca iner (src/cv/indir.ts).
// Font: pdfmake'in kendi Roboto'su (vfs_fonts; Latin Extended-A içerir: ş ğ ı İ Ş Ğ). İki sayfaya sığdırma
// zorlaması yok (Burak, 2026-11-30): içerik ne kadarsa o kadar sayfa. Düzen prototipteki cvPdfUret ile aynı.
import type { CvSatiri, CvVerisi } from './veri';

const YESIL = '#0F3B2A';
const BAKIR = '#C2561A';
const GRI = '#67625C';
/** A4 eni (595 pt) − iki yan kenar (48 pt) */
const EN = 499;

export function pdfTanimi(v: CvVerisi): Record<string, unknown> {
  const tr = v.dil === 'tr';
  const buyuk = (t: string) => (tr ? t.toLocaleUpperCase('tr') : t.toUpperCase());
  const cizgi = (renk: string, kalinlik: number) => ({ canvas: [{ type: 'line', x1: 0, y1: 0, x2: EN, y2: 0, lineWidth: kalinlik, lineColor: renk }] });
  const bas = (t: string) => ({
    stack: [{ text: buyuk(t), bold: true, fontSize: 9, color: YESIL, characterSpacing: 1.3 }, cizgi('#CFD8D2', 0.6)],
    margin: [0, 13, 0, 4],
    headlineLevel: 1,
  });
  const satir = (s: CvSatiri) => ({
    unbreakable: true,
    margin: [0, 4, 0, 4],
    stack: [
      { columns: [{ text: s.baslik, bold: true, fontSize: 10.5 }, { text: s.meta, width: 'auto', fontSize: 8.5, color: GRI, margin: [8, 1.5, 0, 0] }] },
      ...(s.metin ? [{ text: s.metin, margin: [0, 1.5, 0, 0] }] : []),
      ...(s.etiketler?.length ? [{ text: s.etiketler.join(' · '), fontSize: 8.5, color: '#5A6B62', margin: [0, 1.5, 0, 0] }] : []),
    ],
  });
  const bag = (text: string, link: string) => ({ text, link });
  return {
    pageSize: 'A4',
    pageMargins: [48, 46, 48, 44],
    info: { title: v.belgeBasligi, author: v.ad },
    defaultStyle: { font: 'Roboto', fontSize: 10, lineHeight: 1.22, color: '#1D1D1B' },
    // Bölüm başlığı sayfanın en altında tek başına kalmasın
    pageBreakBefore: (dugum: { headlineLevel?: number }, sonrakiler: unknown[]) => dugum.headlineLevel === 1 && sonrakiler.length === 0,
    content: [
      {
        columns: [
          { stack: [{ text: v.ad, fontSize: 23, bold: true, color: YESIL }, { text: v.unvan, fontSize: 11.5, bold: true, color: BAKIR, margin: [0, 2, 0, 0] }] },
          {
            width: 'auto',
            alignment: 'right',
            fontSize: 8.5,
            color: '#36322E',
            lineHeight: 1.3,
            stack: [bag(v.iletisim.eposta, `mailto:${v.iletisim.eposta}`), bag(v.iletisim.github.yazi, v.iletisim.github.adres), bag(v.iletisim.linkedin.yazi, v.iletisim.linkedin.adres), v.yer],
          },
        ],
      },
      { ...cizgi(BAKIR, 2.2), margin: [0, 7, 0, 0] },
      bas(v.basliklar.profil),
      { text: v.profil },
      bas(v.basliklar.egitim),
      satir(v.egitim),
      bas(v.basliklar.deneyim),
      ...v.deneyim.map(satir),
      bas(v.basliklar.proje),
      ...v.projeler.map(satir),
      bas(v.basliklar.yet),
      ...v.yetkinlikler.map((y) => ({
        unbreakable: true,
        margin: [0, 3, 0, 3],
        columns: [
          { width: 100, text: y.ad, bold: true, color: YESIL },
          { stack: [`${y.seviye ? `${y.seviye} · ` : ''}${y.araclar.join(', ')}`, ...(y.kanit ? [{ text: y.kanit, fontSize: 8.5, color: GRI, margin: [0, 1, 0, 0] }] : [])] },
        ],
      })),
      bas(v.basliklar.belge),
      ...v.belgeler.map(satir),
      { text: v.alt, alignment: 'center', fontSize: 7.5, color: '#8A847C', margin: [0, 16, 0, 0] },
    ],
  };
}

export async function cvPdf(v: CvVerisi): Promise<Blob> {
  const [{ default: pdfMake }, { default: vfs }] = await Promise.all([import('pdfmake/build/pdfmake.min.js'), import('pdfmake/build/vfs_fonts.js')]);
  pdfMake.vfs = vfs;
  return new Promise((tamam) => pdfMake.createPdf(pdfTanimi(v)).getBlob(tamam));
}
