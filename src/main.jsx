import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.jsx';
import { STORAGE_KEY } from './store.jsx';

// Apply the saved theme before the first paint so the snowy theme doesn't flash dark.
try {
  const theme = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}')?.settings?.theme;
  document.documentElement.classList.toggle('snow', theme === 'snow');
} catch {
  /* no saved state yet */
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
