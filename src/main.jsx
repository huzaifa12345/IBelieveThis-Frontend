import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { isMainCssReady, whenMainCssReady } from './utils/mainCssReady'

// SEO body inside #root is replaced by React; keep LCP shells outside #root until the page drops them
document.getElementById('seo-prerender')?.remove()

// Failsafe if a route never drops its overlay. Wait for the stylesheet so the swap is not unstyled.
function dropLcpShells() {
  document.getElementById('lcp-page-shell')?.remove()
  document.getElementById('lcp-product-shell')?.remove()
  document.getElementById('lcp-hero-shell')?.remove()
}
window.setTimeout(() => {
  if (isMainCssReady()) dropLcpShells()
  else whenMainCssReady(4000).then(dropLcpShells)
}, 4000)
window.setTimeout(dropLcpShells, 8000)

const app = <App />
createRoot(document.getElementById('root')).render(
  import.meta.env.PROD ? app : <StrictMode>{app}</StrictMode>,
)
