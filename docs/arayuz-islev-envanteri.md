# Arayüz işlev envanteri

Tarih: 2027-01-01. Amaç: arayüz sıfırdan yeniden yazılırken hiçbir işlevin, durumun ve uyarının kaybolmaması. Görünüm
(renk, düzen, yazı tipi) burada yazılı değildir. Metinler koddan alınmıştır; “test kimliği” yazan öznitelikler uçtan uca
testlerin tutunduğu noktalardır ve korunmalı ya da testlerle birlikte taşınmalıdır.

**Değişmeyecek dil kuralı:** sonuç “riskli / güvenli / sağlam / çürük” demez. Ekranda yapı tespiti izlenimi verilmez;
“profesyonel inceleme önceliği” denir. Kaynak: `src/sonuc/metinler.ts`.

## 1. Sayfalar

| Adres | Giriş | Bileşen | İçerik |
| --- | --- | --- | --- |
| `index.html` | `src/main.tsx` | `src/App.tsx` | Harita, bina bulma paneli, form, sonuç, yazdırma raporu |
| `yontem.html` | `src/sayfalar/main.tsx` (`body[data-sayfa]`) | `src/sayfalar/Yontem.tsx` | Yöntem ve isabet |
| `veri.html` | aynı | `src/sayfalar/Veri.tsx` | Veri ve lisanslar |
| `inceleme.html` | aynı | `src/sayfalar/Inceleme.tsx` | Profesyonel inceleme (6306 süreci) |
| `hakkinda.html` | aynı | `src/sayfalar/Hakkinda.tsx` | Feragat, aydınlatma, kapsam |

Her HTML'de: başlık, açıklama, canonical, simgeler, manifest, Open Graph ve Twitter etiketleri, `theme-color`;
derlemede içerik güvenlik politikası `<meta>` olarak eklenir (`vite.config.ts` → `icerikPolitikasi`). Yeni bir dış kaynak
(font, betik, görsel, API) bu politikaya eklenmeden çalışmaz; satır içi `<script>` çalışmaz. Yalnız koyu tema var.

## 2. Ana ekran: bina bulma paneli (`src/App.tsx`)

Panel `aside`; erişilebilir adı form kapalıyken “Bina bulma”, açıkken “Değerlendirme”. Kapladığı kenar ölçülür ve harita
merkezi kalan alana göre hesaplanır (masaüstünde sol, 768 px altında alt).

| İşlev | Ayrıntı | Dosya |
| --- | --- | --- |
| Başlık | “YapiRisk” (h1), “Deprem riski ön değerlendirmesi” | `src/App.tsx` |
| “1. Binanızı bulun” | h2; form kapanınca odak devam düğmesine, o yoksa buraya gelir | `src/App.tsx` |
| Mahalle/köy arama | Bölüm 3 | `src/arama/MahalleArama.tsx` |
| Durum satırı | Bölüm 4'teki metinler, `aria-live="polite"` | `src/App.tsx` |
| Nokta modu düğmesi | “Binam haritada yok, konumu işaretleyeceğim” ↔ “Nokta seçimini iptal et”; `aria-pressed` | `src/App.tsx` |
| Seçim kartı | “Seçilen bina” / “Seçilen nokta”, enlem–boylam (5 ondalık), S_S değeri (`ss-degeri`), “Kaynak: ESHM20 … AFAD'ın resmî değeri değildir…”, “Seçimi kaldır” düğmesi | `src/panel/SecimKarti.tsx` |
| “2. Binanızı tanımlayın” | Düğme üç halli: “Sorulara başla” / “Sorulara devam et (n / toplam)” / “Cevaplarımı göster” | `src/App.tsx` |
| Cevap aidiyeti | Cevaplar başka bina için verilmişse devam düğmesi yerine çıkar (`cevap-aidiyeti`): “Bu bina için baştan başla”, “Cevaplar bu bina için de geçerli”. Sorulmadan sonuç ve rapor gösterilmez | `src/form/CevapAidiyeti.tsx` |
| “Temizle” | Cevap varsa görünür; onay penceresi: “Değerlendirme silinsin mi?”, “Vazgeç”, “Değerlendirmeyi sil”. Kaydı, gezilen karo ve bina önbelleğini siler | `src/form/TemizleDugmesi.tsx`, `src/servis-calisani.ts` |
| Bilgi bağlantıları | Yöntem ve isabet, Veri ve lisanslar, Hakkında; altında “Resmî RYTEİE 2019 Ek-A yöntemi… hüküm değil, inceleme önceliğidir.” | `src/App.tsx` |

## 3. Arama (`src/arama/`)

- Yer tutucu “Mahalle ya da köy adı”, erişilebilir ad “Mahalle ya da köy ara”. En az 2 karakterde liste açılır, en çok 8 sonuç.
- Satır: ad, ilçe, tür (mahalle / köy). Seçince kutuya “ad, ilçe” yazılır, liste kapanır, harita 15,5 yakınlığa uçar.
- Türkçe harf katlama, yazım hatası toleransı, ilçe adıyla birlikte arama. “mahallesi”, “köyü” gibi tür sözcükleri ve il adı
  yok sayılır; yalnız il adı yazılırsa o adlı mahalle aranır (“Aydın”, “Denizli”).
- Boş sonuç: “Bu adla bir mahalle ya da köy bulunamadı. Yazımı kontrol edin ya da yalnız adın başını yazın.”
- Arama bütünüyle tarayıcıda yapılır, dışarı istek gitmez.

## 4. Harita (`src/harita/`)

