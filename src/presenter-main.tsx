import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import PresenterApp from './PresenterApp'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <PresenterApp />
  </StrictMode>
)
