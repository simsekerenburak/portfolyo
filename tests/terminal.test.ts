// Terminal komutları (src/pcb/terminal.ts) ve 3D'nin JSON adası (src/pcb/veri.ts).
import { describe, expect, it } from 'vitest';
import { siteVerisiKur } from '../src/icerik/site';
import { METINLER } from '../src/i18n';
import { gecmisteGez, komutCalistir, sadelestir, type TerminalBaglami } from '../src/pcb/terminal';
import { adaMetni, pcbVerisiKur, pcbVerisiOku } from '../src/pcb/veri';
import { siteGirdisi } from './yardimci/icerik';

const site = siteVerisiKur(siteGirdisi('tr'));
const B: TerminalBaglami = { site, metin: METINLER.tr.terminal, dar: false, muhendisAcik: false };
const calis = (k: string, b: Partial<TerminalBaglami> = {}) => komutCalistir(k, { ...B, ...b });

describe('terminal', () => {
  it('sadeleştirme: Türkçe harfler ve büyük harf', () => {
    expect(sadelestir('KUŞ')).toBe('kus');
    expect(sadelestir('İletişim')).toBe('iletisim');
    expect(sadelestir('Açık Şema')).toBe('acik sema');
  });

  it('help: dar ekranda kısa yardım', () => {
    expect(calis('help').satirlar[0]!.metin).toBe(METINLER.tr.terminal.yardim);
    expect(calis('yardım', { dar: true }).satirlar[0]!.metin).toBe(METINLER.tr.terminal.yardimKisa);
  });

  it('listeler: projeler 8 öğe, numaralı; İngilizce takma ad da çalışır', () => {
    const r = calis('projeler');
    expect(r.satirlar[0]!.metin).toBe('Projeler (8)');
    expect(r.satirlar[1]!.metin).toContain(' 1. Otonom Yıldız Takip Sistemi');
    expect(r.satirlar).toHaveLength(10);
    expect(calis('skills').satirlar[0]!.metin).toBe('Yetkinlikler (5)');
  });

  it('ac <bölüm> [no] → kamera eylemi; geçersiz no → yalnızca sapak; bilinmeyen bölüm → uyarı', () => {
    expect(calis('ac projeler 3').eylem).toEqual({ tur: 'ac', bi: 0, i: 2 });
    expect(calis('open internships').eylem).toEqual({ tur: 'ac', bi: 1, i: null });
    expect(calis('ac stajlar 9').eylem).toEqual({ tur: 'ac', bi: 1, i: null });
    expect(calis('ac nereye').satirlar[0]!.sinif).toBe('k');
  });

  it('demo kol / yildiz; kus, sema ve takma adları (cv, duz, klasik)', () => {
    expect(calis('demo kol').eylem).toEqual({ tur: 'demo-kol' });
    expect(calis('demo yıldız').eylem).toEqual({ tur: 'baglanti', adres: 'https://claude.ai/artifact/EwRFr91qokqkKHa9dAEY6E' });
    expect(calis('demo').eylem).toBeUndefined();
    expect(calis('kuş').eylem).toEqual({ tur: 'kus' });
    for (const k of ['sema', 'şema', 'cv', 'duz', 'klasik']) expect(calis(k).eylem, k).toEqual({ tur: 'sema' });
  });

  it('muhendis: durumu tersine çevirir ve söyler', () => {
    expect(calis('muhendis').satirlar[0]!.metin).toBe('mühendis modu açık');
    expect(calis('muhendis', { muhendisAcik: true }).satirlar[0]!.metin).toBe('mühendis modu kapalı');
  });

  it('iletişim, clear, exit, sudo şakası, bilinmeyen komut', () => {
    expect(calis('iletisim').satirlar[0]!.metin).toContain('burakerensimsek59@gmail.com');
    expect(calis('clear').eylem).toEqual({ tur: 'temizle' });
    expect(calis('exit').eylem).toEqual({ tur: 'kapat' });
    expect(calis('sudo rm -rf /').satirlar[0]!.metin).toContain('raporlayacak');
    expect(calis('xyz').satirlar[0]!.metin).toContain('komut bulunamadı: xyz');
    expect(calis('   ').satirlar).toEqual([]);
  });

  it('geçmiş: ↑ ↓ sınırlarda durur', () => {
    const g = ['a', 'b'];
    expect(gecmisteGez(g, 2, -1)).toEqual({ i: 1, metin: 'b' });
    expect(gecmisteGez(g, 0, -1)).toEqual({ i: 0, metin: 'a' });
    expect(gecmisteGez(g, 1, 1)).toEqual({ i: 2, metin: '' });
  });
});

describe('JSON adası', () => {
  const veri = pcbVerisiKur(site, METINLER.tr);

  it('gidiş-dönüş: adaMetni → pcbVerisiOku aynı veriyi verir; "<" kaçırılır', () => {
    const metin = adaMetni(veri);
    expect(metin).not.toContain('<');
    expect(pcbVerisiOku(metin)).toEqual(veri);
  });

  it.each([
    ['boş', ''],
    ['bozuk JSON', '{'],
    ['eski sürüm', JSON.stringify({ ...veri, surum: 1 })],
    ['bölümsüz', JSON.stringify({ ...veri, site: { ...site, bolumler: [] } })],
    ['öğe kimliği boş', JSON.stringify({ ...veri, site: { ...site, bolumler: [{ ...site.bolumler[0], ogeler: [{ ...site.bolumler[0]!.ogeler[0], id: '' }] }] } })],
    ['metinler yok', JSON.stringify({ surum: 2, site })],
  ])('bozuk ada (%s) → null', (_, m) => {
    expect(pcbVerisiOku(m)).toBeNull();
  });
});
