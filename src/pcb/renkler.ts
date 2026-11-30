// 3D sahnenin paleti (CLAUDE.md §4.2 "3D sahne renkleri"; M3 2026-11-30: prototip-pcb.html'in renkleri).
// Bütün 3D malzeme ve ışık renkleri yalnızca burada. tests/renk.test.ts "mavi ve soğuk gri yok" kuralını bu
// değerlere de uygular (prototipteki #17191A ve #050806 gibi mavimsi koyu griler sıcak karşılıklarıyla değişti).
// Değerler #RRGGBB metni: Three.js `new Color('#C77A36')` okur, renk testi de aynı metni ölçer.

export const RENK_3D = {
  /** lehim maskesi (tahta), prototip: 0x1A5A3C */
  tahta: '#1A5A3C',
  /** arka plan ve sis, prototip: 0x1B3D2E */
  zemin: '#1B3D2E',
  /** açılışta güç verilmeden önceki karanlık (saf siyah değil: sıcak) */
  karanlik: '#050403',
  /** serigrafi ızgarası (5 birim) */
  izgara: '#1F4E39',
  /** bakır yollar: ana hat ve sapaklar; yanlardaki koyu yollar; dekor yolları */
  bakir: '#C77A36',
  bakirKoyu: '#6E4220',
  bakirInce: '#6E4724',
  /** çip gövdesi: sıcak grafit (R > B) */
  cip: '#1A1917',
  cipNokta: '#2E2D2A',
  /** çip bacakları, konnektör, USB-C: kalaylı sıcak gümüş */
  bacak: '#B8AE98',
  via: '#C9A04A',
  delik: '#060805',
  pad: '#B08A3E',
  pin: '#D9B45A',
  kristal: '#8E877A',
  serigrafi: '#6F8A79',
  siluet: '#173D2D',
  kondansator: '#1D2620',
  direnc: '#2A2620',
  smd: '#7A5C3A',
  /** etkileşim ve sinyal */
  turuncu: '#FF7A1A',
  turuncuAcik: '#FF9A4A',
  parlama: '#FFF3E0',
  /** etiketler ve panolar */
  krem: '#F4EBDD',
  kremSoluk: '#C9D6C4',
  etiketYazi: '#2A2418',
  panoZemin: '#1B5A40',
  tabelaZemin: '#123A29',
  ekranZemin: '#0B1410',
  ekranCerceve: '#2E6A50',
  ledYesil: '#9FD86A',
  ledSari: '#FFD166',
  ledSonuk: '#2A2A22',
  soluk: '#8FA898',
  /** gölge lekesi (Orta/Düşük kademede çiplerin altı) */
  golge: '#06120D',
  /** ışıklar: gökyüzü / yer (yarı küre), güneş, fener */
  isikGok: '#F4EBDD',
  isikYer: '#0B1F17',
  isikGunes: '#FFE2C2',
  fener: '#FFD7A8',
} as const;

export type Renk3d = keyof typeof RENK_3D;
