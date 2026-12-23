import { lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './styles/base.css'
import './styles/sections.css'
const Admin = lazy(() => import('./admin/Admin'))
createRoot(document.getElementById('root')!).render(
  location.pathname.startsWith('/admin') ? (
    <Suspense fallback="Studio">
      <Admin />
    </Suspense>
  ) : (
    <App />
  ),
)
