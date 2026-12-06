import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { LazyMotion, domAnimation } from 'framer-motion';
import { App } from './App';
import { ErrorBoundary } from './components/ErrorBoundary';
import { installGlobalErrorHandlers } from './lib/errorReporter';
import { installCardTilt } from './lib/cardTilt';
import { installPerfMode } from './lib/devicePerf';
import { useUiStore } from './store/uiStore';
import './styles/fonts';
import './styles/tokens.css';
import './styles/globals.css';
// o antigo globals.css, em partes: a ordem é a da cascata, não mude
import './styles/global/sheet.css';
import './styles/global/creation.css';
import './styles/global/features.css';
import './styles/global/themes-finish.css';
import './styles/global/home-settings.css';
import './styles/global/feedback.css';
import './styles/global/spells.css';
import './styles/experience.css';
import './styles/mobile.css';
import './styles/responsive.css';
import './styles/ui.css';
import { loadFixesCss, loadThemeCss, savedTheme } from './lib/themeCss';

// Discord pessoal: o envio só carrega quando há um webhook (não pesa a primeira tela)
const discordOn = () => !!useUiStore.getState().discordWebhook;
if (discordOn()) void import('./lib/discordPersonal');
else {
  const stop = useUiStore.subscribe((s) => {
    if (!s.discordWebhook) return;
    stop();
    void import('./lib/discordPersonal');
  });
}
// animações básicas vêm junto (entradas com opacity:0 não podem esperar a rede
// para aparecer); arrastar/layout (domMax) só nos toasts, carregado à parte.
// strict: nenhum `motion` completo escondido no bundle.

// erros fora do React (eventos, promessas) e código antigo após atualização
installGlobalErrorHandlers();
// modo leve em aparelhos modestos (tablets de 4 GB): antes do primeiro desenho
installPerfMode();
installCardTilt();

function render() {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <LazyMotion features={domAnimation} strict>
        <BrowserRouter>
          {/* última rede: se até a casca do app quebrar, ainda aparece a tela de erro */}
          <ErrorBoundary scope="app">
            <App />
          </ErrorBoundary>
        </BrowserRouter>
      </LazyMotion>
    </StrictMode>,
  );
}

// o CSS do tema salvo (e os ajustes que vêm depois dele) chega antes da 1ª
// pintura — sem piscar o tema errado; os outros temas só se forem usados
void Promise.all([loadFixesCss(), loadThemeCss(savedTheme())]).then(render);
