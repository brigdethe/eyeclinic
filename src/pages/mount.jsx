import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '../index.css'

export default function mount(PageContent) {
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <PageContent />
    </StrictMode>,
  )
}
