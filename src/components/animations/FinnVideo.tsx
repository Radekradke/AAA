import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useUiStore } from '@/store/uiStore';

/** Telas calmas onde o Finn aparece animado: o menu inicial e a lista de heróis. */
const SCREENS = new Set(['/', '/personagens']);

const SRC = '/themes/finn/finn-arco.mp4';
const POSTER = '/themes/finn/finn-arco.webp';

/** Movimento reduzido ou economia de dados: fica a imagem parada (o primeiro quadro). */
function prefersStill(): boolean {
  try {
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    return !!saveData || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

/**
 * Fundo animado do tema Elfo Sem Mana: Finn puxando o arco sob a lua, em loop
 * de 5 s sem emenda (810 KB, sem som). Só no tema Finn e só nas telas calmas;
 * nas fichas, o fundo continua a floresta parada, para não disputar atenção
 * com os números. Fora da tela (aba escondida), o vídeo pausa.
 */
export function FinnVideo() {
  const theme = useUiStore((s) => s.theme);
  const { pathname } = useLocation();
  const on = theme === 'finn' && SCREENS.has(pathname);
  const ref = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);
  const [still] = useState(prefersStill);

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
    <div className="fv-finn-video" data-screen={pathname === '/' ? 'inicio' : 'herois'} data-ready={ready || still ? 'true' : undefined}>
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
