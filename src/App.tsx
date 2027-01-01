import { Crosshair, LoaderCircle, MousePointerClick, Satellite, WifiOff } from 'lucide-react'
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { MahalleArama } from '@/arama/MahalleArama'
import { Button } from '@/components/ui/button'
import { Form } from '@/form/Form'
import { CevapAidiyeti } from '@/form/CevapAidiyeti'
import { KAYIT_ANAHTARI, kayitOku, kayitSil, kayitYapilabilir, kayitYaz } from '@/form/kayit'
import { TemizleDugmesi } from '@/form/TemizleDugmesi'
import { useCevrimici } from '@/lib/cevrimici'
import { gezintiOnbelleginiSil } from '@/servis-calisani'
import { paylasimOku, paylasimParcasi, type Paylasim } from '@/form/paylasim'
import { PaylasimOnayi } from '@/form/PaylasimOnayi'
import { adimlar, bosMu, bosTaslak, type Taslak } from '@/form/taslak'
import { cn } from '@/lib/utils'
import { Rapor } from '@/sonuc/Rapor'
import { sonucHesapla } from '@/sonuc/sonuc'
import { baglantiOku } from '@/harita/baglanti'
import {
  BINA_YAKINLIGI,
  konumAnahtari,
  type BinaDurumu,
  type HaritaHedefi,
  type Secim,
} from '@/harita/tipler'
import { HataSiniri } from '@/HataSiniri'
import { UYDU_ANAHTARI } from '@/harita/uydu'
import { SecimKarti } from '@/panel/SecimKarti'
import { adlarListesi, bolgeBul, tumBolgeleriYukle, type BolgePaketi } from '@/veri/bolge'
import { bilineer } from '@/yontem/tehlike'

// MapLibre (~1 MB) ayrı parçada; panel ve arama harita yüklenmeden kullanılabilir.
const Harita = lazy(() => import('@/harita/Harita').then((m) => ({ default: m.Harita })))

type Yukleme = { durum: 'yukleniyor' } | { durum: 'hata' } | { durum: 'hazir'; paketler: BolgePaketi[] }

const MAHALLE_YAKINLIGI = 15.5
const KONUM_YAKINLIGI = 17

