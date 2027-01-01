import { describe, expect, it } from 'vitest'
import { SORULAR } from './sorular'
import { tamCevaplar } from './taslak'

const metin = (adim: 'nizam' | 'yigma.duvarMiktari', deger: string) => {
  const s = SORULAR[adim].secenekler.find((x) => x.deger === deger)!
  return `${s.etiket} ${s.aciklama}`
}

describe('soru metinleri yönetmeliğin çizimleriyle aynı şeyi soruyor', () => {
  it('Şekil A.1/A.2 nizamı: komşuları iki dik kenarında olan köşe bina "köşede" (kenar) seçeneğinde', () => {
    expect(metin('nizam', 'kosede')).toMatch(/köşe yapan iki yanında/)
    expect(metin('nizam', 'bitisik')).toMatch(/Karşılıklı iki yanında/)
    const t = SORULAR.nizam.yaz(
      {
        malzeme: 'betonarme',
        kat: 4,
        sistem: 'BAC',
        kalite: 'iyi',
        zemin: 'ZC',
        katSeviyesi: 'farkli',
        kusurlar: {
          yumusakKat: false,
          duseydeDuzensizlik: false,
          agirCikma: false,
          plandaDuzensizlik: false,
          kisaKolon: false,
          zeminEgimi: false,
        },
      },
      'kosede',
    )
    expect(tamCevaplar(t)!.cevaplar.nizam).toEqual({
      tip: 'bitisik',
      konum: 'kenar',
      katSeviyesi: 'farkli',
    })
  })

  it('Şekil A.2 duvar miktarı: iki cephenin boşlukları toplamı / iki cephenin toplam uzunluğu', () => {
    expect(SORULAR['yigma.duvarMiktari'].ipucu).toMatch(/iki cephenin toplam uzunluğuyla/)
    expect(metin('yigma.duvarMiktari', 'cok')).toMatch(/iki cephenin toplam uzunluğunun üçte birinden az/)
  })
})
