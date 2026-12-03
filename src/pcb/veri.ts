// 3D katmanının sayfadan okuduğu veri: sayfadaki JSON adası (CLAUDE.md §3.3).
//   <script type="application/json" id="pcb-veri">{ … }</script>
// İçeriği şema görünümüyle AYNI dönüşümden gelir (src/icerik/site.ts → SiteVerisi): çip etiketleri, tabelalar,
// detay kartı, terminal listeleri. Arayüz metinleri (düğmeler, rehber, terminal, deneme alanı) i18n'den.
// scripts/kontrol.mjs adadaki her öğe kimliğinin şema görünümünde bir <article id> karşılığı olduğunu denetler.
// Saf: DOM yok (tests/veri.test.ts).
import type { SiteVerisi } from '../icerik/site';
import type { Metinler } from '../i18n';

/** 3D arayüzünün metinleri (i18n'in alt kümesi). */
export type UcMetinleri = Pick<Metinler, 'pcb' | 'tur' | 'terminal' | 'muhendis' | 'demo'> & { sema: { ad: string; aciklama: string; etiket: string; iletisim: string } };

export interface PcbVerisi {
  /** biçim sürümü: ada değişirse eski önbellekteki betik yanlış okumasın */
  surum: 2;
  site: SiteVerisi;
  metinler: UcMetinleri;
}

export const PCB_VERI_KIMLIGI = 'pcb-veri';

export function pcbVerisiKur(site: SiteVerisi, m: Metinler): PcbVerisi {
  return {
    surum: 2,
    site,
    metinler: {
      pcb: m.pcb,
      tur: m.tur,
      terminal: m.terminal,
      muhendis: m.muhendis,
      demo: m.demo,
      sema: { ad: m.sema.ad, aciklama: m.sema.aciklama, etiket: m.sema.etiket, iletisim: m.sema.iletisim },
    },
  };
}

/**
 * JSON'u <script> içine güvenle yazar: "<" → <. Metinde "</script>" geçse bile etiket erken kapanmaz.
 * (JSON.parse <'yi yine "<" okur.)
 */
export function adaMetni(veri: PcbVerisi): string {
  return JSON.stringify(veri).replace(/</g, '\\u003c');
}

const metin = (x: unknown): x is string => typeof x === 'string' && x.trim().length > 0;

/**
 * Adayı okur ve biçimini denetler. Bozuksa null (giriş betiği 3D'yi açmaz, şema görünümünde kalınır); hata fırlatmaz.
 * Denetim yerleşim ve arayüz için gereken alanlarla sınırlı (içerik build'de Zod'dan geçti).
 */
export function pcbVerisiOku(json: string | null | undefined): PcbVerisi | null {
  if (!json) return null;
  let v: unknown;
  try {
    v = JSON.parse(json);
  } catch {
    return null;
  }
  if (typeof v !== 'object' || v === null) return null;
  const p = v as Partial<PcbVerisi>;
  if (p.surum !== 2 || typeof p.site !== 'object' || p.site === null || typeof p.metinler !== 'object' || p.metinler === null) return null;
  const s = p.site;
  if (!metin(s.hakkimda?.ad) || !Array.isArray(s.bolumler) || s.bolumler.length === 0) return null;
  for (const b of s.bolumler as unknown[]) {
    if (typeof b !== 'object' || b === null) return null;
    const bb = b as Partial<SiteVerisi['bolumler'][number]>;
    if (!metin(bb.id) || !metin(bb.ad) || !Array.isArray(bb.ogeler)) return null;
    for (const o of bb.ogeler as unknown[]) {
      if (typeof o !== 'object' || o === null) return null;
      const oo = o as Record<string, unknown>;
      if (!metin(oo.id) || !metin(oo.kisaAd) || !metin(oo.baslik) || !Array.isArray(oo.etiketler)) return null;
    }
  }
  if (typeof p.metinler.pcb !== 'object' || typeof p.metinler.terminal !== 'object') return null;
  return p as PcbVerisi;
}
