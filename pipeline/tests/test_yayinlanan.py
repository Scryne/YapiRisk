"""Repodaki yayın verisi (public/data) kaynak.json özetleriyle ve kendi dizinleriyle bayt bayt tutarlı mı."""

import gzip
import json
from hashlib import sha256

import pytest

from yapirisk_pipeline.ortak import VERI

BOLGELER = [b["kimlik"] for b in json.loads((VERI / "bolgeler.json").read_text("utf-8"))["bolgeler"]]


@pytest.mark.parametrize("kimlik", BOLGELER)
def test_paket_butun(kimlik):
    kok = VERI / kimlik
    kaynak = json.loads((kok / "kaynak.json").read_text("utf-8"))
    for ad, ozet in kaynak["dosyalar"].items():
        assert sha256((kok / ad).read_bytes()).hexdigest() == ozet, ad

    toplam = sha256()
    for yol in sorted((kok / "bina").rglob("*")):
        if yol.is_file():
            satir = f"{yol.relative_to(kok).as_posix()} {sha256(yol.read_bytes()).hexdigest()}\n"
            toplam.update(satir.encode())
    assert toplam.hexdigest() == kaynak["bina"]["dizinOzeti"]

    dizin = json.loads((kok / "bina/dizin.json").read_text("utf-8"))["parcalar"]
    dosyalar = {(int(y.parent.name), int(y.name.split(".")[0])) for y in (kok / "bina").rglob("*.json.gz")}
    assert dosyalar == {(x, y) for x, y, _ in dizin}
    for x, y, adet in dizin:
        binalar = json.loads(gzip.decompress((kok / f"bina/{x}/{y}.json.gz").read_bytes()))["binalar"]
        assert len(binalar) == adet, (x, y)
        assert all(len(h) >= 4 and h[0] == h[-1] for bina in binalar for h in bina), (x, y)
    assert sum(a for _, _, a in dizin) == kaynak["bina"]["bina"]
