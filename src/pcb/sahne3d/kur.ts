// GEÇİCİ (M3 ara commit): 3D sahne baştan yazılıyor. Bu sürümde kur() hep reddeder; giris.ts şema görünümünde kalır.
import type { Sahne3d } from '../giris';

export async function kur(_secenekler: unknown): Promise<Sahne3d> {
  throw new Error('3D sahne bu ara sürümde yok');
}
