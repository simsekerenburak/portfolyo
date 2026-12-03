// Kalıp doldurma: "{ad} sapağı, {sayi} {birim}" → "Projeler sapağı, 8 proje". i18n'i içe AKTARMAZ (3D parçasına
// iki dilin bütün metinleri girmesin). Bilinmeyen anahtar olduğu gibi kalır.
export function doldur(kalip: string, degerler: Record<string, string | number>): string {
  return kalip.replace(/\{(\w+)\}/g, (tum, ad: string) => (ad in degerler ? String(degerler[ad]) : tum));
}
