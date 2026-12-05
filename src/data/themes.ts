import type { RarityDef, ThemeDef, ThemeMode, ThemeName } from '@/types/dnd';

/** Todos os temas que existem no código (os testes de cor e contraste conferem todos). */
export const THEME_ALL: ThemeName[] = ['astral', 'frio', 'brasa', 'verdejante', 'carmesim', 'ouro', 'eclipse', 'rubra', 'orfeu', 'artemis', 'finn'];

/**
 * Temas oferecidos ao jogador, na ordem do seletor e do alternador da barra
 * superior. Os outros continuam no código, só escondidos: para trazer um de
 * volta, ponha o id aqui (e em VISIVEIS no index.html — há um teste que confere).
 * Quem estava num tema escondido abre no Véu Astral (sem perder nada da ficha).
 */
export const THEME_ORDER: ThemeName[] = ['astral', 'finn', 'carmesim', 'eclipse', 'rubra'];

/** O tema salvo, se ainda é oferecido; senão o padrão (Véu Astral). */
export function visibleTheme(t: unknown): ThemeName {
  return THEME_ORDER.includes(t as ThemeName) ? (t as ThemeName) : 'astral';
}

/** Só as cores de uma paleta (o resto do tema é identidade: nome, fonte, motivo). */
export type ThemePalette = Pick<ThemeDef, 'bg' | 'bg2' | 'panel' | 'panel2' | 'steel' | 'line' | 'acc' | 'acc2' | 'accSoft' | 'gold' | 'goldB' | 'ink' | 'muted' | 'danger' | 'bloom' | 'particle'>;

/**
 * Cada tema é uma IDENTIDADE VISUAL (layout, formas, tipografia — veja
 * src/styles/themes/) com duas paletas: escura e clara. Trocar o modo muda só
 * as cores. THEMES guarda a paleta "de nascença" de cada um (Eclipse nasce
 * claro, os outros escuros); THEME_ALT guarda a outra.
 * As cores precisam bater com as variáveis CSS do tema (há um teste para isso).
 * Os ids antigos (frio/brasa/verdejante/carmesim) ficam para não quebrar o que está salvo.
 */
