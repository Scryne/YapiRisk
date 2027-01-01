// Harita bileşeninin dışa açtığı tipler ve sabitler. Harita (MapLibre) ayrı parçada tembel yüklenir;
// bunlar ana pakette kalır.
import type { BinaCokgeni } from '@/veri/parca'

/** Bu yakınlığın altında bina parçası indirilmez ve çizilmez. */
export const BINA_YAKINLIGI = 14

export type Secim =
  | { tip: 'bina'; anahtar: string; merkez: [number, number]; cokgen: BinaCokgeni }
  | { tip: 'nokta'; merkez: [number, number] }

/** Seçimin kimliği: konum, 6 ondalık (~0,1 m); paylaşılan bağlantıdaki yuvarlamayla aynı. */
export const konumAnahtari = (s: Secim | null) => (s ? s.merkez.map((x) => x.toFixed(6)).join(',') : '')

/** Görünen bina parçalarının hali; panel "çizili bina yok" ile "yüklenemedi"yi ayırır. */
export type BinaDurumu = 'yukleniyor' | 'hazir' | 'hata'

export interface HaritaHedefi {
  merkez: [number, number]
  yakinlik: number
  /** Aynı hedefe ikinci kez gidebilmek için artan sayı. */
  sira: number
}
