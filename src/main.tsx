import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import '@fontsource/inter/400.css'
import '@fontsource/inter/500.css'
import '@fontsource/inter/600.css'
import '@fontsource/inter/700.css'
import { AuthProvider } from './context/AuthContext'
import { AuthPromptProvider } from './context/AuthPromptContext'
import { FavoritesProvider } from './context/FavoritesContext'
import { GoingToProvider } from './context/GoingToContext'
import { LocationProvider } from './context/LocationContext'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <LocationProvider>
        <AuthProvider>
          <AuthPromptProvider>
            <FavoritesProvider>
              <GoingToProvider>
                <App />
              </GoingToProvider>
            </FavoritesProvider>
          </AuthPromptProvider>
        </AuthProvider>
      </LocationProvider>
    </BrowserRouter>
  </StrictMode>,
)
