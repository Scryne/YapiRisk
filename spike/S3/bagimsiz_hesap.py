"""İkinci, bağımsız RYTEİE Ek-A hesabı (denetim 2027-01-01): istemci motorunu sınayan fikstürü üretir.

Çalıştır:  python bagimsiz_hesap.py      (bağımlılık yok)
Çıktı:     ../../src/yontem/__fikstur__/bagimsiz-hesap.json

Tablolar Resmî Gazete 30688 ekinin sayfa görüntüsünden (s. 34, 35, 39, 40, 41) yeniden yazıldı; src/yontem/*.json ve
ryteie.py okunmaz. Hesap da başka yoldan gider: "Bilmiyorum" her seçeneğe açılıp bütün birleşimler denenir, tehlike
kesirli (Fraction) sayılarla hesaplanır. İstemci ise kalem kalem en kötü/en iyi seçeneği seçer.
"""

import itertools
import json
import random
from fractions import Fraction as F
from pathlib import Path

HEDEF = Path(__file__).resolve().parents[2] / "src" / "yontem" / "__fikstur__" / "bagimsiz-hesap.json"

# ——— Betonarme: Tablo A.1 ve A.4 (s. 34, 35). Satır: 1–2, 3, 4, 5, 6–7 kat.
A1 = [[90, 120, 160, 195, 100], [80, 100, 140, 170, 85], [70, 90, 130, 160, 75], [60, 80, 110, 135, 65], [50, 65, 90, 110, 55]]
# yumuşak, kalite, çıkma, aynı-orta, aynı-kenar, farklı-orta, farklı-kenar, düşey, plan, kısa kolon, zemin
A4 = [
    [10, 10, 10, 0, 10, 5, 15, 5, 5, 5, 3],
    [20, 10, 20, 0, 10, 5, 15, 10, 10, 5, 3],
    [30, 15, 30, 0, 10, 5, 15, 15, 10, 5, 3],
    [30, 25, 30, 0, 10, 5, 15, 15, 10, 5, 3],
    [30, 30, 30, 0, 10, 5, 15, 15, 10, 5, 3],
]
SATIR = {1: 0, 2: 0, 3: 1, 4: 2, 5: 3, 6: 4, 7: 4}
BA_SUTUN = {"yumusakKat": 0, "agirCikma": 2, "duseydeDuzensizlik": 7, "plandaDuzensizlik": 8, "kisaKolon": 9, "zeminEgimi": 10}
NIZAM_SUTUN = {"ayni-orta": 3, "ayni-kenar": 4, "farkli-orta": 5, "farkli-kenar": 6}
NIZAMLAR = ["ayrik", *NIZAM_SUTUN]

# ——— Yığma: Tablo A.5, A.7–A.10 (s. 39–41). Satır: 1–5 kat.
A5 = [[110, 120, 130], [100, 110, 120], [90, 100, 110], [80, 90, 100], [70, 80, 90]]
A8 = [[5, 5, 5], [10, 5, 5], [10, 10, 5], [15, 10, 5], [20, 15, 5]]  # geometri, duvar miktarı, hatıl
A9 = [[0, 5, 0], [5, 5, 5], [5, 5, 5], [10, 5, 10], [10, 5, 10]]  # boşluk düzeni, cephe kat farkı, yumuşak kat
A10 = {"ayrik": 0, "ayni-orta": 0, "ayni-kenar": 5, "farkli-orta": 5, "farkli-kenar": 10}
Y_SECENEK = {
    "tur": {"donatisiz": 0, "karma": 0, "kusatilmis": 30, "donatili": 60},
    "malzemeKalitesi": {"iyi": 0, "orta": 1, "kotu": 2},
    "duvarIsciligi": {"iyi": 0, "orta": 1, "kotu": 2},
    "mevcutHasar": {False: 0, True: 1},
    "plan": {"duzenli": 0, "duzensiz": 1, "asiriDuzensiz": 2},
    "duvarMiktari": {"cok": 0, "orta": 1, "az": 2},
    "yatayHatil": {"duvarUstu": 0, "pencereUstu": 0, "yok": 1},
    "boslukDuzeni": {"duzenli": 0, "azDuzenli": 1, "duzensiz": 2},
    "cepheKatFarki": {False: 0, True: 1},
    "yumusakKat": {False: 0, True: 1},
    "doseme": {"betonarme": 0, "ahsap": 1, "volto": 1},
    "harc": {"cimento": 0, "kirec": 1, "camur": 1, "yok": 1},
    "duvarDuvar": {"iyi": 0, "kotu": 1},
    "duvarDoseme": {"iyi": 0, "kotu": 1},
    "cati": {"kiremit": 0, "sac": 0, "beton": 0, "toprak": 1},
}

