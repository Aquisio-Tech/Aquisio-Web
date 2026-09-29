import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import Routes from './routes/Routes'

const rootElement = document.getElementById('root')

if (!rootElement) {
  throw new Error('Elemento #root não encontrado')
}

import { Toaster } from 'react-hot-toast'

createRoot(rootElement).render(
  <StrictMode>
    <BrowserRouter>
      <Toaster position="top-right" />
      <Routes />
    </BrowserRouter>
  </StrictMode>,
)