export default function App() {
  const [yukleme, setYukleme] = useState<Yukleme>({ durum: 'yukleniyor' })
  // Önceki ziyaretten kalan değerlendirme (yalnız bu tarayıcıda, K-1).
  const [ilkKayit] = useState(kayitOku)
  const [secim, setSecim] = useState<Secim | null>(ilkKayit?.secim ?? null)
  const [taslak, setTaslak] = useState<Taslak>(ilkKayit?.taslak ?? bosTaslak())
  const [adim, setAdim] = useState(ilkKayit?.adim ?? 0)
  const [formda, setFormda] = useState(false)
  const [tdth, setTdth] = useState(() =>
    ilkKayit?.tdthSs ? { ss: ilkKayit.tdthSs, anahtar: konumAnahtari(ilkKayit.secim) } : null,
  )
  // Cevapların verildiği bina; seçim değişince eski cevaplarla sonuç gösterilmez (CevapAidiyeti sorar).
  const [cevapKonumu, setCevapKonumu] = useState(
    () => ilkKayit?.cevapKonumu ?? konumAnahtari(ilkKayit?.secim ?? null),
  )
  const [paylasilan, setPaylasilan] = useState(ilkKayit?.paylasilan ?? false)
  const baskaBina = secim !== null && !bosMu(taslak) && cevapKonumu !== konumAnahtari(secim)
  // TDTH değeri girildiği konuma aittir; seçim değişince kendiliğinden düşer.
  const tdthSs = tdth && tdth.anahtar === konumAnahtari(secim) ? tdth.ss : null
  // Form kapanınca (Haritaya dön, Temizle) odak kaldırılan düğmede kalmasın: devam düğmesine ya da başlığa.
  const [odakIstegi, setOdakIstegi] = useState(0)
  const devamRef = useRef<HTMLButtonElement>(null)
  const bulBaslikRef = useRef<HTMLHeadingElement>(null)
  const [hedef, setHedef] = useState<HaritaHedefi | null>(() =>
    ilkKayit?.secim ? { merkez: ilkKayit.secim.merkez, yakinlik: KONUM_YAKINLIGI, sira: 1 } : null,
  )
  const [noktaModu, setNoktaModu] = useState(false)
  const [yakinlik, setYakinlik] = useState(0)
  const [bosTiklama, setBosTiklama] = useState(false)
  const [binaDurumu, setBinaDurumu] = useState<BinaDurumu>('yukleniyor')
  const [deneme, setDeneme] = useState(0)
  const [tabanHatasi, setTabanHatasi] = useState(false)
  const [haritaCoktu, setHaritaCoktu] = useState(false)
  const [kayitYok] = useState(() => !kayitYapilabilir())
  const [yuklemeSirasi, setYuklemeSirasi] = useState(0)
  const [uydu, setUydu] = useState(false)
  const [uyduHatasi, setUyduHatasi] = useState(false)
  const panelRef = useRef<HTMLElement>(null)
  const [bosluk, setBosluk] = useState({ sol: 0, alt: 0 })

  // Panelin kapladığı kenar: masaüstünde sol, telefonda alt. Harita merkezi kalan alana göre.
  useEffect(() => {
    const panel = panelRef.current
    if (!panel) return
    const genis = window.matchMedia('(min-width: 768px)')
    const olc = () => {
      const r = panel.getBoundingClientRect()
      // Yazdırılırken panel gizlidir; sıfır ölçü harita merkezini kaydırırdı.
      if (r.width === 0) return
      setBosluk(
        genis.matches
          ? { sol: Math.round(r.right), alt: 0 }
          : { sol: 0, alt: Math.round(window.innerHeight - r.top) },
      )
    }
    olc()
    const gozlemci = new ResizeObserver(olc)
    gozlemci.observe(panel)
    genis.addEventListener('change', olc)
    window.addEventListener('resize', olc)
    return () => {
      gozlemci.disconnect()
      genis.removeEventListener('change', olc)
      window.removeEventListener('resize', olc)
    }
  }, [])

  useEffect(() => {
    let iptal = false
    tumBolgeleriYukle()
      .then((paketler) => {
        if (!iptal) setYukleme({ durum: 'hazir', paketler })
      })
      .catch((e: unknown) => {
        if (iptal) return
        console.warn('Bölge verisi yüklenemedi', e)
        setYukleme({ durum: 'hata' })
      })
    return () => {
      iptal = true
    }
  }, [yuklemeSirasi])

  // Değerlendirme değiştikçe tarayıcıya yazılır; boşsa kayıt tutulmaz.
  useEffect(() => {
    if (secim === null && adim === 0 && bosMu(taslak)) kayitSil()
    else kayitYaz({ secim, taslak, adim, tdthSs, cevapKonumu, ...(paylasilan && { paylasilan: true }) })
  }, [secim, taslak, adim, tdthSs, cevapKonumu, paylasilan])

  // Aynı değerlendirme başka sekmede değişti ya da silindi: bu sekme de onu gösterir. Yoksa son yazan öbürünün
  // cevaplarını ezer, "Temizle"den sonra silinen kayıt buradan geri yazılırdı.
  useEffect(() => {
    const degisti = (e: StorageEvent) => {
      if (e.key !== null && e.key !== KAYIT_ANAHTARI) return
      const k = kayitOku()
      const anahtar = konumAnahtari(k?.secim ?? null)
      const konum = k?.cevapKonumu ?? anahtar
      setSecim(k?.secim ?? null)
      setTaslak(k?.taslak ?? bosTaslak())
      setAdim(k?.adim ?? 0)
      setTdth(k?.tdthSs ? { ss: k.tdthSs, anahtar } : null)
      setCevapKonumu(konum)
      setPaylasilan(k?.paylasilan ?? false)
      if (!k?.secim || (konum !== anahtar && !bosMu(k.taslak))) setFormda(false)
    }
    window.addEventListener('storage', degisti)
    return () => window.removeEventListener('storage', degisti)
  }, [])

  useEffect(() => {
    if (odakIstegi) (devamRef.current ?? bulBaslikRef.current)?.focus()
  }, [odakIstegi])

  const haritaya = () => {
    setFormda(false)
    setOdakIstegi((n) => n + 1)
  }

  const temizle = () => {
    kayitSil()
    void gezintiOnbelleginiSil()
    setSecim(null)
    setTaslak(bosTaslak())
    setAdim(0)
    setTdth(null)
    setPaylasilan(false)
    haritaya()
  }

  const paketler = yukleme.durum === 'hazir' ? yukleme.paketler : null
  const cevrimici = useCevrimici()
  const hazir = paketler !== null
  // Bağlantı geri gelince inemeyen bina parçaları kendiliğinden yeniden istenir.
  useEffect(() => {
    const geldi = () => setDeneme((n) => n + 1)
    window.addEventListener('online', geldi)
    return () => window.removeEventListener('online', geldi)
  }, [])
  const mahalleler = useMemo(() => paketler?.flatMap((p) => p.mahalleler) ?? [], [paketler])
  const adlar = useMemo(() => paketler?.map((p) => p.kayit.ad) ?? [], [paketler])

  // Paylaşılan değerlendirme (#paylas): açılınca sonuç gösterilir; adres temizlenir ki yenileyince yeniden açılmasın.
  const mevcutRef = useRef({ taslak, secim })
  const paylasimiAcRef = useRef<(p: Paylasim) => void>(() => {})
  const [bekleyenPaylasim, setBekleyenPaylasim] = useState<Paylasim | null>(null)
  const paylasimiAc = (p: Paylasim) => {
    setSecim(p.secim)
    setTaslak(p.taslak)
    setAdim(adimlar(p.taslak).length)
    setTdth(p.tdthSs ? { ss: p.tdthSs, anahtar: konumAnahtari(p.secim) } : null)
    setHedef((h) => ({ merkez: p.secim.merkez, yakinlik: KONUM_YAKINLIGI, sira: (h?.sira ?? 0) + 1 }))
    setCevapKonumu(konumAnahtari(p.secim))
    setPaylasilan(true)
    setFormda(true)
    setBekleyenPaylasim(null)
  }
  // Adres dinleyicisi güncel taslağı ve işleyiciyi görsün (dinleyici yalnız veri hazır olunca bir kez kurulur).
  useEffect(() => {
    mevcutRef.current = { taslak, secim }
    paylasimiAcRef.current = paylasimiAc
  })

  // Adresteki #paylas / #konum / #harita: açılışta ve sonradan değişince.
  useEffect(() => {
    if (!hazir) return
    const oku = () => {
      const p = paylasimOku(window.location.hash)
      if (p) {
        history.replaceState(null, '', window.location.pathname + window.location.search)
        const { taslak: t, secim: s } = mevcutRef.current
        const ayni =
          JSON.stringify(t) === JSON.stringify(p.taslak) && konumAnahtari(s) === konumAnahtari(p.secim)
        if (bosMu(t) || ayni) paylasimiAcRef.current(p)
        else setBekleyenPaylasim(p)
        return
      }
      const b = baglantiOku(window.location.hash)
      if (!b) return
      if (b.tip === 'konum') {
        setSecim({ tip: 'nokta', merkez: b.merkez })
        setBosTiklama(false)
        setFormda(false)
      }
      const yakinlik = b.tip === 'konum' ? KONUM_YAKINLIGI : b.yakinlik
      setHedef((h) => ({ merkez: b.merkez, yakinlik, sira: (h?.sira ?? 0) + 1 }))
    }
    oku()
    window.addEventListener('hashchange', oku)
    return () => window.removeEventListener('hashchange', oku)
  }, [hazir])
  // Seçilen noktayı sınırı içine alan bölge; tehlike o bölgenin ızgarasından okunur.
  const secimBolgesi = useMemo(
    () => (paketler && secim ? bolgeBul(paketler, secim.merkez) : null),
    [paketler, secim],
  )
  const ss = useMemo(() => {
    if (!secimBolgesi || !secim) return null
    const [boylam, enlem] = secim.merkez
    return bilineer(secimBolgesi.tehlike.izgaralar.SS, enlem, boylam)
  }, [secimBolgesi, secim])

  const sonuc = useMemo(
    () =>
      baskaBina
        ? null
        : sonucHesapla(
            taslak,
            ss,
            tdthSs,
            secimBolgesi?.kayit ?? null,
            paketler?.map((p) => p.kayit),
          ),
    [baskaBina, taslak, ss, tdthSs, secimBolgesi, paketler],
  )

  const sec = (s: Secim) => {
    setSecim(s)
    // Form açıkken haritada başka bina seçildiyse cevaplar ona yazılmasın; panel önce sorar.
    if (!bosMu(taslak) && konumAnahtari(s) !== cevapKonumu) setFormda(false)
    setNoktaModu(false)
    setBosTiklama(false)
  }

  return (
    <>
      {/* data-yakinlik: harita durduğunda (moveend) güncellenir; uçtan uca testler uçuşun bitmesini bununla bekler. */}
      <main
        className="relative h-dvh overflow-hidden bg-background print:hidden"
        data-yakinlik={yakinlik.toFixed(1)}
      >
        {paketler && (
          <HataSiniri yedek={null} onHata={() => setHaritaCoktu(true)}>
            <Suspense>
              <Harita
                paketler={paketler}
                secim={secim}
                hedef={hedef}
                noktaModu={noktaModu}
                uydu={uydu}
                onUyduHatasi={() => {
                  setUydu(false)
                  setUyduHatasi(true)
                }}
                bosluk={bosluk}
                onSecim={sec}
                onBosTiklama={() => setBosTiklama(true)}
                onYakinlik={setYakinlik}
                onBinaDurumu={setBinaDurumu}
                onTabanHatasi={() => setTabanHatasi(true)}
                deneme={deneme}
              />
            </Suspense>
          </HataSiniri>
        )}

        {paketler && UYDU_ANAHTARI && !haritaCoktu && (
          <button
            type="button"
            aria-pressed={uydu}
            aria-label="Uydu görünümü"
            title="Uydu görünümü"
            onClick={() => {
              setUydu((u) => !u)
              setUyduHatasi(false)
            }}
            className="absolute top-24 right-2.5 z-10 flex size-9 items-center justify-center rounded-sm border border-border bg-surface text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring aria-pressed:bg-primary aria-pressed:text-primary-foreground"
          >
            <Satellite className="size-5" aria-hidden="true" />
          </button>
        )}
        {uydu && (
          // MapTiler ücretsiz planı logoyu şart koşar; dosya bizden servis edilir.
          <a
            href="https://www.maptiler.com/"
            target="_blank"
            rel="noopener"
            className="absolute left-2.5 z-10 md:bottom-2.5 md:left-[25rem]"
            style={{ bottom: bosluk.alt ? bosluk.alt + 10 : undefined }}
          >
            <img src={`${import.meta.env.BASE_URL}maptiler-logo.svg`} alt="MapTiler" width={67} height={20} />
          </a>
        )}

        <aside
          ref={panelRef}
          aria-label={formda ? 'Değerlendirme' : 'Bina bulma'}
          className={cn(
            'absolute inset-x-0 bottom-0 z-10 overflow-y-auto rounded-t-lg border border-b-0 border-border bg-surface px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] supports-[backdrop-filter]:bg-glass supports-[backdrop-filter]:backdrop-blur-md md:top-4 md:bottom-auto md:left-4 md:max-h-[calc(100dvh-2rem)] md:w-[23rem] md:rounded-lg md:border-b',
            // Telefonda form sabit yükseklikte: adımlar arasında panel ve harita merkezi zıplamasın. Bina bulma
            // panelinin en az yüksekliği yüklenmiş içeriğe yakın: veri gelince panel alttan uzayıp kaymasın (CLS).
            formda
              ? 'flex h-[78dvh] flex-col pb-0 md:h-auto'
              : 'max-h-[48dvh] min-h-[min(48dvh,20rem)] md:min-h-0',
          )}
        >
          <header className="flex items-baseline justify-between gap-3">
            <h1 className="text-headline">YapiRisk</h1>
            <p className="text-body-sm text-muted-foreground">Deprem riski ön değerlendirmesi</p>
          </header>

          {yukleme.durum === 'yukleniyor' && (
            <p className="mt-4 flex items-center gap-2 text-body-sm text-muted-foreground" role="status">
              <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
              Bölge verisi yükleniyor
            </p>
          )}
          {yukleme.durum === 'hata' && (
            <div className="mt-4 flex flex-col gap-3">
              <p className="text-body-sm text-pretty text-error" role="alert">
                Bölge verisi yüklenemedi; bu veri olmadan değerlendirme yapılamaz. Bağlantınızı kontrol edip
                yeniden deneyin. Önceki cevaplarınız bu tarayıcıda duruyor.
              </p>
              <Button
                variant="outline"
                className="h-11"
                onClick={() => {
                  setYukleme({ durum: 'yukleniyor' })
                  setYuklemeSirasi((n) => n + 1)
                }}
              >
                Yeniden dene
              </Button>
            </div>
          )}

          {!cevrimici && (
            <p className="mt-4 flex gap-2 text-body-sm text-pretty text-muted-foreground" role="status">
              <WifiOff className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              Bağlantı yok. Sorular ve sonuç çalışmaya devam eder; daha önce açmadığınız harita bölümleri ve
              binalar görünmez.
            </p>
          )}

          {kayitYok && (
            <p className="mt-4 text-body-sm text-pretty text-uncertainty" role="status">
              Tarayıcınız kayda izin vermiyor ya da depolama alanı dolu. Değerlendirme çalışır, ama sayfayı
              kapatınca cevaplarınız silinir.
            </p>
          )}

          {paketler && formda && (
            <div className="mt-2 flex flex-1 flex-col">
              <Form
                taslak={taslak}
                adim={adim}
                sonuc={sonuc}
                merkez={secim?.merkez ?? null}
                onTaslak={(t) => {
                  setTaslak(t)
                  setCevapKonumu(konumAnahtari(secim))
                }}
                paylasilan={paylasilan}
                onAdim={setAdim}
                onHaritaya={haritaya}
                onTemizle={temizle}
                onTdth={(ss) => setTdth(ss === null ? null : { ss, anahtar: konumAnahtari(secim) })}
                onYazdir={() => window.print()}
                paylasimAdresi={
                  secim
                    ? `${window.location.origin}${window.location.pathname}${paylasimParcasi({ secim, taslak, tdthSs })}`
                    : null
                }
              />
            </div>
          )}

          {paketler && !formda && (
            <div className="mt-4 flex flex-col gap-3">
              <h2 ref={bulBaslikRef} tabIndex={-1} className="text-label text-balance outline-none">
                1. Binanızı bulun
              </h2>
              <MahalleArama
                kayitlar={mahalleler}
                bolgeAdi={adlar.join(' ')}
                onSec={(k) => {
                  setHedef((h) => ({
                    merkez: k.konum,
                    yakinlik: MAHALLE_YAKINLIGI,
                    sira: (h?.sira ?? 0) + 1,
                  }))
                  setBosTiklama(false)
                }}
              />

              <p className="flex gap-2 text-body-sm text-pretty text-muted-foreground" aria-live="polite">
                <MousePointerClick className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                {haritaCoktu
                  ? 'Harita bu tarayıcıda açılamadı; bina seçmek için harita gerekir.'
                  : noktaModu
                    ? 'Haritada binanızın bulunduğu yere dokunun.'
                    : yakinlik < BINA_YAKINLIGI
                      ? 'Mahallenizi seçin ya da binaları görene kadar yakınlaştırın.'
                      : binaDurumu === 'yukleniyor'
                        ? 'Bina çizimleri yükleniyor.'
                        : binaDurumu === 'hata'
                          ? 'Buradaki bina çizimlerinin bir kısmı yüklenemedi; eksik binalar haritada görünmez.'
                          : bosTiklama
                            ? 'Dokunduğunuz yerde çizili bina yok. Binanız haritada yoksa konumunu nokta olarak seçin.'
                            : 'Binanızın çizimine dokunun.'}
              </p>

              {haritaCoktu && (
                <div className="flex flex-col gap-2">
                  <p className="text-body-sm text-pretty text-error" role="alert">
                    Bağlantınızı kontrol edip sayfayı yenileyin. Sorun sürerse tarayıcınızda donanım
                    hızlandırmayı (WebGL) açın ya da başka bir tarayıcı deneyin.
                  </p>
                  <Button variant="outline" className="h-11" onClick={() => window.location.reload()}>
                    Sayfayı yenile
                  </Button>
                </div>
              )}
              {binaDurumu === 'hata' && yakinlik >= BINA_YAKINLIGI && !haritaCoktu && (
                <Button variant="outline" className="h-11" onClick={() => setDeneme((n) => n + 1)}>
                  Binaları yeniden yükle
                </Button>
              )}
              {tabanHatasi && (
                <p className="text-body-sm text-pretty text-uncertainty" role="status">
                  Taban harita alınamadı; yollar ve yer adları görünmüyor. İl sınırı, bina çizimleri ve sonuç
                  çalışıyor. Sayfayı yenileyince yeniden denenir.
                </p>
              )}

              <Button
                variant={noktaModu ? 'default' : 'outline'}
                className="h-11 justify-start"
                aria-pressed={noktaModu}
                onClick={() => setNoktaModu((m) => !m)}
              >
                <Crosshair data-icon="inline-start" />
                {noktaModu ? 'Nokta seçimini iptal et' : 'Binam haritada yok, konumu işaretleyeceğim'}
              </Button>

              {uydu && (
                <p className="text-body-sm text-pretty text-muted-foreground">
                  Uydu görüntüsü MapTiler&apos;dan yükleniyor; baktığınız bölge MapTiler&apos;a iletilir.
                  Kapatmak için uydu düğmesine yeniden dokunun.
                </p>
              )}
              {uyduHatasi && (
                <p className="text-body-sm text-pretty text-error" role="alert">
                  Uydu görüntüsü şu an alınamıyor. Koyu haritayla devam edebilirsiniz.
                </p>
              )}

              {secim && (
                <SecimKarti
                  secim={secim}
                  bolgeAdi={adlarListesi(adlar)}
                  ss={ss}
                  onKaldir={() => setSecim(null)}
                />
              )}

              {secim && ss !== null && baskaBina && (
                <CevapAidiyeti
                  onGecerli={() => {
                    setCevapKonumu(konumAnahtari(secim))
                    setFormda(true)
                  }}
                  onBastan={() => {
                    setTaslak(bosTaslak())
                    setAdim(0)
                    setTdth(null)
                    setPaylasilan(false)
                    setCevapKonumu(konumAnahtari(secim))
                    setFormda(true)
                  }}
                />
              )}
              {secim && ss !== null && !baskaBina && (
                <>
                  <h2 className="mt-1 text-label text-balance">2. Binanızı tanımlayın</h2>
                  <Button ref={devamRef} className="h-11" onClick={() => setFormda(true)}>
                    {bosMu(taslak)
                      ? 'Sorulara başla'
                      : adim >= adimlar(taslak).length
                        ? 'Cevaplarımı göster'
                        : `Sorulara devam et (${adim + 1} / ${adimlar(taslak).length})`}
                  </Button>
                </>
              )}
              {!bosMu(taslak) && (
                <TemizleDugmesi onTemizle={temizle} className="h-11 justify-start self-start" />
              )}

              <nav
                aria-label="Bilgi sayfaları"
                className="flex flex-wrap gap-x-4 border-t border-border pt-1"
              >
                {[
                  ['yontem', 'Yöntem ve isabet'],
                  ['veri', 'Veri ve lisanslar'],
                  ['hakkinda', 'Hakkında'],
                ].map(([ad, etiket]) => (
                  <a
                    key={ad}
                    href={`${import.meta.env.BASE_URL}${ad}.html`}
                    className="flex min-h-11 items-center text-body-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                  >
                    {etiket}
                  </a>
                ))}
                <p className="basis-full pb-1 text-body-sm text-pretty text-muted-foreground">
                  Resmî RYTEİE 2019 Ek-A yöntemi; 2023 depreminin hasar kayıtlarıyla sınandı. Sonuç hüküm
                  değil, inceleme önceliğidir.
                </p>
              </nav>
            </div>
          )}
        </aside>
      </main>
      <PaylasimOnayi
        acik={bekleyenPaylasim !== null}
        onAc={() => bekleyenPaylasim && paylasimiAc(bekleyenPaylasim)}
        onVazgec={() => setBekleyenPaylasim(null)}
      />
      {sonuc && secim && secimBolgesi && (
        <Rapor
          sonuc={sonuc}
          secim={secim}
          taslak={taslak}
          bolgeAdi={secimBolgesi.kayit.ad}
          paylasilan={paylasilan}
        />
      )}
    </>
  )
}
