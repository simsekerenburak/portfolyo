// Gezinme durum makinesi (CLAUDE.md §3.2, §5.7; M3: prototipteki davranış). Saf (tests/gezinti.test.ts).
//
// Durum makinesi nedir? Sistemin bir anda bulunabileceği durumlar (ana hat, sapak, kuş bakışı) ve bir olayın
// (kaydırma, tabelaya tıklama, Esc) hangi durumda neye yol açtığı açıkça yazılır. if-else yığınına göre avantajı:
// her durumda hangi olayın geçerli olduğu tek yerde görülür ve test edilir.
//
//   ana   : kaydırma s'yi (ana hattaki konum) değiştirir; tabela → sapak; Kuş bakışı → kuş
//   sapak : kaydırma u'yu (sapaktaki konum) değiştirir; u = 0'da geri kaydırmaya devam (≥ 4 birim) → ana hat
//           (kavşağın 6 gerisine); "Ana hatta dön" / Esc → ana hat
//   kuş   : kaydırma yok sayılır; tabela / çip → oraya iner (sapak); Esc ya da düğme → girilmeden önceki yere
//
// Kaydırma yönü (Burak, 2026-11-30): tekerlek YUKARI = İLERİ (ters kaydırma). Dönüşümler kaydirma.ts'te; burada
// dy > 0 her zaman ileri demek.
import type { Duzen } from './duzen';

export type Mod = 'ana' | 'sapak' | 'kus';

export interface Gezinti {
  mod: Mod;
  /** ana hattaki hedef konum (z) */
  s: number;
  /** sapaktaki hedef konum (0 … uMax) */
  u: number;
  /** aktif sapağın sırası (sapakta) */
  bi: number | null;
  /** sapağın başında geri kaydırma birikimi */
  geriBirikim: number;
  /** kuş bakışına girilmeden önceki yer */
  onceki: { mod: 'ana' | 'sapak'; bi: number | null } | null;
}

export const GEZINTI = {
  /** sapağın başında bu kadar geri kaydırınca ana hatta dönülür */
  geriEsik: 4,
  /** ana hatta dönünce kamera kavşağın bu kadar gerisine konur */
  donusGeri: 6,
  /** sapağın başı sayılan aralık (u ≤ 0,05) */
  basPayi: 0.05,
  /** klavye adımı (ok, sayfa tuşları) */
  klavyeAdim: 6,
} as const;

const kirp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

export function baslangic(s = 0): Gezinti {
  return { mod: 'ana', s, u: 0, bi: null, geriBirikim: 0, onceki: null };
}

/** Öğeye giden u: öğe i, sapağın başından 7 + 6·i'de; kamera 3 birim gerisinde durur → u = 6·i. */
export const ogeninU = (i: number) => Math.max(0, i * 6);

/** Kaydırma (dy birim; > 0 ileri). */
export function kaydir(g: Gezinti, dy: number, d: Duzen): Gezinti {
  if (!Number.isFinite(dy) || dy === 0) return g;
  if (g.mod === 'ana') return { ...g, s: kirp(g.s + dy, d.sMin, d.sMax) };
  if (g.mod === 'sapak' && g.bi !== null) {
    const sp = d.sapaklar[g.bi]!;
    if (g.u <= GEZINTI.basPayi && dy < 0) {
      const birikim = g.geriBirikim - dy;
      if (birikim > GEZINTI.geriEsik) return anaHattaDon(g, d);
      return { ...g, geriBirikim: birikim };
    }
    return { ...g, geriBirikim: 0, u: kirp(g.u + dy, 0, sp.uMax) };
  }
  return g;
}

/** Tabelaya / çipe tıklama: sapağa gir (u: öğeye gitmek için). Kuş bakışından da çağrılır (oraya iner). */
export function sapagaGir(g: Gezinti, bi: number, d: Duzen, u = 0): Gezinti {
  const sp = d.sapaklar[bi];
  if (!sp) return g;
  return { ...g, mod: 'sapak', bi, u: kirp(u, 0, sp.uMax), geriBirikim: 0, onceki: null };
}