# ——— TBDY 2018 Tablo 2.1
SS = [F(25, 100), F(50, 100), F(75, 100), F(1), F(125, 100), F(150, 100)]
FS = {k: [F(x, 10) for x in v] for k, v in {
    "ZA": [8] * 6, "ZB": [9] * 6, "ZC": [13, 13, 12, 12, 12, 12], "ZD": [16, 14, 12, 11, 10, 10], "ZE": [24, 17, 13, 11, 9, 8],
}.items()}
B = "bilmiyorum"


def sds(ss: F, zemin: str) -> F:
    if zemin == B:
        return max(sds(ss, z) for z in ("ZC", "ZD", "ZE"))
    k = FS[zemin]
    if ss <= SS[0]:
        return k[0] * ss
    for a, b, ka, kb in zip(SS, SS[1:], k, k[1:]):
        if ss <= b:
            return (ka + (kb - ka) * (ss - a) / (b - a)) * ss
    return k[-1] * ss


def bolge(s: F, zemin: str) -> int:
    """0…3 = I…IV (Tablo A.2)."""
    zayif = 0 if s >= 1 else 1 if s >= F(3, 4) else 2 if s >= F(1, 2) else 3
    return min(zayif + (zemin in ("ZA", "ZB")), 3)


def ba(c: dict, b: int) -> int:
    r = SATIR[c["kat"]]
    pp = A1[r][b] + (A1[r][4] if c["sistem"] == "BACP" else 0)
    pp -= {"iyi": 0, "orta": 1, "kotu": 2}[c["kalite"]] * A4[r][1]
    pp -= sum(A4[r][s] for k, s in BA_SUTUN.items() if c[k])
    return pp - (0 if c["nizam"] == "ayrik" else A4[r][NIZAM_SUTUN[c["nizam"]]])


def yigma(c: dict, b: int) -> int:
    r = c["kat"] - 1
    o = {a: Y_SECENEK[a][c[a]] for a in Y_SECENEK}
    pp = A5[r][(0, 1, 1, 2)[b]] + o["tur"]
    pp -= 10 * o["malzemeKalitesi"] + 5 * o["duvarIsciligi"] + 5 * o["mevcutHasar"]
    pp -= A8[r][0] * o["plan"] + A8[r][1] * o["duvarMiktari"] + A8[r][2] * o["yatayHatil"]
    pp -= A9[r][0] * o["boslukDuzeni"] + A9[r][1] * o["cepheKatFarki"] + A9[r][2] * o["yumusakKat"]
    if o["doseme"] + o["harc"] + o["duvarDuvar"] + o["duvarDoseme"] >= 3:
        pp -= 10
    return pp - 10 * o["cati"] - A10[c["nizam"]]


def acilim(c: dict, secenek: dict) -> list[dict]:
    """Her "bilmiyorum"u bütün seçeneklere açar."""
    alanlar = list(c)
    return [dict(zip(alanlar, d)) for d in itertools.product(*(secenek[a] if c[a] == B else [c[a]] for a in alanlar))]


