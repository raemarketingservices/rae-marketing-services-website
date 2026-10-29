import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { ClerkProvider } from '@clerk/react'
import './index.css'
import App from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ClerkProvider publishableKey={import.meta.env.VITE_CLERK_PUBLISHABLE_KEY} signInForceRedirectUrl="/perfil" signUpForceRedirectUrl="/perfil" appearance={{variables:{colorPrimary:'#2D4AFF',borderRadius:'1rem'}}}>
      <App />
    </ClerkProvider>
  </StrictMode>,
)
