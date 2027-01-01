// Çevrimdışı kullanım (Faz 6.7): binanın önünde çekim zayıfken de uygulama açılsın, daha önce gezilen harita ve
// binalar görünsün. Derlemede vite.config.ts'teki eklenti __SURUM__ ve __ONCEDEN__'i doldurup dist/sw.js yazar.
// Önbellek yalnız bu tarayıcıda; hiçbir şey dışarı gönderilmez (K-1). Uydu karoları (MapTiler) önbelleğe alınmaz.
/* global self, caches, fetch, URL, Response, setTimeout */

const SURUM = '__SURUM__'
/** Bina parçalarının sürümü: il paketlerinin kaynak.json özetleri; boru hattı parçaları değiştirince yenilenir. */
const PARCA_SURUMU = '__PARCA_SURUMU__'
/** Uygulama kabuğu ve il paketlerinin küçük dosyaları (göreli yollar, sw.js'e göre). */
const ONCEDEN = __ONCEDEN__
const KABUK = `yapirisk-kabuk-${SURUM}`
/** Gezilen bina parçaları ve taban harita karoları; sınırlı. Karolar uygulama sürümünden bağımsız. */
const PARCA = `yapirisk-parca-${PARCA_SURUMU}`
const KARO = 'yapirisk-karo'
const SINIR = { [PARCA]: 1500, [KARO]: 2500 }
const TABAN_HARITA = 'https://tiles.openfreemap.org/'

const kok = new URL('./', self.location).href

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches
      .open(KABUK)
      .then((c) => c.addAll(ONCEDEN.map((y) => new URL(y, kok).href)))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((adlar) =>
        Promise.all(
          adlar
            .filter((a) => a.startsWith('yapirisk-') && ![KABUK, PARCA, KARO].includes(a))
            .map((a) => caches.delete(a)),
        ),
      )
      .then(() => self.clients.claim()),
  )
})

/** Önbellek sınırı aşılınca en eski kayıtlar silinir (Cache API ekleme sırasını korur). */
async function kirp(ad) {
  const c = await caches.open(ad)
  const anahtarlar = await c.keys()
  const fazla = anahtarlar.length - SINIR[ad]
  for (let i = 0; i < fazla; i++) await c.delete(anahtarlar[i])
}

/** Depolama doluysa kayıt atlanır; ağdan gelen yanıt yine sayfaya ulaşır. */
async function kaydet(istek, ad, kopya) {
  try {
    await (await caches.open(ad)).put(istek, kopya)
    if (SINIR[ad]) await kirp(ad)
  } catch {
    // Kota dolu ya da önbellek kapalı: uygulama çevrimiçi olarak aynen çalışır.
  }
}

/** Önbellekte kopya varken zayıf bağlantıda ağ en çok bu kadar beklenir. */
const AG_BEKLEME = 5000

/** Önce ağ; ağ yoksa ya da yanıt gecikirse önbellek. Sayfalar, veri kaydı ve harita stili güncel kalsın. */
async function onceAg(istek, ad) {
  const kayitli = await caches.match(istek, { ignoreSearch: true, ignoreVary: true }).catch(() => undefined)
  const agdan = fetch(istek).then((yanit) => {
    if (yanit.ok) void kaydet(istek, ad, yanit.clone())
    return yanit
  })
  try {
    if (!kayitli) return await agdan
    agdan.catch(() => {})
    const gec = new Promise((coz) => setTimeout(() => coz(kayitli), AG_BEKLEME))
    const yanit = await Promise.race([agdan, gec])
    return yanit.ok ? yanit : kayitli
  } catch {
    if (kayitli) return kayitli
    if (istek.mode === 'navigate') {
      const ana = await caches.match(new URL('index.html', kok).href, { ignoreVary: true })
      if (ana) return ana
    }
    return Response.error()
  }
}

/**
 * Önce önbellek; yoksa ağdan alıp kaydet. Vary yok sayılır: sunucu `Vary: Origin` dönerse önceden alınan kopya modül
 * betiğinin (Origin başlıklı) isteğiyle eşleşmezdi (vite preview'da görüldü).
 */
async function onceOnbellek(istek, ad) {
  const kayitli = await caches.match(istek, { ignoreVary: true }).catch(() => undefined)
  if (kayitli) return kayitli
  const yanit = await fetch(istek)
  if (yanit.ok) void kaydet(istek, ad, yanit.clone())
  return yanit
}

self.addEventListener('fetch', (e) => {
  const istek = e.request
  if (istek.method !== 'GET') return
  const url = istek.url
  if (url.startsWith(TABAN_HARITA)) {
    // Karo, simge ve yazı adresleri sürümlü. Stil ve karo listesi değişir: eskisi süresiz kalmasın.
    const degisken =
      url.startsWith(`${TABAN_HARITA}styles/`) || /^planet\/?$/.test(url.slice(TABAN_HARITA.length))
    e.respondWith(degisken ? onceAg(istek, KARO) : onceOnbellek(istek, KARO))
    return
  }
  if (!url.startsWith(kok)) return
  const yol = url.slice(kok.length)
  if (istek.mode === 'navigate' || yol.endsWith('bolgeler.json')) e.respondWith(onceAg(istek, KABUK))
  else if (yol.startsWith('data/') && yol.includes('/bina/') && yol.endsWith('.json.gz'))
    e.respondWith(onceOnbellek(istek, PARCA))
  else e.respondWith(onceOnbellek(istek, KABUK))
})
