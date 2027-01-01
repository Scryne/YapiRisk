// Beklenmeyen hatada (ya da inmeyen parçada) boş ekran yerine ne olduğu ve ne yapılabileceği yazılır.
import { Component, type ReactNode } from 'react'

interface Props {
  /** Hata olunca gösterilecek içerik; verilmezse tam sayfa mesajı. */
  yedek?: ReactNode
  /** Hata bir kez bildirilir (ör. panelde ayrı mesaj göstermek için). */
  onHata?: () => void
  children: ReactNode
}

export class HataSiniri extends Component<Props, { hata: boolean }> {
  state = { hata: false }

  static getDerivedStateFromError() {
    return { hata: true }
  }

  componentDidCatch() {
    this.props.onHata?.()
  }

  render() {
    if (!this.state.hata) return this.props.children
    if (this.props.yedek !== undefined) return this.props.yedek
    return (
      <main className="mx-auto flex min-h-dvh max-w-prose flex-col items-start justify-center gap-4 p-6">
        <h1 className="text-headline">YapiRisk açılamadı</h1>
        <p role="alert" className="text-body-md text-pretty">
          Sayfa çalışırken beklenmeyen bir hata oluştu. Bağlantınızı kontrol edip sayfayı yenileyin;
          cevaplarınız bu tarayıcıda duruyor.
        </p>
        <button
          type="button"
          className="h-11 rounded-md bg-primary px-4 text-label text-primary-foreground"
          onClick={() => window.location.reload()}
        >
          Sayfayı yenile
        </button>
      </main>
    )
  }
}
