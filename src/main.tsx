import { createRoot } from 'react-dom/client'
import { StrictMode } from 'react'
import 'katex/dist/katex.min.css'
import 'highlight.js/styles/github.css'
import './style.css'
import './map.css'
import './study.css'
import { App } from './App.tsx'
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
