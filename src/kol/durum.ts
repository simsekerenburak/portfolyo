// Robot kolun durum makinesi (CLAUDE.md §5.4; M3: prototipteki taşıma evreleri). Saf (tests/durum.test.ts).
//
// Kart taşıma dört evreden geçer:
//   git    : kol açık tutucuyla çipe uzanır                         → uç çipe 12 px yaklaşınca: kaldir
//   kaldir : tutucu kapanır, kart çipten alınıp ekranın ortasına taşınır → uç ortaya 10 px yaklaşınca: tut (kart görünür)
//   tut    : kol kartı ortada tutar (okunur, kaydırılır)            → ✕ / Esc / tıklama: don; ← →: don (sonraki komşu)
//   don    : kart çipine geri taşınır                               → çipe varınca: biter; komşu seçildiyse onu almaya gider
// Taşıma yokken kol imleci izler (TAKIP), 1,3 sn hareketsizlikte olduğu yerde katlanır (KATLANIYOR).
// Geçiş evrelerinde (git, kaldir, don) gelen ← → yok sayılır (kuyruk yok).

export type Evre = 'git' | 'kaldir' | 'tut' | 'don';

export interface Tasima {
  /** bölüm ve öğe sırası */
  bi: number;
  i: number;
  evre: Evre;
  /** don bitince alınacak komşu öğe */
  sonraki: number | null;
}

export const KOL_ESIK = { cip: 12, merkez: 10, bostaMs: 1300 } as const;

export function al(bi: number, i: number): Tasima {
  return { bi, i, evre: 'git', sonraki: null };
}

/** Kartı bırak: kart taşınıyorsa / gösteriliyorsa geri götürülür; daha alınmadıysa taşıma iptal. */
export function birak(t: Tasima | null): Tasima | null {
  if (!t) return null;
  if (t.evre === 'git') return null;
  return { ...t, evre: 'don', sonraki: null };
}

/** ← → : yalnızca kart gösterilirken; kart geri bırakılır, ardından komşu (döngüsel) alınır. */
export function komsu(t: Tasima | null, n: number, yon: 1 | -1): Tasima | null {
  if (!t || t.evre !== 'tut' || n < 2) return t;
  return { ...t, evre: 'don', sonraki: (t.i + yon + n) % n };
}

interface Nokta2 {
  x: number;
  y: number;
}
const uzak = (a: Nokta2, b: Nokta2) => Math.hypot(a.x - b.x, a.y - b.y);

/**
 * Bir kare: kolun ucunun yerine göre evre ilerler.
 * cip: öğe çipinin ekrandaki yeri; merkez: kartın tutulacağı nokta. Döner: yeni taşıma ve "kart şimdi göründü" bilgisi.
 */
export function ilerle(t: Tasima | null, uc: Nokta2, cip: Nokta2, merkez: Nokta2): { tasima: Tasima | null; kartAcildi: boolean } {
  if (!t) return { tasima: null, kartAcildi: false };
  if (t.evre === 'git' && uzak(uc, cip) < KOL_ESIK.cip) return { tasima: { ...t, evre: 'kaldir' }, kartAcildi: false };
  if (t.evre === 'kaldir' && uzak(uc, merkez) < KOL_ESIK.merkez) return { tasima: { ...t, evre: 'tut' }, kartAcildi: true };
  if (t.evre === 'don' && uzak(uc, cip) < KOL_ESIK.cip) {
    return { tasima: t.sonraki !== null ? al(t.bi, t.sonraki) : null, kartAcildi: false };
  }
  return { tasima: t, kartAcildi: false };
}

/** Kolun gitmesi gereken nokta ve tutucunun açıklığı (1 açık, 0 kapalı). */
export function tasimaHedefi(t: Tasima, cip: Nokta2, merkez: Nokta2): { x: number; y: number; acik: number } {
  if (t.evre === 'git') return { ...cip, acik: 1 };
  if (t.evre === 'don') return { ...cip, acik: 0 };
  return { ...merkez, acik: 0 };
}

export type KolDurumu = 'ACILIS' | 'TANITIM' | 'KAVRAMAYA_GIT' | 'TASIMA' | 'GOSTERIM' | 'GERI_TASIMA' | 'KATLANIYOR' | 'TAKIP';

/** Mühendis modunda görünen durum adı. */
export function kolDurumu(k: { acilis: boolean; tanitim: boolean; tasima: Tasima | null; bosta: boolean }): KolDurumu {
  if (k.acilis) return 'ACILIS';
  if (k.tanitim) return 'TANITIM';
  if (k.tasima) return ({ git: 'KAVRAMAYA_GIT', kaldir: 'TASIMA', tut: 'GOSTERIM', don: 'GERI_TASIMA' } as const)[k.tasima.evre];
  return k.bosta ? 'KATLANIYOR' : 'TAKIP';
}