| İşlev | Ayrıntı |
| --- | --- |
| Açılış | Dört ilin tamamı panelin dışında kalan alana sığar; kayıtlı seçim varsa 17 yakınlıkta ona gidilir |
| Hareket | Sürükleme, tekerlek, iki parmak, “Yakınlaştır” / “Uzaklaştır” düğmeleri, klavye (Bölüm 12). Döndürme ve eğme kapalı; il çevresinin dışına çıkılamaz |
| İl sınırları | Kesik çizgi (`sinir` katmanı) |
| Bina çizimleri | 14 yakınlıktan itibaren görünen parçalar iner (en çok 128); dolgu + çizgi. Taban haritanın kendi bina katmanı kaldırılır |
| Bina seçme | Çizime dokununca seçilir; çok parçalı/iç boşluklu çizim desteklenir, konum çokgenin merkezi |
| Nokta seçme | Nokta modunda dokunulan yer; imleç artı |
| Seçim vurgusu | Bina: dolgu + kalın çizgi; nokta: daire |
| Atıf | (i) düğmesi, “Veri kaynaklarını göster ya da gizle”; açık başlamaz. Microsoft, ESHM20, OpenStreetMap, OpenFreeMap atfı zorunlu |
| Uydu (env ile) | Yalnız `VITE_MAPTILER_ANAHTARI` varsa düğme çıkar: “Uydu görünümü”, `aria-pressed`. Açıkken yol/alan katmanları gizlenir, bina çizgisi belirginleşir, MapTiler logosu (bağlantı) ve atfı **zorunlu** görünür, panelde “…baktığınız bölge MapTiler'a iletilir…” yazar |
| Hareket azaltma | `prefers-reduced-motion` açıkken uçuş animasyonsuz |
| `main[data-yakinlik]` | Harita durunca güncellenir; testler bununla bekler |

Durum satırının metinleri (öncelik sırasıyla, `src/App.tsx`):

1. “Harita bu tarayıcıda açılamadı; bina seçmek için harita gerekir.”
2. “Haritada binanızın bulunduğu yere dokunun.” (nokta modu)
3. “Mahallenizi seçin ya da binaları görene kadar yakınlaştırın.” (yakınlık < 14)
4. “Bina çizimleri yükleniyor.”
5. “Buradaki bina çizimlerinin bir kısmı yüklenemedi; eksik binalar haritada görünmez.” + “Binaları yeniden yükle”
6. “Dokunduğunuz yerde çizili bina yok. Binanız haritada yoksa konumunu nokta olarak seçin.”
7. “Binanızın çizimine dokunun.”

## 5. Form (`src/form/Form.tsx`, sorular `src/form/sorular.tsx`, çizimler `src/form/cizimler.tsx`)

- Her adımda bir soru; `fieldset` + yerel radyo düğmeleri. Üstte “Haritaya dön”, “Temizle”; “Soru n / toplam”, isteğe bağlı
  adımda “· isteğe bağlı”; ilerleme çubuğu.
- Altta “Geri” (ilk adımda haritaya döner) ve “İleri”; isteğe bağlı soru cevapsızsa “Atla”; son adımda “Cevapları gözden geçir”.
- Adım değişince odak soru başlığına gider. Harita başka binaya alınırsa form kapanır ve aidiyet sorulur.
- Cevapsız ilerlenirse: “Devam etmek için bir seçenek seçin. Emin değilseniz “Bilmiyorum”u seçebilirsiniz.” (kat sorusunda
  yalnız ilk cümle), `role="alert"`, odak yerinde.
- Betonarme (ve malzeme “Bilmiyorum”) 13 adım: malzeme → kat → sistem → yumusakKat → kalite → duseydeDuzensizlik → agirCikma →
  plandaDuzensizlik → kisaKolon → nizam → zeminEgimi → zemin → donem.
- Yığma 20 adım: malzeme → kat → tur → yumusakKat → mevcutHasar → malzemeKalitesi → duvarIsciligi → harc → plan →
  duvarMiktari → boslukDuzeni → yatayHatil → cepheKatFarki → doseme → duvarDuvar → duvarDoseme → cati → nizam → zemin → donem.
  Tek katlı yığmada yumusakKat ve boslukDuzeni sorulmaz (18 adım); puanı değiştirmezler (`src/form/taslak.ts`).
- Bitişik ya da köşe binada `nizam` adımında ikinci soru (döşeme hizası) açılır ve zorunludur.
- `donem` tek isteğe bağlı sorudur; puana girmez.

### Kapsam dışı ekranı (`src/form/KapsamDisiEkrani.tsx`)

“Bu bina yöntemin kapsamı dışında”; neden metni dört çeşit: çelik, prefabrik, 8+ kat, 6+ katlı yığma. Lisanslı kuruluş yolu,
`inceleme.html` bağlantısı, “Cevabımı değiştir” (ilgili soruya döner). Malzeme ya da kat sorusundan sonra, ayrıca özete kapsam
dışı cevapla gelinirse (paylaşılan bağlantı, eski kayıt) çıkar. Kapsam dışı binada puan hiç hesaplanmaz.

### Bütün sorular

#### `malzeme` · Taşıyıcı malzeme

- **Soru:** Binanın taşıyıcı sistemi hangi malzemeden?
- **Yardım metni:** Bodruma, otoparka ya da zemin kattaki bir dükkâna bakın. Betonarme binada sıvanmış olsa da duvardan taşan köşeli kolonlar ve tavanda kirişler görünür.

| Değer | Etiket | Açıklama | Çizim |
| --- | --- | --- | --- |
| `betonarme` | Betonarme | Beton kolon ve kirişler, aralarında tuğla ya da briket duvar. Apartmanların çoğu böyledir. | `Betonarme` |
| `yigma` | Yığma | Kolon yok; yükü kalın tuğla, taş ya da briket duvarlar taşır. Çoğunlukla 1–3 katlı eski binalar. | `Yigma` |
| `celik` | Çelik | Taşıyıcılar çelik profil. Çoğunlukla işyeri ve sanayi yapıları. | `Celik` |
| `prefabrik` | Prefabrik | Fabrikada üretilip yerinde birleştirilen beton parçalar. Çoğunlukla depo ve fabrika binaları. | `Prefabrik` |
| `bilmiyorum` | Bilmiyorum | Betonarme varsayılır; sonuçta bu varsayım ayrıca yazılır. | — |

