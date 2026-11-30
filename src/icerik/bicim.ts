// Ortak biçimlendirme: ay hassasiyetli tarihler.
// Ay adları i18n dosyalarında (aylar.uzun / aylar.kisa): tarayıcının ya da Node'un Intl verisine
// bağlı kalmasın diye (ICU sürümü değişince "Eyl" → "Eylül" gibi sessiz kaymalar olmasın).
import { METINLER, type Dil } from '../i18n';

/** "2026-09" → { yil: 2026, ay: 9 } (ay 1..12). Biçim şemada da denetlenir; burada ikinci emniyet. */
export function ayCoz(tarih: string): { yil: number; ay: number } {
  const m = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(tarih);
  if (!m) throw new Error(`Geçersiz ay tarihi "${tarih}": "YYYY-AA" biçiminde olmalı`);
  return { yil: Number(m[1]), ay: Number(m[2]) };
}

function ayAdi(ay: number, dil: Dil, bicim: 'uzun' | 'kisa'): string {
  return METINLER[dil].aylar[bicim][ay - 1]!;
}

/**
 * Staj tarihi (prototipteki biçim, CLAUDE.md §7):
 *   bitiş yok     → site: "Eylül 2026 →"        CV: "Eylül 2026 – devam"  (EN: "Sep 2026 – present")
 *   aynı ay       → "Eylül 2026"
 *   aynı yıl      → "Ağu–Eyl 2026"              (yıl bir kez, aralık çizgisi boşluksuz)
 *   farklı yıllar → "Ara 2025–Oca 2026"
 * CV'de ok işareti (→) kullanılmaz: Word/PDF'te "– devam" / "– present" yazar (Burak, 2026-11-30).
 */
export function stajTarihi(baslangic: string, bitis: string | undefined, dil: Dil, bicim: 'site' | 'cv' = 'site'): string {
  const t = METINLER[dil].stajTarihi;
  const a = ayCoz(baslangic);
  if (bitis === undefined) {
    const bas = `${ayAdi(a.ay, dil, t.devamAy === 'kisa' ? 'kisa' : 'uzun')} ${a.yil}`;
    return bicim === 'cv' ? `${bas} ${t.cvDevam}` : `${bas} ${t.devam}`;
  }
  const b = ayCoz(bitis);
  if (a.yil === b.yil && a.ay === b.ay) return `${ayAdi(a.ay, dil, 'uzun')} ${a.yil}`;
  if (a.yil === b.yil) return `${ayAdi(a.ay, dil, 'kisa')}–${ayAdi(b.ay, dil, 'kisa')} ${a.yil}`;
  return `${ayAdi(a.ay, dil, 'kisa')} ${a.yil}–${ayAdi(b.ay, dil, 'kisa')} ${b.yil}`;
}

/** "{ad} sapağı, {sayi} {birim}" gibi kalıpları doldurur. Bilinmeyen anahtar olduğu gibi kalır. */
export function doldur(kalip: string, degerler: Record<string, string | number>): string {
  return kalip.replace(/\{(\w+)\}/g, (tum, ad: string) => (ad in degerler ? String(degerler[ad]) : tum));
}
