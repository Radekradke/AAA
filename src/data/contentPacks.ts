/**
 * Pacotes de conteúdo: livros além do Livro do Jogador 2014 que o grupo pode
 * ligar ou desligar. Conteúdo de um pacote desligado some das listas de
 * escolha — fichas que já usam esse conteúdo continuam funcionando.
 */
export type PackId = 'xge' | 'tce' | 'vrgr' | 'races';

export interface ContentPack {
  id: PackId;
  label: string;
  short: string;
  year: number;
  /** O que o pacote traz hoje no app. */
  contents: string[];
}

export const CONTENT_PACKS: ContentPack[] = [
  {
    id: 'xge',
    label: 'Guia de Xanathar para Todas as Coisas',
    short: 'Xanathar',
    year: 2017,
    contents: ['94 magias', '15 talentos raciais', 'Colégios do Glamour, das Espadas e dos Sussurros (bardo)', 'Fanático, Forja, Sonhos, Kensei, Conquista, Perseguidor Sombrio, Espadachim, Alma Divina e Lâmina Maldita', 'Samurai, Inquisitivo, Mentor, Batedor, Feitiçaria da Tempestade e Magia de Guerra'],
  },
  {
    id: 'tce',
    label: 'Caldeirão de Tasha para Tudo',
    short: 'Tasha',
    year: 2020,
    contents: ['Origem personalizada (mover bônus raciais e trocar proficiências)', 'Linhagem Personalizada', '15 talentos', '21 magias', 'Colégios da Criação e da Eloquência (bardo)', 'Cavaleiro Rúnico, Cantor da Lâmina e Juramento dos Vigilantes'],
  },
  {
    id: 'vrgr',
    label: 'Guia de Van Richten para Ravenloft',
    short: 'Van Richten',
    year: 2021,
    contents: ['Colégio dos Espíritos (bardo)'],
  },
  {
    id: 'races',
    label: 'Raças de outros livros',
    short: 'Raças extras',
    year: 2016,
    contents: ['Aasimar, Tabaxi, Golias, Kenku e Povo Lagarto (Volo)', 'Forjado Bélico (Eberron)'],
  },
];

/** Selo curto do livro nas listas (magias, talentos). */
export const SOURCE_SHORT: Record<string, string> = { 'PHB 2014': 'Livro do Jogador', XGE: 'Xanathar', TCE: 'Tasha', VRGR: 'Van Richten', Homebrew: 'Homebrew' };

/** Pacote de cada fonte de talento/magia/subclasse (PHB = sempre ligado). */
export const SOURCE_PACK: Record<string, PackId | null> = {
  'PHB 2014': null,
  XGE: 'xge',
  TCE: 'tce',
  VRGR: 'vrgr',
};

/* Pacotes ligados agora — o uiStore mantém isto em dia; dados e motor só leem. */
let enabled: Partial<Record<PackId, boolean>> = {};

export function setEnabledPacks(packs: Partial<Record<PackId, boolean>>): void {
  enabled = { ...packs };
}

/** Conteúdo desta fonte está visível? (PHB e fonte ausente = sempre) */
export function sourceEnabled(source: string | undefined): boolean {
  const pack = source ? SOURCE_PACK[source] : null;
  return !pack || !!enabled[pack];
}