#### `kat` · Serbest kat sayısı

- **Soru:** Binanın kaç katı toprağın üstünde?
- **Yardım metni:** Zemin kat dahil sayın. Dört yanı toprağa gömülü bodrum katlar sayılmaz. Bina eğimli arazideyse alçak taraftan görünen katları sayın.
- **Örnek çizimler:** `KatEgimli` “Eğimli arazi: alçak taraftan 6 kat görünüyor, 6 sayılır.” · `KatBodrumlu` “Dört yanı gömülü bodrum (B) sayılmaz: 5.”
- **Yerleşim bilgisi:** kısa seçenekler ızgarada; “8 veya daha fazla” tam genişlik.

| Değer | Etiket | Açıklama | Çizim |
| --- | --- | --- | --- |
| `1` | 1 | — | — |
| `2` | 2 | — | — |
| `3` | 3 | — | — |
| `4` | 4 | — | — |
| `5` | 5 | — | — |
| `6` | 6 | — | — |
| `7` | 7 | — | — |
| `8+` | 8 veya daha fazla | — | — |

#### `sistem` · Perde duvar

- **Soru:** Binada kolonların yanında perde duvar var mı?
- **Yardım metni:** Perde, kolondan çok daha uzun, duvar gibi yassı bir betonarme elemandır. Çoğunlukla merdiven ve asansör çevresinde ya da bodrumda görünür.

| Değer | Etiket | Açıklama | Çizim |
| --- | --- | --- | --- |
| `BAC` | Yalnız kolon ve kiriş | Betonarme çerçeve. | `BaCerceve` |
| `BACP` | Perde duvar da var | Betonarme çerçeve ve perde. | `BaCercevePerde` |
| `bilmiyorum` | Bilmiyorum | Yönetmelik bu durumda perdesiz çerçeveyi esas alır. | — |

#### `yumusakKat` · Yumuşak kat

- **Soru:** Zemin kat, üst katlardan belirgin şekilde boş ya da yüksek mi?
- **Yardım metni:** Üst katlarda kolonların arası duvarla doluyken zemin katta duvar yoksa (dükkân vitrini, açık otopark) ya da zemin kat diğerlerinden belirgin yüksekse buna yumuşak kat denir. Yöntemde puanı en çok düşüren durumlardan biridir.

| Değer | Etiket | Açıklama | Çizim |
| --- | --- | --- | --- |
| `yok` | Hayır | Zemin kat da üst katlar gibi duvarlı, yüksekliği benzer. | `YumusakKatYok` |
| `var` | Evet | Zemin katta duvar yok ya da çok az, veya zemin kat belirgin yüksek. | `YumusakKatVar` |
| `bilmiyorum` | Bilmiyorum | — | — |

#### `kalite` · Görünen kalite

- **Soru:** Binanın görünen kalitesi ve bakımı nasıl?
- **Yardım metni:** Malzeme ve işçiliğe, bakıma bakın: sıva ve boya, çatlaklar, nem ve pas lekeleri, betonda dökülme. En çok bodrumda ve dış cephede görünür.

| Değer | Etiket | Açıklama | Çizim |
| --- | --- | --- | --- |
| `iyi` | İyi | Bakımlı; belirgin çatlak, dökülme ya da nem izi yok. | — |
| `orta` | Orta | Yer yer sıva çatlağı, boya dökülmesi; kolon ve kirişlerde hasar görünmüyor. | — |
| `kotu` | Kötü | Kolon ya da kirişte çatlak, betonun dökülüp demirin göründüğü yerler, yaygın nem ve pas. | — |
| `bilmiyorum` | Bilmiyorum | — | — |

#### `duseydeDuzensizlik` · Düşeyde düzensizlik

- **Soru:** Bir katta kesilen, yer değiştiren ya da çıkmaya oturan kolon veya perde var mı?
- **Yardım metni:** Bir kolon ya da perde alt katta kesiliyorsa, yer değiştiriyorsa ya da bir çıkmanın ucuna oturuyorsa düşeyde düzensizlik vardır. Zemin kattaki dükkânlardan ve dışarıdan bakarak görebilirsiniz.

| Değer | Etiket | Açıklama | Çizim |
| --- | --- | --- | --- |
| `yok` | Hayır | Kolon ve perdeler temelden çatıya aynı yerde. | `DuseydeDuzenli` |
| `var` | Evet | Soldan sağa: çıkma ucuna oturan kolon, alt katta devam etmeyen kolon, kolona oturan perde, kesintili perde. | `DuseydeDuzensiz` (geniş) |
| `bilmiyorum` | Bilmiyorum | — | — |

#### `agirCikma` · Ağır çıkma

- **Soru:** Üst katlar zemin katın dışına taşıyor mu?
- **Yardım metni:** Üst katlar sokağa ya da bahçeye doğru taşarak genişliyor ve taşan kısım duvarla kapatılmış odaysa buna ağır çıkma denir. Açık balkon ağır çıkma sayılmaz.

| Değer | Etiket | Açıklama | Çizim |
| --- | --- | --- | --- |
| `yok` | Hayır | Üst katlar zemin katla aynı hizada ya da yalnız açık balkon var. | `CikmaYok` |
| `var` | Evet | Üst katlar dışarı taşıyor, taşan kısım kapalı oda. | `CikmaVar` |
| `bilmiyorum` | Bilmiyorum | — | — |

#### `plandaDuzensizlik` · Planda düzensizlik

- **Soru:** Binanın kuşbakışı şekli düzgün mü?
- **Yardım metni:** Haritadaki bina çizimine ve binanın çevresine bakın.

| Değer | Etiket | Açıklama | Çizim |
| --- | --- | --- | --- |
| `yok` | Düzgün | Dikdörtgen ya da hafif girintili. | `PlanDuzenli` |
| `var` | Düzensiz | Yamuk, L biçimli ya da çok girintili çıkıntılı. | `PlanDuzensiz` (geniş) |
| `bilmiyorum` | Bilmiyorum | — | — |

