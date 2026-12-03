// Malzemeler (prototip-pcb.html → M). Renkler yalnızca src/pcb/renkler.ts'ten.
// Renk yönetimi kapalı (kur.ts): hex renkler ekranda olduğu gibi görünür (prototipteki r128 davranışı).
import { LineBasicMaterial, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, type Material } from 'three';
import { RENK_3D as R } from '../renkler';

export function malzemelerKur() {
  const m = {
    tahta: new MeshPhysicalMaterial({ color: R.tahta, roughness: 0.62, clearcoat: 0.35, clearcoatRoughness: 0.4, envMapIntensity: 0.22 }),
    bakir: new MeshStandardMaterial({ color: R.bakir, roughness: 0.55, metalness: 0.65, envMapIntensity: 0.1 }),
    koyu: new MeshStandardMaterial({ color: R.bakirKoyu, roughness: 0.55, metalness: 0.6, envMapIntensity: 0.4 }),
    ince: new MeshStandardMaterial({ color: R.bakirInce, roughness: 0.6, metalness: 0.35 }),
    cip: new MeshStandardMaterial({ color: R.cip, roughness: 0.5, metalness: 0.1, envMapIntensity: 0.25 }),
    bacak: new MeshStandardMaterial({ color: R.bacak, roughness: 0.35, metalness: 0.8, envMapIntensity: 0.55 }),
    via: new MeshStandardMaterial({ color: R.via, roughness: 0.3, metalness: 0.95, envMapIntensity: 0.7 }),
    delik: new MeshBasicMaterial({ color: R.delik }),
    pad: new MeshStandardMaterial({ color: R.pad, roughness: 0.5, metalness: 0.7, envMapIntensity: 0.35 }),
    serigrafi: new LineBasicMaterial({ color: R.serigrafi }),
    izgara: new LineBasicMaterial({ color: R.izgara }),
    siluet: new MeshStandardMaterial({ color: R.siluet, roughness: 0.9 }),
    kondansator: new MeshStandardMaterial({ color: R.kondansator, roughness: 0.5, envMapIntensity: 0.4 }),
    direnc: new MeshStandardMaterial({ color: R.direnc, roughness: 0.6, envMapIntensity: 0.25 }),
    smd: new MeshStandardMaterial({ color: R.smd, roughness: 0.7, envMapIntensity: 0.25 }),
    kristal: new MeshStandardMaterial({ color: R.kristal, roughness: 0.55, metalness: 0.6, envMapIntensity: 0.3 }),
    pin: new MeshStandardMaterial({ color: R.pin, roughness: 0.3, metalness: 0.8 }),
  };
  return {
    ...m,
    yokEt() {
      for (const x of Object.values(m) as Material[]) x.dispose();
    },
  };
}

export type Malzemeler = ReturnType<typeof malzemelerKur>;
