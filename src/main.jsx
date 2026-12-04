import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import './index.css';
import './styles/site.css';
import App from './App.jsx';
import { htmlLang, LangProvider, loadLang, preferredLang } from './lib/i18n.jsx';
import { ListenProvider } from './lib/listen.jsx';
import { NavProvider } from './lib/nav.jsx';
import { SiteProvider } from './lib/site.jsx';

// Enables scroll-reveal styles only when JavaScript runs (content is never hidden otherwise).
document.documentElement.classList.add('js');

async function start() {
  let lang = preferredLang();
  try {
    await loadLang(lang); // the Hindi dictionary is a separate download
  } catch {
    lang = 'en';
  }
  document.documentElement.lang = htmlLang(lang);
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <BrowserRouter>
        <LangProvider initial={lang}>
          <SiteProvider>
            <NavProvider>
              <ListenProvider>
                <App />
              </ListenProvider>
            </NavProvider>
          </SiteProvider>
        </LangProvider>
      </BrowserRouter>
    </StrictMode>,
  );
}
start();
