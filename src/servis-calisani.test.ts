// sw/sw.js tarayıcısız sınanır: sahte önbellek ve ağ ile.
import { readFileSync } from 'node:fs'
import { createContext, runInContext } from 'node:vm'
import { describe, expect, it, vi } from 'vitest'

type Istek = { url: string; method: string; mode: string }
const KOK = 'https://ornek.test/'
const STIL = 'https://tiles.openfreemap.org/styles/dark'
const KARO = 'https://tiles.openfreemap.org/planet/20260101/14/1/2.pbf'

function kur({ dolu = false } = {}) {
  const kayitlar = new Map<string, Response>()
  const dinleyiciler: Record<string, (e: unknown) => void> = {}
  const ag = vi.fn<(i: Istek) => Promise<Response>>()
  const bul = async (i: Istek | string) => kayitlar.get(typeof i === 'string' ? i : i.url)?.clone()
  const onbellek = {
    put: async (i: Istek, y: Response) => {
      if (dolu) throw new DOMException('dolu', 'QuotaExceededError')
      kayitlar.set(i.url, y)
    },
    keys: async () => [...kayitlar.keys()],
    delete: async (u: string) => kayitlar.delete(u),
  }
  const kaynak = readFileSync('sw/sw.js', 'utf8').replace('= __ONCEDEN__', '= []')
  runInContext(
    kaynak,
    createContext({
      self: {
        location: new URL('sw.js', KOK),
        addEventListener: (ad: string, f: (e: unknown) => void) => (dinleyiciler[ad] = f),
      },
      caches: { open: async () => onbellek, match: bul },
      fetch: ag,
      URL,
      Response,
      // Zayıf bağlantı beklemesi testte hemen dolar.
      setTimeout: (f: () => void) => setTimeout(f, 5),
    }),
  )
  const iste = (url: string, mode = 'cors') => {
    let yanit: Promise<Response> | undefined
    dinleyiciler.fetch({
      request: { url, method: 'GET', mode },
      respondWith: (y: Promise<Response>) => (yanit = y),
    })
    return yanit
  }
  return { kayitlar, ag, iste }
}

describe('servis çalışanı', () => {
  it('depolama doluyken ağdan gelen yanıt kaybolmaz', async () => {
    const s = kur({ dolu: true })
    s.ag.mockImplementation(async () => new Response('veri'))
    expect(await (await s.iste(KARO)!).text()).toBe('veri')
    expect(await (await s.iste(`${KOK}data/bolgeler.json`)!).text()).toBe('veri')
  })

  it('karo önbellekten gelir, ağa çıkmaz', async () => {
    const s = kur()
    s.kayitlar.set(KARO, new Response('eski'))
    expect(await (await s.iste(KARO)!).text()).toBe('eski')
    expect(s.ag).not.toHaveBeenCalled()
  })

  it('harita stili ağdan yenilenir; ağ yoksa kayıtlı kopya', async () => {
    const s = kur()
    s.kayitlar.set(STIL, new Response('eski'))
    s.ag.mockResolvedValueOnce(new Response('yeni'))
    expect(await (await s.iste(STIL)!).text()).toBe('yeni')
    await vi.waitFor(async () => expect(await s.kayitlar.get(STIL)!.clone().text()).toBe('yeni'))
    s.ag.mockRejectedValueOnce(new TypeError('ağ yok'))
    expect(await (await s.iste(STIL)!).text()).toBe('yeni')
  })

  it('ağ yanıt vermiyorsa ya da sunucu hata dönüyorsa kayıtlı kopya gelir', async () => {
    const s = kur()
    s.kayitlar.set(`${KOK}data/bolgeler.json`, new Response('kayıtlı'))
    s.ag.mockReturnValueOnce(new Promise(() => {}))
    expect(await (await s.iste(`${KOK}data/bolgeler.json`)!).text()).toBe('kayıtlı')
    s.ag.mockResolvedValueOnce(new Response('', { status: 503 }))
    expect(await (await s.iste(`${KOK}data/bolgeler.json`)!).text()).toBe('kayıtlı')
  })

  it('MapTiler ve öteki adreslere karışmaz', () => {
    const s = kur()
    expect(s.iste('https://api.maptiler.com/maps/satellite/256/1/1/1.jpg?key=x')).toBeUndefined()
  })
})
