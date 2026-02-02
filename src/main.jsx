import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './pages/PagesGlobal.css' // Premium global styles
import './i18n' // Initialize i18n
import App from './App.jsx'
import { changeLanguage } from './i18n'

// Appliquer la langue de l'utilisateur sauvegardée au démarrage
const initUserLanguage = () => {
  try {
    const authStorage = localStorage.getItem('auth-storage');
    if (authStorage) {
      const { state } = JSON.parse(authStorage);
      if (state?.user?.language) {
        changeLanguage(state.user.language);
      }
    }
  } catch (e) {
    // Ignorer les erreurs de parsing
  }
};

initUserLanguage();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