#### `kisaKolon` · Kısa kolon

- **Soru:** Kolonların arasındaki duvar tavana kadar çıkmayıp üstünde bant pencere mi kalıyor?
- **Yardım metni:** Duvar kolonu yarıya kadar sarıyor, üstünde yatay dar pencere kalıyorsa kolonun yalnız pencere boyu kadar kısmı serbest kalır; buna kısa kolon denir. Bodrum ve zemin katta sık görülür.

| Değer | Etiket | Açıklama | Çizim |
| --- | --- | --- | --- |
| `yok` | Hayır | Duvarlar tavana kadar çıkıyor, pencereler olağan boyda. | `KisaKolonYok` |
| `var` | Evet | Duvarın üstünde bant pencere var, kolonun serbest kısmı kısa. | `KisaKolonVar` |
| `bilmiyorum` | Bilmiyorum | — | — |

#### `yigma.tur` · Yığma bina türü

- **Soru:** Duvarların çevresinde beton kolon ve hatıl, içinde demir var mı?
- **Yardım metni:** Yığma binada yükü duvarlar taşır. Duvar köşelerinde ince beton kolonlar, kat hizasında beton kuşaklar varsa duvar kuşatılmıştır. Sıvalı duvarda bunlar çoğunlukla sıvasız bir köşeden ya da sıva çatlaklarından görünür.

| Değer | Etiket | Açıklama | Çizim |
| --- | --- | --- | --- |
| `donatisiz` | Yalnız duvar | Donatısız yığma. Tuğla, taş ya da briket duvar; içinde demir, çevresinde beton yok. | `YigmaDonatisiz` |
| `kusatilmis` | Duvarlar beton kolon ve hatılla çevrili | Kuşatılmış yığma. Duvar parçaları ince betonarme kolon ve kuşakların arasında kalıyor. | `YigmaKusatilmis` |
| `donatili` | Duvarların içinde demir var | Donatılı yığma. Delikli blokların içinden düşey ve yatay demir geçer; dışarıdan nadiren görünür, yapım belgesinde yazar. | `YigmaDonatili` |
| `karma` | Bir kısmı betonarme çerçeve | Karma. Taşıyıcıların bir kısmı betonarme kolon ve kiriş, bir kısmı yığma duvar. | `YigmaKarma` |
| `bilmiyorum` | Bilmiyorum | Yalnız duvar (donatısız) esas alınır; bu tür ek puan almaz. | — |

#### `yigma.yumusakKat` · Yumuşak ya da zayıf kat

- **Soru:** Zemin katta duvarların yerini geniş boşluklar mı almış?
- **Yardım metni:** Zemin katta duvarların yerinde geniş dükkân vitrinleri ya da garaj kapıları varsa, ya da zemin kat diğerlerinden belirgin yüksekse zemin kat üst katlardan zayıf kalır.

| Değer | Etiket | Açıklama | Çizim |
| --- | --- | --- | --- |
| `yok` | Hayır | Zemin kat da üst katlar gibi duvarlı. | `YigmaYumusakYok` |
| `var` | Evet | Zemin katın büyük kısmı açık ya da zemin kat belirgin yüksek. | `YigmaYumusakVar` |
| `bilmiyorum` | Bilmiyorum | — | — |

#### `yigma.mevcutHasar` · Mevcut hasar

- **Soru:** Taşıyıcı duvarlarda hasar var mı?
- **Yardım metni:** Duvarlarda çapraz ya da boydan boya çatlaklara, köşelerde ayrılmaya, dökülen taş ya da tuğlaya, sarkan döşemeye bakın. Sıvadaki ince kılcal çatlaklar hasar sayılmaz.

| Değer | Etiket | Açıklama | Çizim |
| --- | --- | --- | --- |
| `yok` | Hayır | Belirgin çatlak, ayrılma ya da dökülme yok. | — |
| `var` | Evet | Duvarda çapraz ya da derin çatlak, köşede ayrılma ya da dökülen parça var. | — |
| `bilmiyorum` | Bilmiyorum | — | — |

#### `yigma.malzemeKalitesi` · Duvar malzemesinin kalitesi

- **Soru:** Duvardaki taş, tuğla ya da briketlerin durumu nasıl?
- **Yardım metni:** Sıvasız bir yerden, bodrumdan ya da dış cepheden bakın: parçalar bütün mü, ufalanıyor ya da nemden dağılıyor mu?

| Değer | Etiket | Açıklama | Çizim |
| --- | --- | --- | --- |
| `iyi` | İyi | Parçalar bütün ve düzgün; ufalanma ya da kırık yok. | — |
| `orta` | Orta | Yer yer kırık, aşınmış ya da nemlenmiş parçalar var. | — |
| `kotu` | Kötü | Parçalar ufalanıyor ya da dağılıyor; çok sayıda kırık ya da eksik parça var. | — |
| `bilmiyorum` | Bilmiyorum | — | — |

#### `yigma.duvarIsciligi` · Duvar işçiliği

- **Soru:** Duvar örgüsü düzgün mü?
- **Yardım metni:** Taşların ya da tuğlaların sıralar halinde dizilip dizilmediğine, derzlerin üst üste gelmeden şaşırtmalı gidip gitmediğine, araların harçla dolu olup olmadığına bakın.

| Değer | Etiket | Açıklama | Çizim |
| --- | --- | --- | --- |
| `iyi` | İyi | Sıralar düzgün, derzler şaşırtmalı, aralar harçla dolu. | — |
| `orta` | Orta | Sıralar yer yer bozuk; bazı derzler üst üste ya da boş. | — |
| `kotu` | Kötü | Örgü düzensiz; parçalar gelişigüzel yığılmış, aralar boş ya da toprakla doldurulmuş. | — |
| `bilmiyorum` | Bilmiyorum | — | — |

#### `yigma.harc` · Harç

