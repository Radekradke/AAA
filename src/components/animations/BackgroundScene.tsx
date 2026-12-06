import { ParticleField } from './ParticleField';
import { RuneDrift } from './RuneDrift';
import { useTheme } from '@/lib/useTheme';
import { FinnVideo } from './FinnVideo';
import { isLitePerf } from '@/lib/devicePerf';

/**
 * Cena de fundo de toda tela: escurecimento na cor do clima, a luz própria do
 * tema, o motivo animado (runas, fagulhas, folhas, pétalas, estrelas) e uma
 * vinheta. Os vídeos de fundo antigos saíram do app (pesavam vários MB); o
 * único que ficou é o do tema Elfo Sem Mana, leve e só nas telas calmas.
 */
export function BackgroundScene() {
  const motif = useTheme().motif;
  const topDark = 0.4;
  const botDark = 0.66;

  return (
    <div className="fv-bg" aria-hidden style={{ position: 'absolute', inset: 0, zIndex: 0, overflow: 'hidden', pointerEvents: 'none' }}>
      {/* escurecimento para legibilidade */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          // escurece na cor do próprio clima (antes era cinza-azulado fixo e "lavava" os temas)
          background: `linear-gradient(180deg, color-mix(in srgb, var(--bg) ${Math.round(topDark * 100)}%, transparent), color-mix(in srgb, var(--bg) ${Math.round(botDark * 100)}%, transparent))`,
        }}
      />
      {/* luz própria do clima: céu, calor da forja, luar, salão carmesim, nebulosa */}
      <div className="fv-bg-scene" style={{ position: 'absolute', inset: 0, background: 'var(--scene)' }} />
      {/* tema Elfo Sem Mana: Finn animado no menu e na lista de heróis */}
      <FinnVideo />
      {/* temas chapados (Ouro Velho) não têm partículas nem runas */}
      {motif !== 'none' && (
        <>
          <RuneDrift count={isLitePerf() ? 4 : 9} />
          <ParticleField />
        </>
      )}
      {/* vinheta */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          mixBlendMode: 'overlay',
          opacity: 0.5,
          background: 'radial-gradient(120% 100% at 50% 0%, transparent 60%, rgba(0,0,0,.5))',
        }}
      />
    </div>
  );
}
