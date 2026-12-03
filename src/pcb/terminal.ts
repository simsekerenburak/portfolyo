// BES-PCB terminali (M3, prototip): ~ ya da ` tuşuyla açılan komut satırı. Saf (tests/terminal.test.ts):
// komutu çözer, yazılacak satırları ve arayüzün yapacağı eylemi döndürür; DOM'a dokunmaz.
//
// Komutlar Türkçe ve İngilizce: help/yardim, hakkimda/about, projeler/projects, stajlar/internships,
// yetkinlikler/skills, belgeler/documents, ac/open <bölüm> [no], demo kol|yildiz (arm|star), muhendis/engineer,
// kus/bird, sema/cv/duz/klasik/schematic, iletisim/contact, clear, exit, sudo (şaka).
// Türkçe harfler sadeleştirilir: "açık" ile "acik", "kuş" ile "kus" aynıdır.
import type { SiteVerisi } from '../icerik/site';
import { doldur } from '../icerik/bicim';

export interface TerminalMetinleri {
  yardim: string;
  yardimKisa: string;
  bulunamadi: string;
  bolumYok: string;
  demoKullanim: string;
  yeniSekme: string;
  sudo: string;
  muhendisAcik: string;
  muhendisKapali: string;
  detay: string;
  iletisim: string;
}

/** satır sınıfı: k turuncu (komut, uyarı), y yeşil (sonuç), s soluk (ipucu) */
export interface TerminalSatiri {
  metin: string;
  sinif?: 'k' | 'y' | 's';
}

export type TerminalEylemi =
  | { tur: 'kus' }
  | { tur: 'sema' }
  | { tur: 'muhendis' }
  | { tur: 'demo-kol' }
  | { tur: 'baglanti'; adres: string }
  | { tur: 'ac'; bi: number; i: number | null }
  | { tur: 'temizle' }
  | { tur: 'kapat' };

export interface TerminalSonucu {
  satirlar: TerminalSatiri[];
  eylem?: TerminalEylemi;
}

export interface TerminalBaglami {
  site: SiteVerisi;
  metin: TerminalMetinleri;
  /** dar ekran (< 620 px): kısa yardım */
  dar: boolean;
  /** mühendis modu şu an açık mı (komut onu tersine çevirir) */
  muhendisAcik: boolean;
}

/** Küçük harf + Türkçe harfleri sadeleştir: "Açık" → "acik", "KUŞ" → "kus", "İletişim" → "iletisim". */
export function sadelestir(s: string): string {
  const h: Record<string, string> = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' };
  return s.toLocaleLowerCase('tr').replace(/[çğıöşüâîû]/g, (c) => h[c]!);
}

const TAKMA: Record<string, string> = {
  help: 'help', yardim: 'help', '?': 'help',
  hakkimda: 'hakkimda', about: 'hakkimda', whoami: 'hakkimda',
  iletisim: 'iletisim', contact: 'iletisim',
  projeler: 'projeler', projects: 'projeler',
  stajlar: 'stajlar', internships: 'stajlar',
  yetkinlikler: 'yetkinlikler', skills: 'yetkinlikler',
  belgeler: 'belgeler', documents: 'belgeler', docs: 'belgeler',
  ac: 'ac', open: 'ac', cd: 'ac',
  demo: 'demo',
  muhendis: 'muhendis', engineer: 'muhendis',
  kus: 'kus', bird: 'kus',
  sema: 'sema', cv: 'sema', duz: 'sema', klasik: 'sema', ozgecmis: 'sema', schematic: 'sema', resume: 'sema',
  clear: 'clear', temizle: 'clear', cls: 'clear',
  exit: 'exit', cikis: 'exit', quit: 'exit',
  sudo: 'sudo',
};

/** Bölüm adı (iki dilde) → sapak sırası. */
const BOLUM: Record<string, number> = { projeler: 0, projects: 0, stajlar: 1, internships: 1, yetkinlikler: 2, skills: 2, belgeler: 3, documents: 3 };

