import '@fontsource-variable/atkinson-hyperlegible-next/wght.css'
import '@fontsource-variable/brygada-1918/wght.css'
import '@fontsource-variable/brygada-1918/wght-italic.css'
import { createRoot } from 'react-dom/client'
import './app.css'
import { App } from './App'
createRoot(document.getElementById('root')!).render(<App />)
if (import.meta.env.PROD && 'serviceWorker' in navigator) addEventListener('load', () => void navigator.serviceWorker.register('/sw.js').catch(() => {}))