/** Sapaktan ana hatta: kamera kavşağın 6 birim gerisine (prototip: s = zb − 6). */
export function anaHattaDon(g: Gezinti, d: Duzen): Gezinti {
  if (g.mod !== 'sapak' || g.bi === null) return g;
  const sp = d.sapaklar[g.bi]!;
  return { ...g, mod: 'ana', bi: null, u: 0, geriBirikim: 0, s: kirp(sp.kavsakZ - GEZINTI.donusGeri, d.sMin, d.sMax) };
}

/** Kuş bakışı düğmesi: aç / kapat. Kapatınca girilmeden önceki yere (ana hat ya da aynı sapak). */
export function kusDegistir(g: Gezinti): Gezinti {
  if (g.mod === 'kus') {
    const o = g.onceki ?? { mod: 'ana', bi: null };
    return { ...g, mod: o.mod, bi: o.mod === 'sapak' ? o.bi : null, onceki: null };
  }
  return { ...g, mod: 'kus', onceki: { mod: g.mod, bi: g.bi }, geriBirikim: 0 };
}

/** Esc: kuş → önceki yer; sapak → ana hat; ana hatta etkisiz. (Kart açıksa önce kart kapanır: o iş arayüzde.) */
export function esc(g: Gezinti, d: Duzen): Gezinti {
  if (g.mod === 'kus') return kusDegistir(g);
  if (g.mod === 'sapak') return anaHattaDon(g, d);
  return g;
}

/** Home / End: ana hattın ya da sapağın başı / sonu. */
export function basSon(g: Gezinti, hangisi: 'bas' | 'son', d: Duzen): Gezinti {
  if (g.mod === 'ana') return { ...g, s: hangisi === 'bas' ? d.sMin : d.sMax };
  if (g.mod === 'sapak' && g.bi !== null) return { ...g, u: hangisi === 'bas' ? 0 : d.sapaklar[g.bi]!.uMax, geriBirikim: 0 };
  return g;
}

/** ← → ana hatta: önceki / sonraki kavşağın önü (kavşağın 6 gerisi). */
export function kavsagaAtla(g: Gezinti, yon: 1 | -1, d: Duzen): Gezinti {
  if (g.mod !== 'ana') return g;
  const duraklar = [d.sMin, ...d.sapaklar.map((sp) => sp.kavsakZ - GEZINTI.donusGeri), d.sMax];
  const hedef = yon > 0 ? duraklar.find((z) => z > g.s + 0.5) : [...duraklar].reverse().find((z) => z < g.s - 0.5);
  return hedef === undefined ? g : { ...g, s: kirp(hedef, d.sMin, d.sMax) };
}

/** Adres parçası (CLAUDE.md §3.2): ana hat "", sapak "#projeler", kart açık "#projeler-yildiz-takip". */
export function adresParcasi(g: Gezinti, bolumIdleri: readonly string[], acikOge: string | null): string {
  if (acikOge) return `#${acikOge}`;
  if (g.mod === 'sapak' && g.bi !== null) return `#${bolumIdleri[g.bi] ?? ''}`;
  return '';
}

/**
 * Adresten başlangıç durumu (derin link): "#stajlar" → Stajlar sapağı; "#stajlar-dogaka" → sapak + o öğe (kart açılır).
 * Bilinmeyen parça → ana hat.
 */
export function adrestenDurum(
  parca: string | null,
  bolumler: readonly { id: string; ogeler: readonly { id: string }[] }[],
  d: Duzen,
): { gezinti: Gezinti; oge: { bi: number; i: number } | null } {
  if (parca) {
    for (let bi = 0; bi < bolumler.length; bi++) {
      const b = bolumler[bi]!;
      if (parca === b.id) return { gezinti: sapagaGir(baslangic(), bi, d), oge: null };
      const i = b.ogeler.findIndex((o) => o.id === parca);
      if (i >= 0) return { gezinti: sapagaGir(baslangic(), bi, d, ogeninU(i)), oge: { bi, i } };
    }
  }
  return { gezinti: baslangic(), oge: null };
}
