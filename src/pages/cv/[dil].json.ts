// Statik uç nokta: /cv/tr.json ve /cv/en.json (build'de dosya olarak yazılır). Şema görünümündeki "PDF indir" /
// "Word indir" düğmeleri seçilen dilin verisini buradan alır; iki dilin CV'si her sayfadan indirilebilir.
// Veri sitedeki içerikten üretilir (src/cv/veri.ts): içerik değişince CV de değişir.
import type { APIRoute, GetStaticPaths } from 'astro';
import { cvVerisiKur } from '../../cv/veri';
import { sayfaVerisi } from '../../icerik/koleksiyonlar';
import type { Dil } from '../../i18n';

export const getStaticPaths: GetStaticPaths = () => [{ params: { dil: 'tr' } }, { params: { dil: 'en' } }];

export const GET: APIRoute = async ({ params }) => {
  const dil = params.dil as Dil;
  const veri = cvVerisiKur(await sayfaVerisi(dil));
  return new Response(JSON.stringify(veri), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
};
