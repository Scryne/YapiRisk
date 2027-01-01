import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { HataSiniri } from './HataSiniri'
import { servisCalisaniKaydet } from './servis-calisani'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HataSiniri>
      <App />
    </HataSiniri>
  </StrictMode>,
)

servisCalisaniKaydet()