- **Soru:** Taş ya da tuğlaların arasındaki harç ne?
- **Yardım metni:** Derzlere bakın. Çimento harcı gri ve serttir, tırnakla kazınmaz. Kireç harcı beyazımsıdır ve kolay ufalanır. Çamur harç toprak renklidir.

| Değer | Etiket | Açıklama | Çizim |
| --- | --- | --- | --- |
| `cimento` | Çimento | — | — |
| `kirec` | Kireç | — | — |
| `camur` | Çamur | — | — |
| `yok` | Harç yok | Taşlar harçsız, kuru örülmüş. | — |
| `bilmiyorum` | Bilmiyorum | — | — |

#### `yigma.plan` · Planda düzensizlik

- **Soru:** Binanın kuşbakışı şekli düzgün mü?
- **Yardım metni:** Haritadaki bina çizimine ve binanın çevresine bakın.

| Değer | Etiket | Açıklama | Çizim |
| --- | --- | --- | --- |
| `duzenli` | Düzenli | Dikdörtgen ya da hafif girintili. | `PlanDuzenli` |
| `duzensiz` | Düzensiz | Yamuk ya da L biçimli. | `PlanYamukL` |
| `asiriDuzensiz` | Aşırı düzensiz | Çok sayıda girinti ve çıkıntı. | `PlanCokGirintili` |
| `bilmiyorum` | Bilmiyorum | — | — |

#### `yigma.duvarMiktari` · Duvar miktarı

- **Soru:** Zemin katın dış duvarlarında kapı ve pencereler ne kadar yer kaplıyor?
- **Yardım metni:** Zemin katta binanın birbirine dik iki cephesine (ön ve yan) birlikte bakın. İki cephedeki bütün kapı ve pencerelerin genişliğini toplayın, iki cephenin toplam uzunluğuyla karşılaştırın. Boşluk azaldıkça depremi taşıyan duvar artar.

| Değer | Etiket | Açıklama | Çizim |
| --- | --- | --- | --- |
| `cok` | Üçte birinden az | Duvar çok: boşluklar iki cephenin toplam uzunluğunun üçte birinden azını kaplıyor. | `DuvarCok` |
| `orta` | Üçte biri ile üçte ikisi arası | Duvar orta. | `DuvarOrta` |
| `az` | Üçte ikisinden fazla | Duvar az: iki cephenin çoğu kapı, pencere ya da vitrin. | `DuvarAz` |
| `bilmiyorum` | Bilmiyorum | — | — |

#### `yigma.boslukDuzeni` · Pencerelerin düşey düzeni

- **Soru:** Pencere ve kapılar katlar boyunca alt alta mı?
- **Yardım metni:** Cepheye bakın: üst kattaki pencereler alttakilerin tam üstündeyse aralarındaki duvarlar temele kadar kesintisiz iner.

| Değer | Etiket | Açıklama | Çizim |
| --- | --- | --- | --- |
| `duzenli` | Düzenli | Hepsi alt alta. | `BoslukDuzenli` |
| `azDuzenli` | Az düzenli | Biri ikisi kaymış, çoğu alt alta. | `BoslukAzDuzenli` |
| `duzensiz` | Düzensiz | Katlarda farklı yerlerde, alt alta gelmiyor. | `BoslukDuzensiz` |
| `bilmiyorum` | Bilmiyorum | — | — |

#### `yigma.yatayHatil` · Yatay hatıl

- **Soru:** Duvarları kat boyunca saran yatay beton kuşak (hatıl) var mı?
- **Yardım metni:** Hatıl, duvarın üstünden ya da pencerelerin üst hizasından binayı çepeçevre dolaşan betonarme kuşaktır. Dış cephede taş ya da tuğladan farklı, yatay bir bant olarak görünür.

| Değer | Etiket | Açıklama | Çizim |
| --- | --- | --- | --- |
| `pencereUstu` | Pencerelerin üst hizasında | — | `HatilPencereUstu` |
| `duvarUstu` | Duvarın üstünde, döşeme hizasında | — | `HatilDuvarUstu` |
| `yok` | Yok | — | `HatilYok` |
| `bilmiyorum` | Bilmiyorum | — | — |

#### `yigma.cepheKatFarki` · Cepheye göre kat farkı

- **Soru:** Binanın bir cephesinde diğerlerinden fazla kat mı görünüyor?
- **Yardım metni:** Eğimli arazideki ya da bir yanı toprağa gömülü binalarda alçak taraftan bir kat fazla görünür. Binanın etrafında dolaşıp her yandan katları sayın.

| Değer | Etiket | Açıklama | Çizim |
| --- | --- | --- | --- |
| `yok` | Hayır | Her cephede aynı sayıda kat görünüyor. | `CepheKatFarkiYok` |
| `var` | Evet | Bir yanı toprağa gömülü; bir cephede daha fazla kat görünüyor. | `CepheKatFarkiVar` |
| `bilmiyorum` | Bilmiyorum | — | — |

#### `yigma.doseme` · Döşeme

- **Soru:** Katların arasındaki döşeme ne?
- **Yardım metni:** İçeriden tavana bakın. Betonarme döşeme düz ve tek parçadır. Ahşap döşemede kirişler ve tahtalar görünür. Volto, demir kirişlerin arasına örülmüş küçük tuğla kemerlerdir.

| Değer | Etiket | Açıklama | Çizim |
| --- | --- | --- | --- |
| `betonarme` | Betonarme | Düz, tek parça beton tavan. | — |
| `ahsap` | Ahşap | Ahşap kirişler ve tahta. | — |
| `volto` | Volto | Demir kirişler arasında tuğla kemerler. | — |
| `bilmiyorum` | Bilmiyorum | — | — |

#### `yigma.duvarDuvar` · Duvarların birbirine bağlantısı

