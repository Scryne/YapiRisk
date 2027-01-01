// Hata halleri ve yanlış güven: eksik veri, harita, başka bina, başka sekme, paylaşılan cevaplar.
import { expect, test, type Page } from '@playwright/test'
import { doldur, hazirBekle, KUSURSUZ_4_KAT } from './yardim.ts'

// İstekler sayfadan yakalanabilsin diye servis çalışanı kapalı; çevrimdışı davranış cevrimdisi.spec.ts'te.
test.use({ serviceWorkers: 'block' })

const MANISA = '/#konum=38.614,27.4303'
const KOMSU = '/#konum=38.62,27.44'
const ANAHTAR = 'yapirisk:degerlendirme:v1'

async function sonucaGit(page: Page) {
  await page.goto(MANISA)
  await page.getByRole('button', { name: 'Sorulara başla' }).click()
  await doldur(page, KUSURSUZ_4_KAT)
  await expect(page.getByTestId('bant')).toBeVisible()
}

const paylasim = (o: object) => `/#paylas=${Buffer.from(JSON.stringify(o)).toString('base64url')}`
const KUSURLAR = {
  yumusakKat: false,
  duseydeDuzensizlik: false,
  agirCikma: false,
  plandaDuzensizlik: false,
  kisaKolon: false,
  zeminEgimi: false,
}
const TAM = {
  malzeme: 'betonarme',
  kat: 4,
  sistem: 'BAC',
  kalite: 'iyi',
  kusurlar: KUSURLAR,
  nizam: 'ayrik',
  zemin: 'ZC',
}

test('bölge verisi inmezse değerlendirme açılmaz; Yeniden dene ile düzelir', async ({ page }) => {
  let bozuk = true
  await page.route('**/data/izmir/tehlike-eshm20.json', (r) =>
    bozuk ? r.fulfill({ status: 503, body: '' }) : r.continue(),
  )
  await page.goto('/')
  await expect(page.getByRole('alert')).toContainText('Bölge verisi yüklenemedi')
  await expect(page.getByRole('heading', { name: '1. Binanızı bulun' })).toHaveCount(0)
  bozuk = false
  await page.getByRole('button', { name: 'Yeniden dene' }).click()
  await hazirBekle(page)
})

test('tehlike ızgarasında eksik hücre varsa sonuç hesaplanmaz, hata yazılır', async ({ page }) => {
  await page.route('**/data/manisa/tehlike-eshm20.json', async (r) => {
    const yanit = await r.fetch()
    const veri = await yanit.json()
    veri.izgaralar.SS.degerler[5][5] = null
    await r.fulfill({ json: veri })
  })
  await page.goto(MANISA)
  await expect(page.getByRole('alert')).toContainText('Bölge verisi yüklenemedi')
  await expect(page.getByTestId('ss-degeri')).toHaveCount(0)
})

test('bina çizimleri inmezse "bina yok" denmez; yeniden yüklenir', async ({ page }) => {
  let bozuk = true
  let istek = 0
  await page.route('**/bina/*/*.json.gz', (r) => {
    istek++
    return bozuk ? r.abort() : r.continue()
  })
  await page.goto('/#harita=17/38.614/27.4303')
  await hazirBekle(page)
  await expect(page.getByText('bir kısmı yüklenemedi')).toBeVisible({ timeout: 20_000 })
  // Sunucu hâlâ kapalıyken deneme düğmeyi ve uyarıyı kaldırmaz, kendi kendine istek döngüsü de başlamaz.
  const dugme = page.getByRole('button', { name: 'Binaları yeniden yükle' })
  await dugme.click()
  await expect(dugme).toBeVisible()
  await page.waitForTimeout(1_500)
  const once = istek
  await page.waitForTimeout(1_500)
  expect(istek).toBe(once)

  bozuk = false
  await dugme.click()
  await expect(page.getByText('Binanızın çizimine dokunun.')).toBeVisible({ timeout: 20_000 })
  await expect(dugme).toHaveCount(0)
})

test('taban harita gelmezse binalar yine çiziliyor ve seçilebiliyor', async ({ page }) => {
  await page.route('https://tiles.openfreemap.org/**', (r) => r.abort())
  await page.goto('/#harita=17/38.614/27.4303')
  await hazirBekle(page)
  await expect(page.getByText('Taban harita alınamadı')).toBeVisible({ timeout: 20_000 })
  await expect(page.getByText('Binanızın çizimine dokunun.')).toBeVisible({ timeout: 20_000 })
  await expect(async () => {
    const vp = page.viewportSize()!
    const x = vp.width * (0.5 + Math.random() * 0.4)
    await page.mouse.click(x, vp.height * (0.1 + Math.random() * 0.25))
    await expect(page.getByRole('heading', { name: 'Seçilen bina' })).toBeVisible({ timeout: 500 })
  }).toPass({ timeout: 25_000 })
})

test('WebGL yoksa uygulama boş ekrana düşmez', async ({ page }) => {
  await page.addInitScript(() => {
    const asil = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      tur: string,
      ...a: unknown[]
    ) {
      return tur.startsWith('webgl') ? null : (asil as (...x: unknown[]) => unknown).call(this, tur, ...a)
    } as typeof asil
  })
  await page.goto('/')
  await hazirBekle(page)
  await expect(page.getByText('Harita bu tarayıcıda açılamadı')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Sayfayı yenile' })).toBeVisible()
})

