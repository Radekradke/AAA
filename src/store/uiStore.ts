import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { ThemeMode, ThemeName } from '@/types/dnd';
import type { RollResult } from '@/engine/dice';
import { setSfxEnabled, playDice } from '@/lib/sfx';
import { THEMES, THEME_ORDER, nativeMode, visibleTheme } from '@/data/themes';
import type { PackId } from '@/data/contentPacks';
import { SOURCE_PACK, setEnabledPacks } from '@/data/contentPacks';

/** Modo efetivo de um tema: o escolhido ou o de nascença. */
export function themeModeOf(theme: ThemeName, modes: Partial<Record<ThemeName, ThemeMode>>): ThemeMode {
  if (THEMES[theme]?.darkOnly) return 'dark';
  return modes[theme] ?? nativeMode(theme);
}

export type RollMode = 'normal' | 'advantage' | 'disadvantage';

/** Tours guiados: a ficha e a criação de personagem. */
export type TourId = 'sheet' | 'creator';

/** Crítico cinematográfico na tela (quem rolou e o quê). */
export interface Cinematic {
  kind: 'crit' | 'fumble' | 'death';
  /** Teste contra a morte: natural e contadores depois do teste. */
  death?: { nat: number } & import('@/engine/deathSave').DeathSaveResult;
  sheetId: string | null;
  /** Nome de quem rolou (rolagem de outro jogador). */
  name?: string;
  label?: string;
  at?: number;
}

interface UiState {
  theme: ThemeName;
  toggleTheme: () => void;
  setTheme: (t: ThemeName) => void;
  /** Claro/escuro escolhido em cada tema (sem escolha = o modo de nascença do tema). */
  modes: Partial<Record<ThemeName, ThemeMode>>;
  setThemeMode: (m: ThemeMode, t?: ThemeName) => void;
  toggleThemeMode: () => void;

  /** Vantagem/desvantagem aplicada a testes de d20. */
  rollMode: RollMode;
  setRollMode: (m: RollMode) => void;
  /** Dado físico: o jogador rola na mesa e digita o que tirou (a ficha soma os bônus). */
  physicalDice: boolean;
  togglePhysicalDice: () => void;

  /** Webhook pessoal do Discord: só neste aparelho (nunca vai na ficha nem na nuvem). */
  discordWebhook: string;
  setDiscordWebhook: (url: string) => void;
  /** Atalhos de teclado de rolagem na ficha (só PC). */
  shortcuts: boolean;
  toggleShortcuts: () => void;
  /** Dados 3D com física no lugar do dado 2D do overlay. */
  dice3d: boolean;
  toggleDice3d: () => void;
  /** Fundo em vídeo dos temas que têm um (Finn animado): no início, nos heróis e na ficha. */
  bgVideo: boolean;
  toggleBgVideo: () => void;
  /** Crítico cinematográfico: 20 natural em tela cheia, 1 natural com tropeço. */
  cinematics: boolean;
  toggleCinematics: () => void;
  /** Mesa ao vivo: manter a tela do aparelho acesa. */
  keepAwake: boolean;
  toggleKeepAwake: () => void;
  /** Vídeos de fundo (menu, Forja): automático (respeita aparelho e rede), sempre ou desligado. */
  /** Momento em tela cheia agora (efêmero). */
  cinematic: Cinematic | null;
  showCinematic: (c: Cinematic) => void;
  clearCinematic: () => void;
  /** Pacotes de conteúdo ligados (Xanathar, Tasha, raças extras). */
  packs: Record<PackId, boolean>;
  togglePack: (id: PackId) => void;

  /** Já viu o tutorial de boas-vindas (não abre sozinho de novo). */
  onboarded: boolean;
  /** Tutorial aberto agora (abre sozinho na 1ª visita ou pelo menu). */
  tutorialOpen: boolean;
  openTutorial: () => void;
  /** Fecha e marca como visto. */
  closeTutorial: () => void;
  /** Desliga o tutorial e os tours automáticos (continuam pelo menu). */
  tipsOff: boolean;
  setTipsOff: (off: boolean) => void;
  /** Junta o que a conta já viu em outro aparelho (nunca "desvê" nada). */
  mergeOnboarding: (p: { done?: boolean; tours?: Partial<Record<TourId, boolean>>; off?: boolean }) => void;

