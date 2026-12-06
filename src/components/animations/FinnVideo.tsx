import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useUiStore } from '@/store/uiStore';

/** O Finn animado é a abertura do app: só no menu inicial. Nas outras telas, a floresta parada. */
const SCREEN = '/';

// nome novo a cada troca de vídeo: o aparelho não reaproveita o arquivo antigo do cache
const SRC = '/themes/finn/finn-loop.mp4';
const POSTER = '/themes/finn/finn-loop.webp';

/**
 * Fundo animado do tema Elfo Sem Mana: Finn puxando o arco sob a lua, em loop
 * de 9,4 s sem emenda (fusão cruzada de 1,5 s, 1,7 MB, sem som). Só no tema
 * Finn e só no menu inicial. Com "Fundo animado" desligado (Configurações >
 * Aparência; começa desligado com movimento reduzido ou economia de dados),
 * fica a imagem parada. Aba escondida: o vídeo pausa.
 */
export function FinnVideo() {
  const theme = useUiStore((s) => s.theme);
  const { pathname } = useLocation();
  const on = theme === 'finn' && pathname === SCREEN;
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
    <div className="fv-finn-video" data-screen="inicio" data-ready={ready || still ? 'true' : undefined}>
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
