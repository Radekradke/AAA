import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useUiStore } from '@/store/uiStore';

/** Onde o Finn aparece animado: menu inicial, lista de heróis e a ficha (não na versão de imprimir). */
function screenOf(pathname: string): 'inicio' | 'herois' | 'ficha' | null {
  if (pathname === '/') return 'inicio';
  if (pathname === '/personagens') return 'herois';
  if (/^\/ficha\/[^/]+\/?$/.test(pathname)) return 'ficha';
  return null;
}

const SRC = '/themes/finn/finn-arco.mp4';
const POSTER = '/themes/finn/finn-arco.webp';

/**
 * Fundo animado do tema Elfo Sem Mana: Finn puxando o arco sob a lua, em loop
 * de 5 s sem emenda (810 KB, sem som). Só no tema Finn. Na ficha, um véu mais
 * escuro deixa o Finn como clima atrás dos painéis. Com "Fundo animado"
 * desligado (Configurações > Aparência; começa desligado com movimento reduzido
 * ou economia de dados), fica a imagem parada. Aba escondida: o vídeo pausa.
 */
export function FinnVideo() {
  const theme = useUiStore((s) => s.theme);
  const { pathname } = useLocation();
  const screen = screenOf(pathname);
  const on = theme === 'finn' && screen !== null;
  const still = !useUiStore((s) => s.bgVideo);
  const ref = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const v = ref.current;
    if (!on || !v || still) return;
    const sync = () => (document.hidden ? v.pause() : void v.play().catch(() => {}));
    document.addEventListener('visibilitychange', sync);
    sync();
    return () => document.removeEventListener('visibilitychange', sync);
  }, [on, still]);

  if (!on) return null;
  return (
    <div className="fv-finn-video" data-screen={screen} data-ready={ready || still ? 'true' : undefined}>
      {still ? (
        <img src={POSTER} alt="" decoding="async" />
      ) : (
        <video
          ref={ref}
          src={SRC}
          poster={POSTER}
          muted
          loop
          autoPlay
          playsInline
          preload="auto"
          disablePictureInPicture
          disableRemotePlayback
          onCanPlay={() => setReady(true)}
        />
      )}
    </div>
  );
}