- **Soru:** Duvarlar köşelerde ve birleştikleri yerlerde birbirine sıkı bağlı mı?
- **Yardım metni:** Binanın köşelerine ve iç duvarların dış duvara değdiği yerlere bakın. Taş ya da tuğlalar köşede birbirine geçmeli; birleşimde düşey bir çatlak ya da ayrılma bağlantının zayıf olduğunu gösterir.

| Değer | Etiket | Açıklama | Çizim |
| --- | --- | --- | --- |
| `iyi` | Sıkı bağlı | Köşelerde parçalar birbirine geçiyor; ayrılma yok. | — |
| `kotu` | Zayıf | Birleşimde düşey çatlak ya da ayrılma var, ya da duvarlar yalnız yan yana konmuş. | — |
| `bilmiyorum` | Bilmiyorum | — | — |

#### `yigma.duvarDoseme` · Döşemenin duvara bağlantısı

- **Soru:** Döşeme duvarlara sıkı bağlı mı?
- **Yardım metni:** Döşemenin duvara oturduğu yere bakın. Duvarın üstünde bir hatıl varsa ve birleşimde çatlak yoksa bağlantı iyidir. Döşeme kirişleri duvara yalnız dayanıyorsa ya da birleşim çatlaksa zayıftır.

| Değer | Etiket | Açıklama | Çizim |
| --- | --- | --- | --- |
| `iyi` | Sıkı bağlı | Duvar üstünde hatıl var, birleşimde çatlak yok. | — |
| `kotu` | Zayıf | Hatıl yok ya da birleşimde çatlak var. | — |
| `bilmiyorum` | Bilmiyorum | — | — |

#### `yigma.cati` · Çatı

- **Soru:** Çatı neyle örtülü?
- **Yardım metni:** Toprak dam, ahşap kirişlerin üstüne kalın toprak serilmiş düz çatıdır. Çok ağırdır; depremde duvarları zorlar.

| Değer | Etiket | Açıklama | Çizim |
| --- | --- | --- | --- |
| `kiremit` | Kiremit | — | — |
| `sac` | Sac | — | — |
| `beton` | Beton | Düz beton teras. | — |
| `toprak` | Toprak dam | — | — |
| `bilmiyorum` | Bilmiyorum | — | — |

#### `nizam` · Bitişik bina

- **Soru:** Binanın yanında duvar duvara bitişik bina var mı?
- **Yardım metni:** Komşu binayla aranızda boşluk yoksa bitişiktir. Çizimlerde sizin bina çarpı işaretli, komşular taralı. Sokağın köşesindeki binanın iki komşusu olsa da yeri “köşe”dir.

| Değer | Etiket | Açıklama | Çizim |
| --- | --- | --- | --- |
| `ayrik` | Yok, dört yanı açık | Ayrık nizam. | `NizamAyrik` |
| `bitisik` | Karşılıklı iki yanında bitişik bina var | Bitişik nizam, sıranın ortası: komşular sağınızda ve solunuzda. | `NizamBitisik` |
| `kosede` | Sıranın ucunda ya da köşede | Yalnız bir yanında, ya da köşe yapan iki yanında bitişik bina var. Depremde çarpışmadan en çok etkilenen konum. | `NizamKosede` (geniş) |
| `bilmiyorum` | Bilmiyorum | — | — |

#### `nizam → katSeviyesi` · Döşeme hizası

- **Soru:** Bitişik binayla katların döşemeleri aynı hizada mı?
- **Yardım metni:** Pencere sıralarına bakın: iki binanın katları aynı yükseklikteyse döşemeler de aynı hizadadır. Katlar kaçıksa depremde komşunun döşemesi kolonlara çarpabilir.

| Değer | Etiket | Açıklama | Çizim |
| --- | --- | --- | --- |
| `ayni` | Aynı hizada | — | `DosemeAyni` |
| `farkli` | Kaçık | Komşunun döşemesi kat ortasına geliyor. | `DosemeFarkli` |
| `bilmiyorum` | Bilmiyorum | — | — |

#### `zeminEgimi` · Arazi eğimi

- **Soru:** Bina dik bir yamaçta mı?
- **Yardım metni:** Arazinin doğal eğimi 30 dereceden fazlaysa (yürüyerek çıkmakta zorlanacağınız kadar dik) evet deyin. Hafif eğimli sokaklar bu kapsama girmez.

| Değer | Etiket | Açıklama | Çizim |
| --- | --- | --- | --- |
| `yok` | Hayır, düz ya da hafif eğimli | Eğim 30 dereceden az. | `EgimYok` |
| `var` | Evet, dik yamaç | Eğim 30 dereceden fazla. | `EgimVar` |
| `bilmiyorum` | Bilmiyorum | — | — |

#### `zemin` · Zemin sınıfı

- **Soru:** Binanın zemin sınıfını biliyor musunuz?
- **Yardım metni:** Zemin sınıfı (ZA–ZE) binanın zemin etüdü raporunda ya da ruhsat ekinde yazar. Çoğu kişi bilmez; bilmiyorsanız yöntem ZC, ZD ve ZE arasından sonucu en çok etkileyeni kullanır.

| Değer | Etiket | Açıklama | Çizim |
| --- | --- | --- | --- |
| `ZA` | ZA | Sert, ayrışmamış kaya. | — |
| `ZB` | ZB | Az ayrışmış, orta sertlikte kaya. | — |
| `ZC` | ZC | Çok sıkı kum, çakıl, sert kil ya da çatlaklı zayıf kaya. | — |
| `ZD` | ZD | Orta sıkı kum, çakıl ya da çok katı kil. | — |
| `ZE` | ZE | Gevşek kum, çakıl ya da yumuşak kil. | — |
| `bilmiyorum` | Bilmiyorum | Çoğu kullanıcı için doğru seçenek budur. | — |

#### `donem` · Yapım dönemi

- **Soru:** Bina hangi yıllarda yapıldı?
- **Yardım metni:** İsteğe bağlı; puanı değiştirmez. Binanın yapıldığı dönemde yürürlükte olan deprem yönetmeliğini sonuçta not olarak gösteririz.

