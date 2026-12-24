import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

// SEO body inside #root is replaced by React; keep LCP shells outside #root until the page drops them
document.getElementById('seo-prerender')?.remove()

// Failsafe if a route never drops its overlay
window.setTimeout(() => {
  document.getElementById('lcp-page-shell')?.remove()
  document.getElementById('lcp-product-shell')?.remove()
}, 4000)

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