export const THEMES: Record<ThemeName, ThemeDef> = {
  /** Planetário: órbitas, horizonte de crepúsculo e estrelas — violeta com damasco e turquesa. */
  astral: {
    bg: '#0E0A24',
    bg2: '#2A1A55',
    panel: '#1B1438',
    panel2: '#140F2C',
    steel: '#2A1F55',
    line: 'rgba(201,180,255,0.16)',
    acc: '#FF9F7A',
    acc2: '#6EE7D8',
    accSoft: 'rgba(220,200,255,0.07)',
    gold: '#F4D58D',
    goldB: '#FFF0C7',
    ink: '#F5F1FF',
    muted: '#A89CCB',
    danger: '#FE6E84',
    bloom: 'rgba(255,140,120,0.18)',
    particle: '#FFE3A8',
    label: 'Véu Astral',
    tagline: 'Planetário: órbitas e horizonte de crepúsculo',
    font: "'Marcellus SC', serif",
    motif: 'stars',
  },
  /** Observatório: instrumentos de precisão, prata, ciano e leitura âmbar. */
  frio: {
    bg: '#070B16',
    bg2: '#0F1A33',
    panel: '#0D1426',
    panel2: '#0A1020',
    steel: '#16213D',
    line: 'rgba(160,190,230,0.16)',
    acc: '#4FD1FF',
    acc2: '#FFB547',
    accSoft: 'rgba(160,200,255,0.06)',
    gold: '#C9D6EA',
    goldB: '#F2F6FC',
    ink: '#E8EEF8',
    muted: '#8794AE',
    danger: '#FF6B5E',
    bloom: 'rgba(79,209,255,0.12)',
    particle: '#9FE6FF',
    label: 'Noite Arcana',
    tagline: 'Observatório: instrumentos, prata e leitura âmbar',
    font: "'Cinzel', serif",
    motif: 'runes',
  },
  /** Oficina anã: chapas rebitadas, latão, brasa e pátina verde. */
  brasa: {
    bg: '#110D0B',
    bg2: '#2B170C',
    panel: '#241B15',
    panel2: '#1A130F',
    steel: '#33251B',
    line: 'rgba(214,170,110,0.2)',
    acc: '#FF7A2F',
    acc2: '#5FB3A1',
    accSoft: 'rgba(255,200,140,0.07)',
    gold: '#E0B356',
    goldB: '#FFE0A0',
    ink: '#F7EDE0',
    muted: '#B9A189',
    danger: '#FE614C',
    bloom: 'rgba(255,110,40,0.2)',
    particle: '#FFA052',
    label: 'Forja Dourada',
    tagline: 'Oficina anã: chapas rebitadas, latão e pátina',
    font: "'Grenze', serif",
    motif: 'embers',
  },
  /** Clareira ao luar: folhas, musgo, flores silvestres e vagalumes. */
  verdejante: {
    bg: '#07130F',
    bg2: '#12302A',
    panel: '#10231E',
    panel2: '#0B1A16',
    steel: '#163A30',
    line: 'rgba(160,230,200,0.14)',
    acc: '#7BE3B5',
    acc2: '#F2A7C3',
    accSoft: 'rgba(170,240,210,0.06)',
    gold: '#E8D9A8',
    goldB: '#FFF6D6',
    ink: '#EAF6EF',
    muted: '#93B3A5',
    danger: '#FF7E6F',
    bloom: 'rgba(123,227,181,0.14)',
    particle: '#FFE58A',
    label: 'Bosque Élfico',
    tagline: 'Clareira ao luar: folhas, musgo e vagalumes',
    font: "'Alegreya SC', serif",
    motif: 'leaves',
  },
  /** Teatro barroco: arcos, fitas marcadoras, moldura dupla — vinho, ouro rosé e jade. */
  carmesim: {
    bg: '#12060B',
    bg2: '#3A0B1C',
    panel: '#24101A',
    panel2: '#1A0A12',
    steel: '#3A1626',
    line: 'rgba(240,170,170,0.16)',
    acc: '#FE5F71',
    acc2: '#4FB6A8',
    accSoft: 'rgba(255,190,205,0.06)',
    gold: '#E9B48F',
    goldB: '#FFE0C9',
    ink: '#FBEFEA',
    muted: '#C29AA3',
    danger: '#FF8A3D',
    bloom: 'rgba(255,61,94,0.18)',
    particle: '#FF9AAE',
    label: 'Corte Carmesim',
    tagline: 'Teatro barroco: arcos, fitas e ouro rosé',
    font: "'Cormorant SC', serif",
    motif: 'petals',
  },
  /** Menu de jogo (Baldur's Gate 3 / Elden Ring): chapado, cantos retos, sem brilho. */
  ouro: {
    bg: '#0B0A09',
    bg2: '#14120F',
    panel: '#161411',
    panel2: '#110F0D',
    steel: '#1E1B17',
    line: 'rgba(201,178,124,0.16)',
    acc: '#C9A962',
    acc2: '#8D9AA5',
    accSoft: 'rgba(214,196,150,0.06)',
    gold: '#D4BF8A',
    goldB: '#EFE3C2',
    ink: '#E9E3D5',
    muted: '#948C7C',
    danger: '#DF6D57',
    bloom: 'rgba(0,0,0,0)',
    particle: 'rgba(0,0,0,0)',
    label: 'Ouro Velho',
    tagline: 'Menu de jogo: chapado, nítido, sem brilho',
    font: "'EB Garamond', serif",
    motif: 'none',
  },
  /**
   * Editorial monocromático: página em branco quebrado, blocos pretos com
   * recortes, cápsulas e fios finos. As ilustrações são a única cor forte.
   */
  eclipse: {
    bg: '#E7E5E0',
    bg2: '#F1EFEA',
    panel: '#F7F6F2',
    panel2: '#EEECE7',
    steel: '#DAD8D2',
    line: 'rgba(17,17,17,0.14)',
    acc: '#111111',
    acc2: '#585858',
    accSoft: 'rgba(17,17,17,0.05)',
    gold: '#111111',
    goldB: '#2B2B2B',
    ink: '#121212',
    muted: '#5C5A54',
    danger: '#A62A1E',
    bloom: 'rgba(0,0,0,0)',
    particle: 'rgba(0,0,0,0)',
    label: 'Eclipse',
    tagline: 'Editorial em preto e branco quebrado',
    font: "'Manrope', sans-serif",
    motif: 'none',
    light: true,
  },
  /** Painel de jogos: vinho, bordô e carvão com coral vivo. */
  rubra: {
    bg: '#1E0D10',
    bg2: '#3A161B',
    panel: '#3B1A1F',
    panel2: '#2C1317',
    steel: '#4A2228',
    line: 'rgba(255,190,180,0.12)',
    acc: '#FE8578',
    acc2: '#F6E3A8',
    accSoft: 'rgba(255,200,190,0.06)',
    gold: '#FE8578',
    goldB: '#FF8A7A',
    ink: '#FBEFEC',
    muted: '#C4999A',
    danger: '#FF7B5C',
    bloom: 'rgba(242,102,90,0.16)',
    particle: 'rgba(0,0,0,0)',
    label: 'Guilda Rubra',
    tagline: 'Painel de jogos: vinho, carvão e coral',
    font: "'Outfit', sans-serif",
    motif: 'none',
  },
  /**
   * Mito de Orfeu: a lira e o submundo. Tábuas de pedra com cantos de volutas,
   * cordas de ouro, moedas cunhadas, mármore negro e o rio Estige. Só escuro.
   * As texturas e gravuras (uso livre) ficam em public/themes/orfeu/.
   */
  orfeu: {
    bg: '#0E0B16',
    bg2: '#1F1733',
    panel: '#1A1529',
    panel2: '#120E1E',
    steel: '#2A2140',
    line: 'rgba(217,183,106,0.18)',
    acc: '#B9A7E6',
    acc2: '#6FB7B0',
    accSoft: 'rgba(217,183,106,0.06)',
    gold: '#D9B76A',
    goldB: '#F0D79A',
    ink: '#F2EBDA',
    muted: '#A89FBC',
    danger: '#E06A7E',
    bloom: 'rgba(246,227,166,0.16)',
    particle: '#BDEFE8',
    label: 'Lira de Orfeu',
    tagline: 'O submundo: lira, cordas de ouro e o rio Estige',
    font: "'Cormorant SC', serif",
    motif: 'souls',
    darkOnly: true,
  },
  /**
   * Mito de Ártemis: a caçada sob a lua. Floresta de pinheiros à noite, lua
   * cheia, prata lunar e bronze das penas de flecha. Flechas como divisores,
   * botões em ponta de flecha, crescentes nos cantos, vida como corda de arco.
   * Só escuro. Imagens (uso livre) em public/themes/artemis/.
   */
  artemis: {
    bg: '#081214',
    bg2: '#132A2C',
    panel: '#10201F',
    panel2: '#0B1716',
    steel: '#1C3433',
    line: 'rgba(201,214,222,0.16)',
    acc: '#A8D0DC',
    acc2: '#D19A66',
    accSoft: 'rgba(201,214,222,0.06)',
    gold: '#C9D6DE',
    goldB: '#F1F6F8',
    ink: '#EAF1F0',
    muted: '#93AAA8',
    danger: '#F0806F',
    bloom: 'rgba(200,225,235,0.14)',
    particle: '#E6F2F5',
    label: 'Lua de Ártemis',
    tagline: 'A caçada sob a lua: arco de prata, cervos e a floresta',
    font: "'Cinzel', serif",
    motif: 'leaves',
    darkOnly: true,
  },
  /**
   * O diário de Finn, o Elfo Sem Mana: ladino arqueiro que não usa mana e
   * perdeu três anos de memória. Couro com grão, papel pautado, metal
   * escurecido e bronze; o verde da gema do arco como identidade. Chanfros,
   * cantoneiras e losangos élficos, quase sem brilho. Só escuro.
   * Imagens em public/themes/finn/.
   */
  finn: {
    bg: '#111210',
    bg2: '#1A1C18',
    panel: '#242621',
    panel2: '#1A1B18',
    steel: '#3D4437',
    line: '#3D4437',
    acc: '#9EBB83',
    acc2: '#A28A6D',
    accSoft: 'rgba(158,187,131,0.06)',
    gold: '#A28A6D',
    goldB: '#CDB898',
    ink: '#DAD4C7',
    muted: '#ABA596',
    danger: '#D9776A',
    bloom: 'rgba(158,187,131,0.1)',
    particle: '#C9B596',
    label: 'Elfo Sem Mana',
    tagline: 'O diário de Finn: couro, bronze e a floresta à noite',
    font: "'Cormorant SC', serif",
    motif: 'leaves',
    darkOnly: true,
  },
};