  /** Tour guiado em andamento (holofote sobre a tela real). */
  tour: TourId | null;
  /** Tours já vistos neste aparelho (não abrem sozinhos de novo). */
  toursSeen: Partial<Record<TourId, boolean>>;
  startTour: (id: TourId) => void;
  /** Encerra (concluído ou pulado) e marca como visto. */
  endTour: () => void;
  /** Esquece os tours vistos (voltam a abrir sozinhos). */
  resetTours: () => void;

  /** Efeitos sonoros opcionais (sessão; ativados por gesto do usuário). */
  sound: boolean;
  toggleSound: () => void;

  /** Sinal de intensidade para o sistema de partículas (incrementa a cada ação). */
  bumpSignal: number;
  bumpAmount: number;
  bump: (amount?: number) => void;

  /**
   * Inspiração preparada: o próximo teste d20 (ataque, perícia, resistência)
   * sai com vantagem e só então o ponto é descontado da ficha `armedCharId`.
   */
  inspirationArmed: boolean;
  armedCharId: string | null;
  armInspiration: (charId: string) => void;
  /** Desarma e devolve o modo de rolagem anterior (cancelar ou após usar). */
  disarmInspiration: () => void;

  /** Ficha aberta agora: cada rolagem é marcada com ela. */
  activeCharId: string | null;
  setActiveChar: (id: string | null) => void;

  /** Rolagem atual em destaque (overlay cinematográfico). */
  currentRoll: RollResult | null;
  /** Linha do tempo da sessão (mais recente primeiro), persistida. */
  history: RollResult[];
  pushRoll: (r: RollResult) => void;
  clearRoll: () => void;
  /** Limpa o histórico de uma ficha (ou tudo, sem id). */
  clearHistory: (charId?: string) => void;

  /** Aviso de conjuração (toda magia, inclusive truques sem rolagem). */
  castNotice: CastNotice | null;
  pushCastNotice: (n: Omit<CastNotice, 'id'>) => void;
  clearCastNotice: () => void;
}

export interface CastNotice {
  id: number;
  title: string;
  /** Linha de contexto: círculo, ação gasta, duração. */
  sub: string;
  lines: string[];
  /** Escolhas rápidas (Em mim / Em outro, Curar em mim). */
  actions?: { label: string; run: () => void; primary?: boolean }[];
  warn?: string;
  /** Sono / Leque Cromático: total de PV rolado + calculadora de quem é afetado. */
  pool?: { total: number; effect: string; immune: string };
}

let _noticeTimer: ReturnType<typeof setTimeout> | null = null;
let _noticeSeq = 0;

/** Quantas rolagens guardamos no total (todas as fichas). */
export const HISTORY_MAX = 60;

/** Rolagens de uma ficha (rolagens antigas, sem dono, aparecem em todas). */
export function historyFor(history: RollResult[], charId: string | null | undefined): RollResult[] {
  if (!charId) return history;
  return history.filter((r) => !r.charId || r.charId === charId);
}

let _rollTimer: ReturnType<typeof setTimeout> | null = null;
let _modeBeforeInspiration: RollMode = 'normal';