function liste(b: SiteVerisi['bolumler'][number], komut: string, m: TerminalMetinleri): TerminalSatiri[] {
  return [
    { metin: `${b.ad} (${b.ogeler.length})`, sinif: 'y' },
    ...b.ogeler.map((o, n) => ({ metin: `  ${String(n + 1).padStart(2)}. ${o.baslik}${o.ustSatir ? `  ·  ${o.ustSatir}` : ''}` })),
    { metin: doldur(m.detay, { bolum: komut }), sinif: 's' },
  ];
}

export function komutCalistir(satir: string, b: TerminalBaglami): TerminalSonucu {
  const temiz = satir.trim();
  if (!temiz) return { satirlar: [] };
  const [ham = '', ...arglar] = sadelestir(temiz).split(/\s+/);
  const k = TAKMA[ham];
  const m = b.metin;
  const s = b.site;
  const bolumKomutu = (bi: number, kelime: string) => liste(s.bolumler[bi]!, kelime, m);
  switch (k) {
    case 'help':
      return { satirlar: [{ metin: b.dar ? m.yardimKisa : m.yardim, sinif: 's' }] };
    case 'hakkimda':
      return { satirlar: [{ metin: `${s.hakkimda.ad} — ${s.hakkimda.unvan}\n${s.hakkimda.satirlar.join(' ')}` }] };
    case 'iletisim':
      return { satirlar: [{ metin: doldur(m.iletisim, { eposta: s.iletisim.eposta, github: s.iletisim.githubYazi, linkedin: s.iletisim.linkedinYazi }), sinif: 'y' }] };
    case 'projeler':
    case 'stajlar':
    case 'yetkinlikler':
    case 'belgeler':
      return { satirlar: bolumKomutu(BOLUM[k]!, ham === 'projects' || ham === 'internships' || ham === 'skills' || ham === 'documents' ? `open ${ham}` : `ac ${k}`) };
    case 'ac': {
      const bi = BOLUM[arglar[0] ?? ''];
      if (bi === undefined) return { satirlar: [{ metin: m.bolumYok, sinif: 'k' }] };
      const no = Number.parseInt(arglar[1] ?? '', 10);
      const n = s.bolumler[bi]!.ogeler.length;
      return { satirlar: [], eylem: { tur: 'ac', bi, i: no >= 1 && no <= n ? no - 1 : null } };
    }
    case 'demo': {
      const a = arglar[0];
      if (a === 'kol' || a === 'arm') return { satirlar: [], eylem: { tur: 'demo-kol' } };
      if (a === 'yildiz' || a === 'star') {
        const oge = s.bolumler[0]!.ogeler.find((o) => o.demo?.tur === 'baglanti');
        if (oge?.demo?.tur === 'baglanti') return { satirlar: [{ metin: m.yeniSekme, sinif: 'y' }], eylem: { tur: 'baglanti', adres: oge.demo.adres } };
      }
      return { satirlar: [{ metin: m.demoKullanim, sinif: 'k' }] };
    }
    case 'muhendis':
      return { satirlar: [{ metin: b.muhendisAcik ? m.muhendisKapali : m.muhendisAcik, sinif: 'y' }], eylem: { tur: 'muhendis' } };
    case 'kus':
      return { satirlar: [], eylem: { tur: 'kus' } };
    case 'sema':
      return { satirlar: [], eylem: { tur: 'sema' } };
    case 'clear':
      return { satirlar: [], eylem: { tur: 'temizle' } };
    case 'exit':
      return { satirlar: [], eylem: { tur: 'kapat' } };
    case 'sudo':
      return { satirlar: [{ metin: m.sudo, sinif: 'k' }] };
    default:
      return { satirlar: [{ metin: doldur(m.bulunamadi, { k: ham }), sinif: 'k' }] };
  }
}

/** Komut geçmişi: ↑ ↓ ile önceki komutlar. i: imlecin yeri (0 … uzunluk; uzunluk = boş satır). */
export function gecmisteGez(gecmis: readonly string[], i: number, yon: -1 | 1): { i: number; metin: string } {
  const yeni = Math.min(gecmis.length, Math.max(0, i + yon));
  return { i: yeni, metin: gecmis[yeni] ?? '' };
}
