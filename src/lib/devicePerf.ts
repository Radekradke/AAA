/**
 * Modo leve automático para aparelhos modestos (tablets como o Galaxy Tab S6
 * Lite, com 4 GB de RAM e GPU Mali/Adreno de entrada). Liga sozinho quando o
 * navegador diz que há pouca memória ou poucos núcleos, ou quando o usuário
 * pediu economia de dados. O visual continua o mesmo; saem só os efeitos que
 * ficam redesenhando a tela sem parar:
 *
 * - partículas a 30 quadros por segundo, na resolução da tela em CSS;
 * - menos desenhos flutuando no fundo;
 * - sem a "respiração" do fundo e do cabeçalho;
 * - sem desfoque por trás dos painéis (caro em GPU de entrada).
 *
 * Fica em `<html data-perf="lite">`. Para testar: `localStorage['fv-perf']`
 * = 'lite' ou 'full'.
 */
export type PerfMode = 'lite' | 'full';

interface NavigatorPerf extends Navigator {
  deviceMemory?: number;
  connection?: { saveData?: boolean };
}

export function detectPerfMode(nav: NavigatorPerf | undefined = typeof navigator === 'undefined' ? undefined : navigator, forced?: string | null): PerfMode {
  if (forced === 'lite' || forced === 'full') return forced;
  if (!nav) return 'full';
  const memory = nav.deviceMemory ?? 8;
  const cores = nav.hardwareConcurrency ?? 8;
  if (nav.connection?.saveData) return 'lite';
  return memory <= 4 || cores <= 4 ? 'lite' : 'full';
}

let current: PerfMode = 'full';

/** Decide o modo uma vez, na abertura do app, e marca o `<html>`. */
export function installPerfMode(): PerfMode {
  let forced: string | null = null;
  try {
    forced = localStorage.getItem('fv-perf');
  } catch {
    /* sem storage */
  }
  current = detectPerfMode(undefined, forced);
  if (typeof document !== 'undefined') document.documentElement.dataset.perf = current;
  return current;
}

/** O app está no modo leve? */
export function isLitePerf(): boolean {
  return current === 'lite';
}