| Değer | Etiket | Açıklama | Çizim |
| --- | --- | --- | --- |
| `once-1975` | 1975'ten önce | — | — |
| `1975-1997` | 1975–1997 | — | — |
| `1998-2006` | 1998–2006 | — | — |
| `2007-2018` | 2007–2018 | — | — |
| `2019-sonra` | 2019 ve sonrası | — | — |
| `bilmiyorum` | Bilmiyorum | — | — |

## 6. Özet ve sonuç (`src/form/Ozet.tsx`, `src/sonuc/SonucKarti.tsx`)

| Öğe | Koşul / ayrıntı |
| --- | --- |
| “Sonuç” başlığı | Odak buraya gelir |
| Paylaşılan cevap uyarısı (`paylasilan-notu`) | Cevaplar başkasının bağlantısından geldiyse |
| Eksik cevap | “Sonuç için bazı sorular cevapsız.” + “İlk cevapsız soruya git” |
| Bina seçili değil ya da il dışı | “Sonuç için haritada bölge içinden bir bina seçin.” + “Haritaya dön” |
| Öncelik rozeti (`bant`) | “Yüksek / Orta / Düşük öncelik”; renk tek başına bilgi taşımaz, metin ve ayrı desen var (`BantRozeti.tsx`) |
| Bandın anlamı | Üç metin; “Düşük” metni “dayanıklı olduğunu göstermez” der |
| Şüpheli AFAD değeri (`supheli-tdth`) | Girilen S_S, ESHM20'nin 0,6–1,6 katı dışındaysa öncelikle birlikte |
| PP aralığı (`pp-araligi`), bant sınırı | Tek değer ya da “a – b” |
| Birden çok önceliğe yayılma notu | “öncelik aralığın elverişsiz ucundan seçildi” |
| Resmî değer çağrısı (`tdth-cagrisi`) | Yalnız tehlike belirsizliği önceliği değiştiriyorsa; “Resmî değeri gir” aşağıdaki kutuyu açıp girişe odaklanır |
| “Puan nasıl oluştu” tablosu | Kalem, elverişsiz ve elverişli uç (fark yoksa tek “Katkı” sütunu), toplam, tablo künyesi |
| “Belirsizlik” | S_S (`ss-kullanilan`) ve S_DS aralığı, kaynak, AFAD farkının nerede ölçüldüğü, zemin; “Bilmiyorum” denen soruların listesi; perde / yığma türü kabulü; betonarme varsayımı uyarısı |
| AFAD TDTH girişi (`TdthGirisi.tsx`) | Açılır kutu; 5 adımlık tarif, dış bağlantı, koordinat + “Kopyala” (başarısızsa “seçip elle kopyalayın”), S_S girişi (virgül/nokta), “Değeri kullan”, hata “0 ile 4 arasında bir sayı girin…”; kullanılınca “Resmî değer kullanılıyor”, şüpheliyse uyarı, “Resmî değeri kaldır”. Değer seçilen konuma bağlıdır, konum değişince düşer |
| “Bu sonucu nasıl okumalı” | Yönteme göre isabet özeti, RYTEİE Ek-A.1.1 kaydı, `yontem.html` bağlantısı |
| “Yapım dönemi” | Dönem cevaplandıysa beş nottan biri + uyarı |
| “Sonraki adım” | 6306 yolu, binanın ilindeki müdürlüğün telefonu ya da ALO 181, `inceleme.html` bağlantısı |
| “Raporu yazdır ya da PDF kaydet” | `window.print()` |
| “Komşularınızla paylaşın” (`PaylasDugmesi.tsx`) | Telefonda sistem paylaşım menüsü, değilse panoya kopya (“Bağlantı kopyalandı”); hata halinde bağlantı metin olarak gösterilir; ne taşıdığı yazılı |
| “Cevaplarınız” listesi | Her satırda cevap ve “Değiştir”; cevapsız zorunlu soru belirgin |

“Bilmiyorum” cevapları sonucu iyimser uca çekmez: öncelik hep aralığın elverişsiz ucundan seçilir.

## 7. Yazdırma raporu (`src/sonuc/Rapor.tsx`)

Yalnız baskıda görünür; sonuç varsa DOM'dadır. Açık zemin. Bölümler: başlık, yöntem ve tarih (yazdırma anında yenilenir),
Konum, Sonuç (şüpheli AFAD ve paylaşılan cevap notlarıyla), Puan nasıl oluştu (kaynak tablosu sütunuyla), Deprem tehlikesi,
Cevaplar, Bu sonucu nasıl okumalı (Ek-A.1.1 kaydı, müdürlük), Kaynaklar, “hiçbir sunucuya gönderilmedi” notu. Harita ve panel
baskıda gizlidir.

## 8. Paylaşma ve adres parametreleri

| Parça | İşlev | Dosya |
| --- | --- | --- |
| `#konum=enlem,boylam` | Noktayı seçer, 17 yakınlığa gider, açık formu kapatır | `src/harita/baglanti.ts` |
| `#harita=yakınlık/enlem/boylam` | Yalnız haritayı götürür | aynı |
| `#paylas=<base64url>` | Konum + cevaplar + AFAD değeri; doğrudan özeti açar, adresten silinir | `src/form/paylasim.ts` |

Hepsi açılışta ve `hashchange`'te okunur; uygulama adrese konum yazmaz. Tarayıcıda farklı cevap ya da farklı bina varken
paylaşım açılırsa önce sorulur (`PaylasimOnayi.tsx`): “Kendi değerlendirmemde kal” / “Paylaşılanı aç”. Sorgu parametresi (`?`) yok.

## 9. Saklama (`src/form/kayit.ts`)

- `localStorage` anahtarı `yapirisk:degerlendirme:v1`: seçim, cevaplar, adım, AFAD değeri, cevapların verildiği konum, paylaşılan
  işareti. **Sonuç saklanmaz**, her açılışta güncel yöntemle yeniden hesaplanır. Tanınmayan değer okunurken atılır.