test('başka bina seçilince eski cevaplarla sonuç gösterilmez; önce sorulur', async ({ page }) => {
  await sonucaGit(page)
  await page.goto(KOMSU)
  const soru = page.getByTestId('cevap-aidiyeti')
  await expect(soru).toContainText('başka bir bina için')
  await expect(page.getByTestId('bant')).toHaveCount(0)
  await expect(page.getByRole('article', { includeHidden: true })).toHaveCount(0) // yazdırılacak rapor da yok
  await page.reload()
  await expect(soru).toBeVisible()

  // İlk binaya dönünce cevaplar yerinde.
  await page.goto(MANISA)
  await expect(page.getByRole('button', { name: 'Cevaplarımı göster' })).toBeVisible()

  await page.goto(KOMSU)
  await soru.getByRole('button', { name: 'Cevaplar bu bina için de geçerli' }).click()
  await expect(page.getByTestId('bant')).toBeVisible()

  await page.goto(MANISA)
  await soru.getByRole('button', { name: 'Bu bina için baştan başla' }).click()
  await expect(page.getByText('Soru 1 / 13')).toBeVisible()
  await expect(page.getByRole('radio', { checked: true })).toHaveCount(0)
})

test('form açıkken haritada başka binaya dokunmak cevapları ona yazmaz', async ({ page }) => {
  await sonucaGit(page)
  await expect(async () => {
    const vp = page.viewportSize()!
    await page.mouse.click(vp.width * (0.5 + Math.random() * 0.35), vp.height * (0.04 + Math.random() * 0.14))
    await expect(page.getByTestId('cevap-aidiyeti')).toBeVisible({ timeout: 500 })
  }).toPass({ timeout: 25_000 })
  await expect(page.getByTestId('bant')).toHaveCount(0)
})

test('iki sekme: cevap öbür sekmeye geçer, Temizle orada da siler', async ({ page, context }) => {
  await page.goto(MANISA)
  await page.getByRole('button', { name: 'Sorulara başla' }).click()
  const ikinci = await context.newPage()
  await ikinci.goto('/')
  await expect(ikinci.getByRole('heading', { name: 'Seçilen nokta' })).toBeVisible()

  await page.getByRole('radio', { name: /^Betonarme/ }).check()
  await expect(ikinci.getByRole('button', { name: /Sorulara devam et/ })).toBeVisible()

  await ikinci.getByRole('button', { name: 'Temizle' }).click()
  await ikinci.getByRole('alertdialog').getByRole('button', { name: 'Değerlendirmeyi sil' }).click()
  await expect(page.getByRole('heading', { name: '1. Binanızı bulun' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Seçilen nokta' })).toHaveCount(0)
  expect(await page.evaluate((k) => localStorage.getItem(k), ANAHTAR)).toBeNull()
})

test('depolama kapalıysa değerlendirme çalışır ve kalıcı olmadığı söylenir', async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('engelli', 'SecurityError')
      },
    }),
  )
  await sonucaGit(page)
  await expect(page.getByText('cevaplarınız silinir')).toBeVisible()
})

test('paylaşılan bağlantı: cevapların başkasından geldiği ekranda ve raporda yazar', async ({ page }) => {
  await page.goto(paylasim({ v: 1, k: [38.614, 27.4303], t: TAM, s: null }))
  await expect(page.getByTestId('bant')).toBeVisible()
  await expect(page.getByTestId('paylasilan-notu')).toBeVisible()
  await page.emulateMedia({ media: 'print' })
  await expect(page.getByRole('article')).toContainText('size gönderilen bağlantıdan')
})

test('paylaşılan bağlantıda cevaplar aynı ama bina farklıysa seçim sorulmadan değişmez', async ({ page }) => {
  await page.goto(paylasim({ v: 1, k: [38.614, 27.4303], t: TAM, s: null }))
  await expect(page.getByTestId('bant')).toBeVisible()
  await page.goto(paylasim({ v: 1, k: [38.62, 27.44], t: TAM, s: null }))
  await expect(page.getByRole('alertdialog')).toBeVisible()
  const merkez = () =>
    page.evaluate((k) => JSON.parse(localStorage.getItem(k)!).secim.merkez as number[], ANAHTAR)
  expect(await merkez()).toEqual([27.4303, 38.614])
})

test('paylaşılan kapsam dışı bina: sonuç yerine kapsam dışı ekranı', async ({ page }) => {
  await page.goto(paylasim({ v: 1, k: [38.614, 27.4303], t: { ...TAM, kat: '8+' }, s: null }))
  await expect(page.getByRole('heading', { name: 'Bu bina yöntemin kapsamı dışında' })).toBeVisible()
  await expect(page.getByTestId('bant')).toHaveCount(0)
  await page.getByRole('button', { name: 'Cevabımı değiştir' }).click()
  await expect(page.getByText('Soru 2 / 13')).toBeVisible()
})

test('şüpheli AFAD değeri öncelikle birlikte ve raporda uyarılıyor', async ({ page }) => {
  await sonucaGit(page)
  await expect(page.getByTestId('supheli-tdth')).toHaveCount(0)
  await page.getByText('Resmî tehlike değeriyle kesinleştirin').click()
  await page.getByLabel(/TDTH raporundaki/).fill('0,2')
  await page.getByRole('button', { name: 'Değeri kullan' }).click()
  await expect(page.getByTestId('supheli-tdth')).toContainText('sonuç yanlıştır')
  await page.emulateMedia({ media: 'print' })
  await expect(page.getByRole('article')).toContainText('sonuç yanlıştır')
})

test('içerik güvenlik politikası her sayfada var ve yabancı adrese isteği engelliyor', async ({ page }) => {
  for (const yol of ['/', '/yontem.html', '/veri.html', '/inceleme.html', '/hakkinda.html']) {
    await page.goto(yol)
    const politika = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content')
    expect(politika, yol).toContain("default-src 'none'")
    const gitti = await page.evaluate(() =>
      fetch('https://example.com/', { mode: 'no-cors' }).then(
        () => true,
        () => false,
      ),
    )
    expect(gitti, yol).toBe(false)
  }
})
