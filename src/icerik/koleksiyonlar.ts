// Koleksiyonları okuyan ince katman. `astro:content` yalnızca Astro içinde (build/dev) vardır, Vitest'te
// yoktur; bu yüzden okuma burada, dönüştürme saf modüllerde (site.ts, ../cv/veri.ts) durur.
import { getCollection, getEntry } from 'astro:content';
import type { Dil } from '../i18n';
import { METINLER } from '../i18n';
import { kimlikCoz, siraliProjeler, siteVerisiKur, type ProjeKaydi, type SiteGirdisi } from './site';

/** Bir dilin projeleri, sapaktaki sırayla. */
export async function projeKayitlari(dil: Dil): Promise<ProjeKaydi[]> {
  const kayitlar = (await getCollection('projeler')).flatMap((kayit) => {
    const { dil: kayitDili, slug } = kimlikCoz(kayit.id);
    return kayitDili === dil ? [{ slug, veri: kayit.data }] : [];
  });
  return siraliProjeler(kayitlar);
}

/** JSON koleksiyonunun bir dil dosyası (src/content/<ad>/<dil>.json). Dosya yoksa build durur. */
function zorunlu<T>(kayit: T | undefined, ad: string, dil: Dil): T {
  if (!kayit) throw new Error(`src/content/${ad}/${dil}.json bulunamadı`);
  return kayit;
}

/** Bir dilin bütün içeriği (ham, şemadan geçmiş) + sayfanın taslak bayrağı. */
export async function sayfaVerisi(dil: Dil): Promise<SiteGirdisi & { taslak: boolean }> {
  const [projeler, s, y, b] = await Promise.all([
    projeKayitlari(dil),
    getEntry('stajlar', dil),
    getEntry('yetkinlikler', dil),
    getEntry('belgeler', dil),
  ]);
  const stajlar = zorunlu(s, 'stajlar', dil).data;
  const yetkinlikler = zorunlu(y, 'yetkinlikler', dil).data;
  const belgeler = zorunlu(b, 'belgeler', dil).data;
  return {
    dil,
    projeler,
    stajlar: stajlar.stajlar,
    alanlar: yetkinlikler.alanlar,
    belgeler: belgeler.belgeler,
    // Sayfadaki herhangi bir içerik kaba çeviriyse sayfa taslaktır (kontrol.mjs M1–M5 uyarır, M6'da kırar).
    taslak:
      METINLER[dil].taslak ||
      projeler.some((p) => p.veri.taslak) ||
      stajlar.taslak ||
      yetkinlikler.taslak ||
      belgeler.taslak,
  };
}

/** Sayfanın tek veri yapısı (şema görünümü + 3D adası). */
export async function siteVerisi(dil: Dil) {
  const v = await sayfaVerisi(dil);
  return { site: siteVerisiKur(v), taslak: v.taslak };
}