def hesap(ornek: dict) -> dict:
    t, c, yontem = ornek["tehlike"], ornek["cevaplar"], ornek["yontem"]
    ss = F(t["ss"])
    if t["kaynak"] == "tdth":
        bolgeler = {bolge(sds(ss, t["zemin"]), t["zemin"])}
    else:
        a, b = ss / F(t["bant"][1]), ss / F(t["bant"][0])
        noktalar = [a + (b - a) * i / 400 for i in range(401)] + [s for s in SS if a <= s <= b]
        bolgeler = {bolge(sds(s, t["zemin"]), t["zemin"]) for s in noktalar}
    if yontem == "betonarme":
        sec = {"sistem": ["BAC"], "kalite": ["iyi", "orta", "kotu"], "nizam": NIZAMLAR, **{k: [False, True] for k in BA_SUTUN}}
        f = ba
    else:
        sec = {**{k: list(v) for k, v in Y_SECENEK.items()}, "tur": ["donatisiz"], "nizam": NIZAMLAR}
        f = yigma
    puanlar = [f(x, b) for x in acilim(c, sec) for b in bolgeler]
    en_az = min(puanlar)
    return {
        "bolgeler": ["I II III IV".split()[b] for b in (min(bolgeler), max(bolgeler))],
        "pp": [en_az, max(puanlar)],
        "bant": "yuksek" if en_az < 50 else "orta" if en_az < 100 else "dusuk",
    }


def ornekler() -> list[dict]:
    r = random.Random(30688)
    sonuc = []
    bantlar = [["0.52", "0.97"], ["0.72", "1.14"], ["0.72", "1.34"], ["0.72", "1.25"]]

    def sec(x, p=0.2):
        return B if r.random() < p else r.choice(list(x))

    for i in range(80):
        zemin = r.choice(["ZA", "ZB", "ZC", "ZD", "ZE", B])
        # Her dördüncü örnek bölge sınırında: ZC'de S_DS = 1,2·S_S; 0,625·1,25 vb. yerine tam sınır S_S değerleri.
        ss = r.choice(["0.625", "0.9375", "1.25", "0.8", "0.5", "1.0"]) if i % 4 == 0 else f"{r.uniform(0.2, 1.7):.3f}"
        tehlike = {"kaynak": "tdth", "ss": ss, "zemin": zemin} if i % 3 == 0 else {"kaynak": "eshm20", "ss": ss, "zemin": zemin, "bant": r.choice(bantlar)}
        if i % 2 == 0:
            c = {"kat": i // 2 % 7 + 1, "sistem": sec(["BAC", "BACP"]), "kalite": sec(["iyi", "orta", "kotu"]), **{k: sec([False, True]) for k in BA_SUTUN}, "nizam": sec(NIZAMLAR)}
        else:
            c = {"kat": i // 2 % 5 + 1, **{k: sec(v, 0.15) for k, v in Y_SECENEK.items()}, "nizam": sec(NIZAMLAR)}
        o = {"yontem": "betonarme" if i % 2 == 0 else "yigma", "tehlike": tehlike, "cevaplar": c}
        sonuc.append({**o, "beklenen": hesap(o)})
    return sonuc


def bolge_parcalari() -> dict:
    """S_S = 0,001 … 4,000 (rapordaki üç ondalık) için bölgenin değiştiği değerler: [başlangıç, bölge]."""
    sonuc = {}
    for z in [*FS, B]:
        parcalar = []
        for n in range(1, 4001):
            b = "I II III IV".split()[bolge(sds(F(n, 1000), z), z)]
            if not parcalar or parcalar[-1][1] != b:
                parcalar.append([n, b])
        sonuc[z] = parcalar
    return sonuc


if __name__ == "__main__":
    veri = {"aciklama": "spike/S3/bagimsiz_hesap.py çıktısı; elle düzenlenmez.", "bolgeParcalari": bolge_parcalari(), "ornekler": ornekler()}
    HEDEF.write_text(json.dumps(veri, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n")
    print(len(veri["ornekler"]), "örnek;", veri["bolgeParcalari"])
