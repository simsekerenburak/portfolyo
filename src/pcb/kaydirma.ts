// Sanal kaydırma girdisi (CLAUDE.md §5.8; M3: prototipteki ölçüler). Tekerlek, dokunma ve klavye "dy" birimine
// çevrilir; dy > 0 her zaman İLERİ demektir. Sayfanın kendisi kaymaz. Saf: DOM yok (tests/kaydirma.test.ts).
//
// Yön (Burak, 2026-11-30): tekerlek YUKARI = İLERİ (ters kaydırma, prototip). Tekerlekte deltaY < 0 yukarıdır,
// bu yüzden dy = −deltaY · birim. Dokunmada parmak AŞAĞI çekilince ileri gidilir (dy = Δy · birim), tekerlekle aynı his.

export const KAYDIRMA = {
  /** 1 piksellik tekerlek hareketi kaç birim: bir çentik (~100 px) → 4 birim (Burak, 2026-12-07: 2,5 yavaştı) */
  tekerlekBirim: 0.04,
  /** 1 piksellik parmak hareketi kaç birim */
  dokunmaBirim: 0.09,
  /** deltaMode = 1 (satır; Firefox): bir satır kaç piksel */
  satirPx: 40,
  /** tek bir tekerlek olayının en büyük etkisi (px): dev bir olay (touchpad, sayfa modu) kamerayı ışınlamasın */
  olayUstPx: 240,
  /** klavye adımı (birim) */
  klavyeAdim: 6,
} as const;

/**
 * Tekerlek olayını piksele çevirir ve sınırlar.
 * deltaMode: 0 piksel (Chrome, Safari), 1 satır (Firefox), 2 sayfa. Sonuç: clamp(Δ·çarpan, ±olayUstPx).
 */
export function tekerlekPikseli(deltaY: number, deltaMode: number, sayfaYuksekligi: number): number {
  if (!Number.isFinite(deltaY)) return 0;
  const carpan = deltaMode === 1 ? KAYDIRMA.satirPx : deltaMode === 2 ? sayfaYuksekligi : 1;
  return Math.min(KAYDIRMA.olayUstPx, Math.max(-KAYDIRMA.olayUstPx, deltaY * carpan));
}

/** Tekerlek → dy (yukarı = ileri). */
export function tekerlekAdimi(deltaY: number, deltaMode: number, sayfaYuksekligi: number): number {
  return -tekerlekPikseli(deltaY, deltaMode, sayfaYuksekligi) * KAYDIRMA.tekerlekBirim;
}

/** Dokunma: parmağın önceki ve yeni y'si → dy (aşağı çekmek ileri). */
export function dokunmaAdimi(oncekiY: number, y: number): number {
  return Number.isFinite(oncekiY) && Number.isFinite(y) ? (y - oncekiY) * KAYDIRMA.dokunmaBirim : 0;
}

export type KlavyeEylemi =
  | { tur: 'kaydir'; dy: number }
  | { tur: 'bas' }
  | { tur: 'son' }
  | { tur: 'yan'; yon: 1 | -1 }
  | { tur: 'esc' };

/**
 * Klavye (CLAUDE.md §3.5 tablosu, prototipin yönleriyle): ↑ / PageUp / Space ileri, ↓ / PageDown / Shift+Space geri,
 * Home / End baş / son, ← → komşu (kavşak ya da kart), Esc. Alt/Ctrl/Meta'lı basışlar tarayıcıya bırakılır (null).
 */
export function klavyeEylemi(tus: string, k: { shift: boolean; alt: boolean; ctrl: boolean; meta: boolean }): KlavyeEylemi | null {
  if (k.alt || k.ctrl || k.meta) return null;
  const a = KAYDIRMA.klavyeAdim;
  switch (tus) {
    case 'ArrowUp':
    case 'PageUp':
      return { tur: 'kaydir', dy: a };
    case 'ArrowDown':
    case 'PageDown':
      return { tur: 'kaydir', dy: -a };
    case ' ':
      return { tur: 'kaydir', dy: k.shift ? -a : a };
    case 'Home':
      return { tur: 'bas' };
    case 'End':
      return { tur: 'son' };
    case 'ArrowRight':
      return { tur: 'yan', yon: 1 };
    case 'ArrowLeft':
      return { tur: 'yan', yon: -1 };
    case 'Escape':
      return { tur: 'esc' };
    default:
      return null;
  }
}