- Öbür sekmedeki değişiklik ve silme bu sekmeye yansır (`storage` olayı).
- Depolama kapalı ya da doluysa uygulama çalışır ve söyler (Bölüm 10).

## 10. Durumlar ve uyarılar

| Durum | Ekran | Dosya |
| --- | --- | --- |
| Yükleniyor | “Bölge verisi yükleniyor” (`role="status"`) | `src/App.tsx` |
| Bölge verisi yüklenemedi, eksik ya da bozuk (30 sn sınır) | “Bölge verisi yüklenemedi; bu veri olmadan değerlendirme yapılamaz…” + “Yeniden dene” | `src/App.tsx`, `src/veri/bolge.ts` |
| Bina parçaları yüklenemedi | Bölüm 4, madde 5; bağlantı gelince kendiliğinden yeniden denenir | `src/harita/Harita.tsx` |
| Taban harita gelmedi (hata ya da 12 sn) | Sade zemin + “Taban harita alınamadı; yollar ve yer adları görünmüyor…” | aynı |
| Harita çöktü / WebGL yok | Madde 1 + “…donanım hızlandırmayı (WebGL) açın…” + “Sayfayı yenile” | `src/HataSiniri.tsx`, `src/App.tsx` |
| Uydu alınamadı | Uydu kapanır: “Uydu görüntüsü şu an alınamıyor. Koyu haritayla devam edebilirsiniz.” | `src/App.tsx` |
| Çevrimdışı | “Bağlantı yok. Sorular ve sonuç çalışmaya devam eder; daha önce açmadığınız harita bölümleri ve binalar görünmez.” | `src/App.tsx`, `src/lib/cevrimici.ts` |
| Kayıt tutulamıyor | “Tarayıcınız kayda izin vermiyor ya da depolama alanı dolu…” | `src/App.tsx` |
| İl dışı nokta | “Bu nokta YapiRisk’in kapsadığı illerin dışında…”; form ve sonuç açılmaz | `src/panel/SecimKarti.tsx` |
| Kapsam dışı bina | Bölüm 5 | `src/form/KapsamDisiEkrani.tsx` |
| Beklenmeyen hata | “YapiRisk açılamadı” + “Sayfayı yenile” | `src/HataSiniri.tsx` |
| Bilgi sayfasında veri yok | Yükleniyor ve hata metinleri bölüm bölüm | `src/sayfalar/*.tsx` |

Çevrimdışı çalışma `sw/sw.js` ile; yalnız üretim derlemesinde. Kabuk ve il dosyaları önceden, gezilen bina parçaları (1500) ve
harita karoları (2500) gezildikçe saklanır; uydu karoları saklanmaz. Uygulama ana ekrana kurulabilir (`public/manifest.webmanifest`).

## 11. Bilgi sayfaları (`src/sayfalar/Sayfa.tsx` ortak kabuk)

Ortak: “İçeriğe geç” bağlantısı, yapışkan üst gezinme (logo → harita; dört sayfa, etkin olan `aria-current="page"`), h1, giriş,
ikiden çok bölüm varsa “Bu sayfada” listesi (geniş ekranda yanda, darda açılır kutu, etkin bölüm işaretli), altbilgi (feragat,
“Haritaya dön”, dayanaklar). Bölüm kimlikleri dışarıdan bağlantı alabilir, korunmalı.

- **Yöntem ve isabet:** dört öne çıkan sayı; `ne-olcuyor`, `yigma`, `tehlike` (il başına oran tablosu), `bilmiyorum`,
  `bantlar` (sınır tablosu), `isabet` (AUC tablosu, iki bant tablosu, sınanamayanlar; `public/data/dogrulama.json`),
  `yigma-isabet` (AUC ve taban puanı tabloları, “Dikkat” notu), `kaynaklar`. Ek-A.1.1 kaydı ve metinde açık kalan üç yerin
  nasıl okunduğu yazılı kalmalı.
- **Veri ve lisanslar:** `kaynaklar` (dört kaynak, lisans), `yonetmelik`, `harita`, `yazi-tipi`, `paketler` (il başına bina
  sayısı, sürüm tarihleri, sha256 özetleri; `bolgeler.json` ve `<il>/kaynak.json`). `data/LISANSLAR.md` bağlantısı.
- **Profesyonel inceleme:** `kim`, `nasil`, `sonra`, `riskli`, `iletisim` (il müdürlükleri tablosu, `tel:` bağlantıları,
  ALO 181), `kaynaklar` (kontrol tarihi). Dış bağlantılar yeni sekmede ve bunu ekran okuyucuya söyler.
- **Hakkında:** `ne-degil`, `aydinlatma` (hangi istek nereye gider), `kapsam`.

## 12. Klavye

| Tuş | Etki |
| --- | --- |
| Tab / Shift+Tab | Doğal sıra; adım ve ekran değişince odak yeni başlığa taşınır |
| ↑ ↓, Home, End, Enter | Arama listesinde gezinme ve seçme |
| ↑ ↓ ← →, Boşluk | Soru seçenekleri (radyo) |
| Enter | Formda “İleri”; AFAD girişinde “Değeri kullan” |
| Esc | Onay penceresini kapatır |
| Haritada odaklıyken oklar, + ve − | Kaydırma, yakınlaştırma (MapLibre) |

Uygulamaya özel genel kısayol yoktur.

## 13. Ortam değişkenleri

| Değişken | Etki |
| --- | --- |
| `VITE_MAPTILER_ANAHTARI` | Doluysa uydu düğmesi, logo, atıf ve panel notu; boşsa hiçbiri yok, politikaya MapTiler girmez |
| `YAPIRISK_TABAN` | Derlemenin alt yolu (Pages'te `/YapiRisk/`); bütün iç bağlantılar `import.meta.env.BASE_URL` ile kurulur |
| `YAPIRISK_E2E_PORT` | Yalnız uçtan uca testin portu (varsayılan 4173) |
