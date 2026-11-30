// CV indirme (şema görünümündeki "PDF indir" / "Word indir"). Bu modül ve kütüphaneler (pdfmake, docx) yalnızca
// düğmeye basılınca dinamik import() ile iner: ilk yükün bütçesine girmez (CLAUDE.md §2.2).
// Veri build'de üretilen /cv/<dil>.json'dan gelir (src/cv/veri.ts): sitedeki içerikle her zaman aynı.
import type { CvVerisi } from './veri';

export type CvTuru = 'pdf' | 'word';

/** Blob'u dosya olarak indirir (geçici <a download>). */
export function dosyaVer(ad: string, blob: Blob): void {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = ad;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

export async function cvIndir(tur: CvTuru, dil: 'tr' | 'en'): Promise<void> {
  const yanit = await fetch(`/cv/${dil}.json`);
  if (!yanit.ok) throw new Error(`CV verisi alınamadı (${yanit.status})`);
  const veri = (await yanit.json()) as CvVerisi;
  if (tur === 'pdf') {
    const { cvPdf } = await import('./pdf');
    dosyaVer(`${veri.dosyaAdi}.pdf`, await cvPdf(veri));
  } else {
    const { cvWord } = await import('./word');
    dosyaVer(`${veri.dosyaAdi}.docx`, await cvWord(veri));
  }
}