/**
 * A outra paleta de cada tema (clara para os escuros; escura para o Eclipse).
 * Temas só escuros (Orfeu) não têm.
 */
export const THEME_ALT: Partial<Record<ThemeName, ThemePalette>> = {
  astral: {
    bg: '#EEE9FB',
    bg2: '#FDF0EA',
    panel: '#FFFFFF',
    panel2: '#F6F2FF',
    steel: '#DCD3F3',
    line: 'rgba(60,30,120,0.14)',
    acc: '#AA3204',
    acc2: '#0E6860',
    accSoft: 'rgba(110,70,210,0.06)',
    gold: '#6A3DCF',
    goldB: '#8A63E8',
    ink: '#1E1537',
    muted: '#60577D',
    danger: '#B5173E',
    bloom: 'rgba(140,90,240,0.12)',
    particle: '#B89BFF',
  },
  frio: {
    bg: '#E9EEF4',
    bg2: '#F6F8FB',
    panel: '#FBFCFE',
    panel2: '#F1F4F8',
    steel: '#D5DDE8',
    line: 'rgba(20,40,80,0.16)',
    acc: '#026496',
    acc2: '#895008',
    accSoft: 'rgba(20,60,120,0.05)',
    gold: '#1D3557',
    goldB: '#2D4B75',
    ink: '#0F1B2D',
    muted: '#4F6078',
    danger: '#B32A1E',
    bloom: 'rgba(0,112,168,0.08)',
    particle: '#7FA7D1',
  },
  brasa: {
    bg: '#EDE4D6',
    bg2: '#F7EFE2',
    panel: '#FBF6EE',
    panel2: '#F2E9DB',
    steel: '#D9CAB2',
    line: 'rgba(70,45,20,0.18)',
    acc: '#A23206',
    acc2: '#126456',
    accSoft: 'rgba(120,70,20,0.06)',
    gold: '#7C4F08',
    goldB: '#A8741F',
    ink: '#2A1D12',
    muted: '#6A5641',
    danger: '#AF1C12',
    bloom: 'rgba(194,65,12,0.1)',
    particle: '#E39A4E',
  },
  verdejante: {
    bg: '#EEF3EA',
    bg2: '#FBF8EE',
    panel: '#FFFFFC',
    panel2: '#F4F8F0',
    steel: '#D6E2CF',
    line: 'rgba(30,70,50,0.15)',
    acc: '#136D4B',
    acc2: '#A73760',
    accSoft: 'rgba(30,110,70,0.06)',
    gold: '#4B682B',
    goldB: '#6A8A40',
    ink: '#15291F',
    muted: '#4F6656',
    danger: '#B42C20',
    bloom: 'rgba(31,122,85,0.1)',
    particle: '#E2B93B',
  },
  carmesim: {
    bg: '#F3E9E2',
    bg2: '#FBF4EE',
    panel: '#FFFBF7',
    panel2: '#F7EEE8',
    steel: '#E3D1C7',
    line: 'rgba(90,20,40,0.16)',
    acc: '#B0123A',
    acc2: '#08685E',
    accSoft: 'rgba(140,20,50,0.05)',
    gold: '#8C3B2E',
    goldB: '#A8513F',
    ink: '#2B0F18',
    muted: '#76515C',
    danger: '#AB2F23',
    bloom: 'rgba(176,18,58,0.08)',
    particle: '#E58AA0',
  },
  ouro: {
    bg: '#ECE6D8',
    bg2: '#F2EDE1',
    panel: '#F7F3EA',
    panel2: '#EFE9DC',
    steel: '#D8CFBB',
    line: 'rgba(60,48,25,0.18)',
    acc: '#735511',
    acc2: '#4E5B66',
    accSoft: 'rgba(90,70,30,0.06)',
    gold: '#6E5520',
    goldB: '#8B6D2C',
    ink: '#221C12',
    muted: '#615849',
    danger: '#A03723',
    bloom: 'rgba(0,0,0,0)',
    particle: 'rgba(0,0,0,0)',
  },
  eclipse: {
    bg: '#141414',
    bg2: '#1A1A1A',
    panel: '#1C1C1B',
    panel2: '#171717',
    steel: '#2A2A2A',
    line: 'rgba(255,255,255,0.12)',
    acc: '#F3F2EE',
    acc2: '#A3A19B',
    accSoft: 'rgba(255,255,255,0.05)',
    gold: '#F3F2EE',
    goldB: '#FFFFFF',
    ink: '#EEEDE9',
    muted: '#9C9A94',
    danger: '#E77060',
    bloom: 'rgba(0,0,0,0)',
    particle: 'rgba(0,0,0,0)',
  },
  rubra: {
    bg: '#F6E9E6',
    bg2: '#FBF1EE',
    panel: '#FFFFFF',
    panel2: '#F8EDEA',
    steel: '#EBD6D2',
    line: 'rgba(80,20,25,0.12)',
    acc: '#B3241C',
    acc2: '#7D5605',
    accSoft: 'rgba(200,60,50,0.05)',
    gold: '#B3241C',
    goldB: '#E0544A',
    ink: '#2A1215',
    muted: '#785454',
    danger: '#AE2C21',
    bloom: 'rgba(201,59,47,0.1)',
    particle: 'rgba(0,0,0,0)',
  },
};

/** Modo de nascença: o Eclipse nasce claro; os outros, escuros. */
export function nativeMode(name: ThemeName): ThemeMode {
  return THEMES[name].light ? 'light' : 'dark';
}

/** Tema pronto para usar: identidade + paleta do modo escolhido. */
export function resolveTheme(name: ThemeName, mode: ThemeMode = nativeMode(name)): ThemeDef {
  const base = THEMES[name];
  if (mode === nativeMode(name) || base.darkOnly) return base;
  return { ...base, ...THEME_ALT[name], light: mode === 'light' };
}

export const RARITY: Record<string, RarityDef> = {
  comum: { label: 'Comum', color: '#9BA7B5' },
  incomum: { label: 'Incomum', color: '#3FC56B' },
  raro: { label: 'Raro', color: '#4D9BFF' },
  'muito-raro': { label: 'Muito Raro', color: '#B061FF' },
  lendario: { label: 'Lendário', color: '#FFA033' },
};
