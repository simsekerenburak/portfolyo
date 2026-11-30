// CV → Word (.docx, docx 9.16, tarayıcıda). Yalnızca "Word indir"e basılınca iner (src/cv/indir.ts).
// Düzen prototipteki cvWordUret ile aynı: A4, Calibri, bakır alt çizgili başlık, sağa dayalı tarih sütunu.
import type { CvSatiri, CvVerisi } from './veri';

export async function cvWord(v: CvVerisi): Promise<Blob> {
  const { Document, Packer, Paragraph, TextRun, TabStopType, BorderStyle, ExternalHyperlink, AlignmentType } = await import('docx');
  const tr = v.dil === 'tr';
  const YESIL = '0F3B2A';
  const BAKIR = 'C2561A';
  const GRI = '67625C';
  /** sağ sekme durağı: A4 eni (11906) − iki kenar (964) twip */
  const SAG = 9978;
  const buyuk = (t: string) => (tr ? t.toLocaleUpperCase('tr') : t.toUpperCase());
  const bas = (t: string) =>
    new Paragraph({
      spacing: { before: 260, after: 100 },
      keepNext: true,
      border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: 'CFD8D2', space: 2 } },
      children: [new TextRun({ text: buyuk(t), bold: true, size: 19, color: YESIL, characterSpacing: 30 })],
    });
  const satir = (s: CvSatiri) => {
    const r = [
      new Paragraph({
        keepNext: Boolean(s.metin || s.etiketler?.length),
        tabStops: [{ type: TabStopType.RIGHT, position: SAG }],
        spacing: { before: 120 },
        children: [new TextRun({ text: s.baslik, bold: true, size: 21 }), new TextRun({ text: `\t${s.meta}`, size: 17, color: GRI })],
      }),
    ];
    if (s.metin) r.push(new Paragraph({ keepNext: Boolean(s.etiketler?.length), spacing: { before: 30 }, children: [new TextRun({ text: s.metin, size: 20 })] }));
    if (s.etiketler?.length) r.push(new Paragraph({ spacing: { before: 20 }, children: [new TextRun({ text: s.etiketler.join(' · '), size: 17, color: '5A6B62' })] }));
    return r;
  };
  const bag = (adres: string, yazi: string) => new ExternalHyperlink({ link: adres, children: [new TextRun({ text: yazi, size: 18, color: '36322E' })] });
  const ayrac = () => new TextRun({ text: '  ·  ', size: 18, color: GRI });
  const icerik = [
    new Paragraph({ children: [new TextRun({ text: v.ad, bold: true, size: 46, color: YESIL })] }),
    new Paragraph({ spacing: { after: 60 }, children: [new TextRun({ text: v.unvan, bold: true, size: 22, color: BAKIR })] }),
    new Paragraph({
      border: { bottom: { style: BorderStyle.SINGLE, size: 18, color: BAKIR, space: 6 } },
      spacing: { after: 60 },
      children: [
        bag(`mailto:${v.iletisim.eposta}`, v.iletisim.eposta),
        ayrac(),
        bag(v.iletisim.github.adres, v.iletisim.github.yazi),
        ayrac(),
        bag(v.iletisim.linkedin.adres, v.iletisim.linkedin.yazi),
        new TextRun({ text: `  ·  ${v.yer}`, size: 18, color: GRI }),
      ],
    }),
    bas(v.basliklar.profil),
    new Paragraph({ children: [new TextRun({ text: v.profil, size: 20 })] }),
    bas(v.basliklar.egitim),
    ...satir(v.egitim),
    bas(v.basliklar.deneyim),
    ...v.deneyim.flatMap(satir),
    bas(v.basliklar.proje),
    ...v.projeler.flatMap(satir),
    bas(v.basliklar.yet),
    ...v.yetkinlikler.flatMap((y) => {
      const r = [
        new Paragraph({
          keepNext: Boolean(y.kanit),
          tabStops: [{ type: TabStopType.LEFT, position: 2200 }],
          spacing: { before: 80 },
          children: [
            new TextRun({ text: y.ad, bold: true, size: 20, color: YESIL }),
            new TextRun({ text: `\t${y.seviye ? `${y.seviye} · ` : ''}${y.araclar.join(', ')}`, size: 20 }),
          ],
        }),
      ];
      if (y.kanit) r.push(new Paragraph({ indent: { left: 2200 }, children: [new TextRun({ text: y.kanit, size: 17, color: GRI })] }));
      return r;
    }),
    bas(v.basliklar.belge),
    ...v.belgeler.flatMap(satir),
    new Paragraph({ spacing: { before: 280 }, alignment: AlignmentType.CENTER, children: [new TextRun({ text: v.alt, size: 16, color: '8A847C' })] }),
  ];
  const belge = new Document({
    creator: v.ad,
    title: v.belgeBasligi,
    styles: { default: { document: { run: { font: 'Calibri' }, paragraph: { spacing: { line: 276 } } } } },
    sections: [{ properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 907, bottom: 850, left: 964, right: 964 } } }, children: icerik }],
  });
  return Packer.toBlob(belge);
}
