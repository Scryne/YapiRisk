// Cevaplar bir binaya aittir. Başka bir bina seçilince eski cevaplarla sonuç gösterilmez; önce bu bina için de geçerli
// olup olmadıkları sorulur (aynı sitedeki ikiz bloklarda geçerli olabilir).
import { Button } from '@/components/ui/button'

interface Props {
  onGecerli: () => void
  onBastan: () => void
}

export function CevapAidiyeti({ onGecerli, onBastan }: Props) {
  return (
    <section
      aria-labelledby="aidiyet-baslik"
      data-testid="cevap-aidiyeti"
      className="flex flex-col gap-2 rounded-md border border-uncertainty/50 p-3"
    >
      <h2 id="aidiyet-baslik" className="text-label text-balance">
        Cevaplarınız başka bir bina için
      </h2>
      <p role="status" className="text-body-sm text-pretty">
        Kayıtlı cevapları daha önce seçtiğiniz bina için vermiştiniz. Bu bina farklıysa baştan başlayın; eski
        cevaplar yanlış sonuç verir.
      </p>
      <Button className="h-11" onClick={onBastan}>
        Bu bina için baştan başla
      </Button>
      <Button variant="outline" className="h-11" onClick={onGecerli}>
        Cevaplar bu bina için de geçerli
      </Button>
    </section>
  )
}