function saveDataOn(): boolean {
  return typeof navigator !== 'undefined' && !!(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
}

function prefersReducedMotion(): boolean {
  try {
    return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

export const useUiStore = create<UiState>()(
  persist(
    (set, get) => ({
      // padrão para quem chega: Véu Astral (crepúsculo); a escolha de cada um fica salva
      theme: 'astral',
      toggleTheme() {
        // cicla pelos climas na ordem definida (frio → brasa → verdejante → …)
        set((s) => {
          const i = THEME_ORDER.indexOf(s.theme);
          return { theme: THEME_ORDER[(i + 1) % THEME_ORDER.length] };
        });
        get().bump(0.7);
      },
      setTheme(t) {
        set({ theme: visibleTheme(t) });
      },
      modes: {},
      setThemeMode(m, t) {
        set((s) => {
          const id = t ?? s.theme;
          // tema só escuro (Orfeu): não guarda "claro"
          if (THEMES[id]?.darkOnly) return {};
          return { modes: { ...s.modes, [id]: m } };
        });
      },
      toggleThemeMode() {
        const s = get();
        s.setThemeMode(themeModeOf(s.theme, s.modes) === 'dark' ? 'light' : 'dark');
      },

      rollMode: 'normal',
      setRollMode(m) {
        // escolher o modo na mão encerra a inspiração preparada
        set({ rollMode: m, inspirationArmed: false, armedCharId: null });
      },

      physicalDice: false,
      togglePhysicalDice() {
        set((s) => ({ physicalDice: !s.physicalDice }));
      },

      inspirationArmed: false,
      armedCharId: null,
      armInspiration(charId) {
        const prev = get().rollMode;
        _modeBeforeInspiration = prev;
        // vantagem + desvantagem se anulam (PHB 2014)
        set({ inspirationArmed: true, armedCharId: charId, rollMode: prev === 'disadvantage' ? 'normal' : 'advantage' });
      },
      disarmInspiration() {
        if (!get().inspirationArmed) return;
        set({ inspirationArmed: false, armedCharId: null, rollMode: _modeBeforeInspiration });
      },

      discordWebhook: '',
      setDiscordWebhook(url) {
        set({ discordWebhook: url.trim() });
      },
      shortcuts: true,
      toggleShortcuts() {
        set((s) => ({ shortcuts: !s.shortcuts }));
      },
      // quem pediu menos animação ao sistema começa com o 3D desligado
      dice3d: !prefersReducedMotion(),
      toggleDice3d() {
        set((s) => ({ dice3d: !s.dice3d }));
      },

      // mesmo critério do 3D: quem pediu menos animação (ou economia de dados) começa parado;
      // a chave em Configurações > Aparência liga mesmo assim
      bgVideo: !prefersReducedMotion() && !saveDataOn(),
      toggleBgVideo() {
        set((s) => ({ bgVideo: !s.bgVideo }));
      },
      cinematics: true,
      toggleCinematics() {
        set((s) => ({ cinematics: !s.cinematics, cinematic: null }));
      },
      keepAwake: true,
      toggleKeepAwake() {
        set((s) => ({ keepAwake: !s.keepAwake }));
      },
      cinematic: null,
      showCinematic(c) {
        if (get().cinematics) set({ cinematic: { ...c, at: Date.now() } });
      },
      clearCinematic() {
        set({ cinematic: null });
      },

      packs: { xge: false, tce: false, vrgr: false, races: false },
      togglePack(id) {
        set((s) => ({ packs: { ...s.packs, [id]: !s.packs[id] } }));
      },

      onboarded: false,
      tutorialOpen: false,
      openTutorial() {
        set({ tutorialOpen: true });
      },
      closeTutorial() {
        set({ tutorialOpen: false, onboarded: true });
      },
      tipsOff: false,
      setTipsOff(off) {
        set(off ? { tipsOff: true, tour: null } : { tipsOff: false });
      },
      mergeOnboarding(p) {
        set((s) => ({
          onboarded: s.onboarded || !!p.done,
          toursSeen: { ...s.toursSeen, ...Object.fromEntries(Object.entries(p.tours ?? {}).filter(([, v]) => v)) },
          tipsOff: typeof p.off === 'boolean' ? p.off : s.tipsOff,
        }));
      },

      tour: null,
      toursSeen: {},
      startTour(id) {
        set({ tour: id, tutorialOpen: false });
      },
      endTour() {
        const id = get().tour;
        set((s) => ({ tour: null, toursSeen: id ? { ...s.toursSeen, [id]: true } : s.toursSeen }));
      },
      resetTours() {
        set({ toursSeen: {} });
      },

      sound: false,
      toggleSound() {
        const next = !get().sound;
        setSfxEnabled(next);
        set({ sound: next });
      },

      bumpSignal: 0,
      bumpAmount: 0,
      bump(amount = 1) {
        set((s) => ({ bumpSignal: s.bumpSignal + 1, bumpAmount: amount }));
      },

      activeCharId: null,
      setActiveChar(id) {
        // saiu da ficha que preparou a inspiração: desarma (o ponto não foi gasto)
        if (get().inspirationArmed && get().armedCharId !== id) get().disarmInspiration();
        set({ activeCharId: id });
      },

      castNotice: null,
      pushCastNotice(n) {
        const id = ++_noticeSeq;
        set({ castNotice: { ...n, id } });
        get().bump(1.2);
        if (_noticeTimer) clearTimeout(_noticeTimer);
        // com escolha pendente, fica mais tempo na tela
        _noticeTimer = setTimeout(() => {
          if (get().castNotice?.id === id) set({ castNotice: null });
        }, n.pool ? 45000 : n.actions?.length ? 14000 : 5200);
      },
      clearCastNotice() {
        if (_noticeTimer) clearTimeout(_noticeTimer);
        set({ castNotice: null });
      },

      currentRoll: null,
      history: [],
      pushRoll(roll) {
        const r = roll.charId || !get().activeCharId ? roll : { ...roll, charId: get().activeCharId! };
        set((s) => ({ currentRoll: r, history: [r, ...s.history].slice(0, HISTORY_MAX) }));
        // 20 / 1 natural no d20 da ficha: momento em tela cheia
        // (o teste contra a morte tem o seu próprio momento, com batimentos — aba Mesa)
        if (r.charId && !r.ally && !r.damage && !r.deathSave && r.sides === 20 && (r.crit || r.fail)) get().showCinematic({ kind: r.crit ? 'crit' : 'fumble', sheetId: r.charId, label: r.label });
        get().bump(r.crit ? 1.7 : 1.3);
        if (get().sound) playDice(r.crit);
        if (_rollTimer) clearTimeout(_rollTimer);
        // tempo para LER o resultado: 7 s; crítico/falha crítica merecem 9,5 s
        _rollTimer = setTimeout(() => set({ currentRoll: null }), r.crit || r.fail ? 9500 : 7000);
      },
      clearRoll() {
        if (_rollTimer) clearTimeout(_rollTimer);
        set({ currentRoll: null });
      },
      clearHistory(charId) {
        set((s) => ({ history: charId ? s.history.filter((r) => r.charId && r.charId !== charId) : [] }));
      },
    }),
    {
      name: 'fv-ui',
      // tema escondido (THEME_ORDER) salvo antes: abre no padrão
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<UiState>;
        return { ...current, ...p, theme: visibleTheme(p.theme ?? current.theme) };
      },
      // tema + linha do tempo das rolagens (a sessão sobrevive a um F5);
      // rolagem em destaque e partículas são efêmeras
      partialize: (s) => ({ theme: s.theme, modes: s.modes, history: s.history, dice3d: s.dice3d, bgVideo: s.bgVideo, shortcuts: s.shortcuts, discordWebhook: s.discordWebhook, packs: s.packs, onboarded: s.onboarded, toursSeen: s.toursSeen, tipsOff: s.tipsOff, cinematics: s.cinematics, keepAwake: s.keepAwake, physicalDice: s.physicalDice }),
    },
  ),
);

/** O pacote está ligado? (fora do React: lê o estado atual) */
export function packOn(id: PackId | null | undefined): boolean {
  return !id || !!useUiStore.getState().packs?.[id];
}

/** Hook: conteúdo dessa fonte ('PHB 2014', 'XGE', 'TCE') está visível? */
export function useSourceOn(): (source: string | undefined) => boolean {
  const packs = useUiStore((s) => s.packs);
  return (source) => {
    const pack = source ? SOURCE_PACK[source] : null;
    return !pack || !!packs?.[pack];
  };
}

// mantém o registro dos pacotes em dia para o motor (listas de magias etc.)
setEnabledPacks(useUiStore.getState().packs ?? {});
useUiStore.subscribe((st, prev) => {
  if (st.packs !== prev.packs) setEnabledPacks(st.packs ?? {});
});
