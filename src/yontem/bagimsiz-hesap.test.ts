// Motorun, ondan habersiz yazılmış ikinci hesapla karşılaştırılması (spike/S3/bagimsiz_hesap.py): tablolar Resmî
// Gazete ekinden ayrıca okundu, "Bilmiyorum" bütün birleşimler denenerek, tehlike kesirli sayılarla hesaplandı.
import { describe, expect, it } from 'vitest'
import type { Cevap, FormCevaplari, NizamCevabi } from './aralik'
import fikstur from './__fikstur__/bagimsiz-hesap.json'
import { degerlendir, degerlendirYigma } from './degerlendir'
import { KUSURLAR, type KatSeviyesi, type Konum } from './ryteie'
import { tehlike, type TehlikeGirdisi, type ZeminCevabi } from './tehlike'
import type { YigmaCevaplari } from './yigma'

function nizam(n: string): Cevap<NizamCevabi> {
  if (n === 'bilmiyorum') return n
  if (n === 'ayrik') return { tip: n }
  const [katSeviyesi, konum] = n.split('-') as [KatSeviyesi, Konum]
  return { tip: 'bitisik', katSeviyesi, konum }
}

describe('bağımsız ikinci hesapla eşdeğerlik', () => {
  it.each(fikstur.ornekler.map((o, i) => [i + 1, o.yontem, o] as const))('örnek %i (%s)', (_, yontem, o) => {
    const { kaynak, zemin, bant } = o.tehlike
    const ss = Number(o.tehlike.ss)
    const t = (
      kaynak === 'tdth'
        ? { kaynak, ss, zemin }
        : { kaynak, ss, zemin, bant: { altOran: Number(bant![0]), ustOran: Number(bant![1]) } }
    ) as TehlikeGirdisi
    const c = { ...o.cevaplar, nizam: nizam(o.cevaplar.nizam) } as Record<string, unknown>
    const d =
      yontem === 'yigma'
        ? degerlendirYigma(c as YigmaCevaplari, t)
        : degerlendir(
            {
              ...c,
              kusurlar: Object.fromEntries(KUSURLAR.map((k) => [k, c[k]])),
            } as unknown as FormCevaplari,
            t,
          )
    expect({
      bolgeler: [d.tehlike.bolgeKotu, d.tehlike.bolgeIyi],
      pp: [d.kotu.pp, d.iyi.pp],
      bant: d.bant.bant,
    }).toEqual(o.beklenen)
  })

  it.each(Object.entries(fikstur.bolgeParcalari))(
    'zemin %s: S_S 0,001 … 4,000 arasındaki her değerde bölge aynı (sınırlar dahil)',
    (zemin, parcalar) => {
      const farkli: string[] = []
      let p = 0
      for (let n = 1; n <= 4000; n++) {
        if (p + 1 < parcalar.length && n >= Number(parcalar[p + 1][0])) p++
        const b = tehlike({ kaynak: 'tdth', ss: n / 1000, zemin: zemin as ZeminCevabi }).bolgeKotu
        if (b !== parcalar[p][1]) farkli.push(`${n / 1000}: ${b}, beklenen ${parcalar[p][1]}`)
      }
      expect(farkli).toEqual([])
    },
  )
})
