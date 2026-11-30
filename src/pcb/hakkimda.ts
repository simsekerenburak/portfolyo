// Hakkımda: HTML paneli ile 3D panonun yazısı sırayla görünür, hiçbir zaman aynı anda değil
// (Burak, 2026-11-23 akşam: "iki yazı karışıyor, bu çakışma kesinlikle olmasın"; CLAUDE.md §3.3). Saf (tests/hakkimda.test.ts).
//
//   HTML panel:  s ≤ 1,5 → 1;  1,5 … 7 → doğrusal söner;  s ≥ 7 → 0
//   Pano yazısı: s ≤ 7   → 0;  7 … 8,5 → doğrusal belirir; s ≥ 8,5 → 1
// İki aralık yalnızca s = 7 noktasında değer ve orada ikisi de 0'dır: çarpımları her s için 0.

export const HAKKIMDA_GECIS = { panelBas: 1.5, panelSon: 7, panoSon: 8.5 } as const;

const kirp = (x: number) => Math.min(1, Math.max(0, x));

/** HTML Hakkımda panelinin opaklığı: 1 − (s − panelBas) / (panelSon − panelBas), [0, 1] */
export function panelOpakligi(s: number): number {
  const g = HAKKIMDA_GECIS;
  return kirp(1 - (s - g.panelBas) / (g.panelSon - g.panelBas));
}

/** 3D Hakkımda panosundaki yazının opaklığı: (s − panelSon) / (panoSon − panelSon), [0, 1] */
export function panoYaziOpakligi(s: number): number {
  const g = HAKKIMDA_GECIS;
  return kirp((s - g.panelSon) / (g.panoSon - g.panelSon));
}
