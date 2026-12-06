import type { Character } from '@/types/character';
import { ABILITY_KEYS } from '@/types/dnd';
import type { AbilityKey } from '@/types/dnd';
import { abilityModifier, proficiencyBonus } from './modifiers';
import { dragonAncestry } from '@/data/races';
import { currentAbilities } from './currentAbilities';
import { subclassOf } from './characterClasses';
import { getFeat } from '@/data/feats';

/**
 * Recursos de classe de um personagem — PHB 2014, calculados a partir do
 * nível de cada classe, dos atributos e da subclasse. É a fonte da verdade
 * para a tela (máximo), para os descansos (o que recarrega) e para a subida
 * de nível. Antes o máximo vinha fixo do cadastro (ex.: 2 Pontos de
 * Feitiçaria em qualquer nível).
 */
export interface ResourceState {
  id: string;
  label: string;
  desc: string;
  recharge: 'short' | 'long';
  /** Usos máximos (0 com `unlimited`). */
  max: number;
  /** Sem limite de usos (ex.: Fúria no 20º nível do Bárbaro). */
  unlimited?: boolean;
  /** Dado associado, quando houver (Inspiração de Bardo, Superioridade…). */
  die?: string;
}

type Mods = Record<AbilityKey, number>;

function mods(char: Character): Mods {
  const totals = currentAbilities(char);
  const out = {} as Mods;
  for (const k of ABILITY_KEYS) out[k] = abilityModifier(totals[k]);
  return out;
}

/** Recursos de UMA classe no nível dado (subclasse só vale para a classe dela). */
function classResources(classId: string, lv: number, m: Mods, subclassId: string | null, choices: Record<string, string[]> = {}, pb = 2): ResourceState[] {
  const out: ResourceState[] = [];
  const add = (r: ResourceState) => out.push(r);

  switch (classId) {
    case 'barbarian': {
      const uses = lv >= 17 ? 6 : lv >= 12 ? 5 : lv >= 6 ? 4 : lv >= 3 ? 3 : 2;
      const dmg = lv >= 16 ? 4 : lv >= 9 ? 3 : 2;
      add({ id: 'rage', label: 'Fúria', desc: `Vantagem em FOR, +${dmg} de dano corpo a corpo com FOR, resistência a concussão/cortante/perfurante`, recharge: 'long', max: lv >= 20 ? 0 : uses, unlimited: lv >= 20 });
      if (subclassId === 'ancestral' && lv >= 10) add({ id: 'consultSpirits', label: 'Consultar os Espíritos', desc: 'Conjura augúrio ou clarividência sem espaço nem componentes materiais (o sensor é um espírito ancestral)', recharge: 'short', max: 1 });
      if (subclassId === 'zealot' && lv >= 10) add({ id: 'zealousPresence', label: 'Presença Zelosa', desc: 'Ação bônus: até 10 criaturas a 18 m têm vantagem em ataques e salvaguardas até o início do seu próximo turno', recharge: 'long', max: 1 });
      break;
    }
    case 'bard': {
      const die = lv >= 15 ? 'd12' : lv >= 10 ? 'd10' : lv >= 5 ? 'd8' : 'd6';
      // usos = modificador de Carisma (mín. 1); Fonte de Inspiração (5º) recupera no descanso curto
      add({ id: 'inspiration', label: 'Inspiração de Bardo', desc: `Um aliado soma 1${die} a um teste, ataque ou salvaguarda`, recharge: lv >= 5 ? 'short' : 'long', max: Math.max(1, m.cha), die });
      const cha1 = Math.max(1, m.cha);
      if (lv >= 3) {
        // Colégios do Xanathar, do Tasha e do Van Richten: usos por descanso
        if (subclassId === 'glamour') add({ id: 'enthralling', label: 'Atuação Fascinante', desc: `1 minuto de atuação: até ${cha1} humanoide(s) a 18 m fazem salvaguarda de SAB ou ficam enfeitiçados por 1 hora`, recharge: 'short', max: 1 });
        if (subclassId === 'glamour' && lv >= 6) add({ id: 'majesty', label: 'Manto de Majestade', desc: 'Ação bônus: conjura comando sem espaço e, por 1 minuto (concentração), de novo como ação bônus a cada turno', recharge: 'long', max: 1 });
        if (subclassId === 'glamour' && lv >= 14) add({ id: 'unbreakable', label: 'Majestade Inquebrável', desc: 'Ação bônus, 1 minuto: quem for te atacar faz salvaguarda de CAR ou escolhe outro alvo', recharge: 'short', max: 1 });
        if (subclassId === 'whispers') add({ id: 'wordsTerror', label: 'Palavras de Terror', desc: 'Depois de 1 minuto de conversa a sós: salvaguarda de SAB ou o alvo fica amedrontado por 1 hora', recharge: 'short', max: 1 });
        if (subclassId === 'whispers' && lv >= 6) add({ id: 'mantleWhispers', label: 'Manto de Sussurros', desc: 'Reação quando um humanoide morre a 9 m: guarda a sombra dele e pode assumir a aparência dele por 1 hora', recharge: 'short', max: 1 });
        if (subclassId === 'whispers' && lv >= 14) add({ id: 'shadowLore', label: 'Saber das Sombras', desc: 'Ação: uma criatura a 9 m faz salvaguarda de SAB ou fica enfeitiçada por 8 horas, temendo que você revele o segredo dela', recharge: 'long', max: 1 });
        if (subclassId === 'creation') add({ id: 'creationPerf', label: 'Atuação da Criação', desc: `Ação: cria um objeto não mágico de até ${20 * lv} po (ou gaste um espaço de 2º círculo ou maior)`, recharge: 'long', max: 1 });
        if (subclassId === 'creation' && lv >= 6) add({ id: 'animatingPerf', label: 'Atuação Animadora', desc: 'Ação: anima um objeto Grande ou menor como Item Dançante por 1 hora (ou gaste um espaço de 3º círculo ou maior)', recharge: 'long', max: 1 });
        if (subclassId === 'eloquence' && lv >= 6) add({ id: 'universalSpeech', label: 'Fala Universal', desc: `Ação: até ${cha1} criatura(s) a 18 m entendem você por 1 hora (ou gaste qualquer espaço de magia)`, recharge: 'long', max: 1 });
        if (subclassId === 'eloquence' && lv >= 14) add({ id: 'infectious', label: 'Inspiração Contagiante', desc: 'Reação: quando alguém tem sucesso com sua Inspiração, dá uma Inspiração a outra criatura sem gastar a sua', recharge: 'long', max: cha1 });
        if (subclassId === 'spirits' && lv >= 6) add({ id: 'spiritSession', label: 'Sessão Espiritual', desc: 'Ritual de 1 hora com até 5 criaturas: aprende uma magia de adivinhação ou necromancia até o próximo descanso longo', recharge: 'long', max: 1 });
      }
      break;
    }
    case 'cleric': {
      if (lv >= 2) add({ id: 'channel', label: 'Canalizar Divindade', desc: 'Expulsar Mortos-Vivos ou o poder do seu domínio', recharge: 'short', max: lv >= 18 ? 3 : lv >= 6 ? 2 : 1 });
      if (subclassId === 'light') add({ id: 'wardingFlare', label: 'Labareda Protetora', desc: 'Reação: impõe desvantagem no ataque de quem você vê a 9 m (não funciona em quem não pode ser cegado)', recharge: 'long', max: Math.max(1, m.wis) });
      if (subclassId === 'tempest') add({ id: 'wrathStorm', label: 'Ira da Tempestade', desc: 'Reação ao ser atingido por criatura a 1,5 m: 2d8 elétrico ou trovejante (salvaguarda de DES para metade)', recharge: 'long', max: Math.max(1, m.wis) });
      if (subclassId === 'war') add({ id: 'warPriest', label: 'Sacerdote da Guerra', desc: 'Ao usar a ação de Ataque, faz um ataque com arma como ação bônus', recharge: 'long', max: Math.max(1, m.wis) });
      if (subclassId === 'grave') add({ id: 'eyesGrave', label: 'Olhos da Sepultura', desc: 'Ação: até o fim do seu próximo turno, sabe onde há mortos-vivos a 18 m que não estejam escondidos por magia ou cobertura total', recharge: 'long', max: Math.max(1, m.wis) });
      if (subclassId === 'grave' && lv >= 6) add({ id: 'sentinelDoor', label: 'Sentinela à Porta da Morte', desc: 'Reação: um crítico contra você ou um aliado a 9 m vira acerto normal', recharge: 'long', max: Math.max(1, m.wis) });
      if (subclassId === 'forge') add({ id: 'forgeBlessing', label: 'Bênção da Forja', desc: 'No fim do descanso longo: +1 numa armadura (CA) ou arma (ataque e dano) não mágica até o próximo descanso longo', recharge: 'long', max: 1 });
      if (lv >= 10) add({ id: 'intervention', label: 'Intervenção Divina', desc: `Chance de ${lv >= 20 ? '100%' : `${lv}%`} (d100 ≤ nível); se funcionar, 7 dias até poder de novo`, recharge: 'long', max: 1 });
      break;
    }
    case 'druid': {
      if (lv >= 2) add({ id: 'wildshape', label: 'Forma Selvagem', desc: `Vira uma fera de ND até ${lv >= 8 ? '1' : lv >= 4 ? '1/2 (sem voo)' : '1/4 (sem voo nem natação)'}`, recharge: 'short', max: lv >= 20 ? 0 : 2, unlimited: lv >= 20 });
      if (lv >= 2 && subclassId === 'land') add({ id: 'naturalRecovery', label: 'Recuperação Natural', desc: `Recupera espaços somando até ${Math.ceil(lv / 2)} níveis (nenhum de 6º+) num descanso curto`, recharge: 'long', max: 1 });
      if (subclassId === 'shepherd' && lv >= 2) add({ id: 'spiritTotem', label: 'Totem Espiritual', desc: 'Ação bônus, 1 minuto: espírito do urso (PV temporários e vantagem em FOR), do falcão (reação: vantagem num ataque de aliado) ou do unicórnio (vantagem para achar criaturas e cura extra)', recharge: 'short', max: 1 });
      if (subclassId === 'shepherd' && lv >= 14) add({ id: 'faithfulSummons', label: 'Invocações Fiéis', desc: 'Ao cair a 0 PV ou ficar incapacitado contra a vontade: conjurar animais no 9º círculo, sem concentração, por 1 hora', recharge: 'long', max: 1 });
      if (subclassId === 'dreams' && lv >= 2) add({ id: 'balm', label: 'Bálsamo da Corte de Verão', desc: `Reserva de d6: ação bônus, gasta até ${Math.floor(lv / 2)} dados para curar uma criatura a 36 m (+1 PV temporário por dado)`, recharge: 'long', max: lv, die: 'd6' });
      if (subclassId === 'dreams' && lv >= 10) add({ id: 'hiddenPaths', label: 'Caminhos Ocultos', desc: 'Ação bônus: teleporta até 18 m; ou ação: teleporta uma criatura voluntária que você toca até 9 m', recharge: 'long', max: Math.max(1, m.wis) });
      if (subclassId === 'dreams' && lv >= 14) add({ id: 'walkerDreams', label: 'Andarilho dos Sonhos', desc: 'Depois de um descanso curto: sonho, vidência ou círculo de teletransporte sem espaço nem componentes materiais', recharge: 'long', max: 1 });
      break;
    }
    case 'fighter': {
      add({ id: 'secondWind', label: 'Fôlego', desc: `Ação bônus: recupera 1d10 + ${lv} PV`, recharge: 'short', max: 1 });
      if (lv >= 2) add({ id: 'surge', label: 'Surto de Ação', desc: 'Uma ação adicional no seu turno', recharge: 'short', max: lv >= 17 ? 2 : 1 });
      if (lv >= 9) add({ id: 'indomitable', label: 'Indomável', desc: 'Rola de novo uma salvaguarda que falhou', recharge: 'long', max: lv >= 17 ? 3 : lv >= 13 ? 2 : 1 });
      if (subclassId === 'battlemaster' && lv >= 3) {
        const die = lv >= 18 ? 'd12' : lv >= 10 ? 'd10' : 'd8';
        add({ id: 'superiority', label: 'Dados de Superioridade', desc: `Alimentam as manobras (${die})`, recharge: 'short', max: lv >= 15 ? 6 : lv >= 7 ? 5 : 4, die });
      }
      if (subclassId === 'samurai' && lv >= 3) add({ id: 'fightingSpirit', label: 'Espírito de Luta', desc: `Ação bônus: vantagem nos ataques com arma neste turno e ${lv >= 15 ? 15 : lv >= 10 ? 10 : 5} PV temporários`, recharge: 'long', max: 3 });
      if (subclassId === 'samurai' && lv >= 18) add({ id: 'strengthDeath', label: 'Força Antes da Morte', desc: 'Reação ao cair a 0 PV sem morrer: adia a queda e faz um turno extra na hora', recharge: 'long', max: 1 });
      if (subclassId === 'arcanearcher' && lv >= 3) add({ id: 'arcaneShot', label: 'Tiro Arcano', desc: `Ao acertar uma flecha de arco curto/longo: aplica uma das opções de Tiro Arcano (CD ${8 + pb + m.int}, dano extra ${lv >= 18 ? '4d6' : '2d6'}). 1 por turno`, recharge: 'short', max: 2 });
      if (subclassId === 'cavalier' && lv >= 3) add({ id: 'unwaveringMark', label: 'Marca Inabalável', desc: `Quando um alvo marcado causa dano a outro, ação bônus: ataque corpo a corpo com vantagem e +${Math.floor(lv / 2)} de dano`, recharge: 'long', max: Math.max(1, m.str) });
      if (subclassId === 'cavalier' && lv >= 7) add({ id: 'wardingManeuver', label: 'Manobra Protetora', desc: 'Reação quando você ou aliado a 1,5 m é atingido: +1d8 na CA contra o ataque; se ainda acertar, o alvo tem resistência ao dano', recharge: 'long', max: Math.max(1, m.con), die: 'd8' });
      if (subclassId === 'runeknight' && lv >= 3) {
        const die = lv >= 18 ? 'd10' : lv >= 10 ? 'd8' : 'd6';
        add({ id: 'giantsMight', label: 'Poder do Gigante', desc: `Ação bônus, 1 minuto: fica Grande, vantagem em FOR e +1${die} de dano 1× por turno`, recharge: 'long', max: pb, die });
        if (lv >= 7) add({ id: 'runicShield', label: 'Escudo Rúnico', desc: 'Reação: quem atingiu uma criatura a 18 m rola o ataque de novo e fica com o novo resultado', recharge: 'long', max: pb });
        const RUNE_LABEL: Record<string, string> = { cloud: 'Runa da Nuvem', fire: 'Runa do Fogo', frost: 'Runa do Gelo', stone: 'Runa da Pedra', hill: 'Runa da Colina', storm: 'Runa da Tempestade' };
        for (const id of choices['fighter.runes'] ?? []) if (RUNE_LABEL[id]) add({ id: `rune-${id}`, label: RUNE_LABEL[id], desc: 'Invocar a runa', recharge: 'short', max: lv >= 15 ? 2 : 1 });
      }
      break;
    }
    case 'monk': {
      if (lv >= 2) add({ id: 'ki', label: 'Pontos de Ki', desc: "Rajada de Golpes, Defesa Paciente, Passo do Vento… (CD = 8 + prof. + SAB)", recharge: 'short', max: lv });
      if (subclassId === 'openhand' && lv >= 6) add({ id: 'wholeness', label: 'Integridade do Corpo', desc: `Ação: recupera ${lv * 3} PV (3 × nível de monge)`, recharge: 'long', max: 1 });
      break;
    }
    case 'paladin': {
      add({ id: 'divineSense', label: 'Sentido Divino', desc: 'Detecta celestiais, corruptores e mortos-vivos a 18 m', recharge: 'long', max: 1 + Math.max(0, m.cha) });
      add({ id: 'layhands', label: 'Cura pelas Mãos', desc: 'Reserva de PV para curar pelo toque (5 pontos curam uma doença/veneno)', recharge: 'long', max: 5 * lv });
      if (lv >= 3) add({ id: 'channel', label: 'Canalizar Divindade', desc: 'Poder do seu juramento', recharge: 'short', max: 1 });
      if (subclassId === 'ancients' && lv >= 15) add({ id: 'undyingSentinel', label: 'Sentinela Imortal', desc: 'Ao cair a 0 PV sem morrer, fica com 1 PV', recharge: 'long', max: 1 });
      if (lv >= 20 && subclassId) {
        const avatar: Record<string, [string, string]> = {
          devotion: ['Nimbo Sagrado', 'Aura de luz solar por 1 min: 10 de dano radiante em inimigos que começam o turno a 9 m; vantagem contra magias de corruptores e mortos-vivos'],
          ancients: ['Campeão Ancião', 'Forma ancestral por 1 min: regenera 10 PV/turno, conjura magias de paladino de 1 ação como ação bônus, inimigos a 3 m têm desvantagem contra suas magias'],
          vengeance: ['Anjo Vingador', 'Forma angelical por 1 h: voo de 18 m e aura de terror de 9 m'],
          watchers: ['Baluarte Mortal', 'Ação bônus, 1 min: visão verdadeira de 36 m, vantagem contra aberrações, celestiais, elementais, fadas e corruptores; ao acertar um, salvaguarda de CAR ou ele volta ao plano de origem'],
          redemption: ['Emissário da Redenção', 'Resistência a todo dano de criaturas; quem te fere leva radiante igual à metade do dano. Acaba se você atacar, ferir ou forçar salvaguarda (até um descanso longo)'],
          conquest: ['Conquistador Invencível', 'Ação, 1 min: resistência a todo dano, um ataque a mais na ação Atacar e crítico em 19–20'],
        };
        const a = avatar[subclassId];
        if (a) add({ id: 'oathAvatar', label: a[0], desc: a[1], recharge: 'long', max: 1 });
      }
      if (lv >= 14) add({ id: 'cleansing', label: 'Toque Purificador', desc: 'Encerra uma magia em você ou numa criatura voluntária', recharge: 'long', max: Math.max(1, m.cha) });
      break;
    }
    case 'ranger': {
      if (subclassId === 'horizonwalker' && lv >= 3) add({ id: 'detectPortal', label: 'Detectar Portal', desc: 'Ação: sente a direção e a distância do portal planar mais próximo a até 1,5 km', recharge: 'short', max: 1 });
      if (subclassId === 'horizonwalker' && lv >= 7) add({ id: 'etherealStep', label: 'Passo Etéreo', desc: 'Ação bônus: conjura passeio etéreo sem espaço; acaba no fim do turno', recharge: 'short', max: 1 });
      if (subclassId === 'monsterslayer' && lv >= 3) add({ id: 'huntersSense', label: 'Sentido do Caçador', desc: 'Ação: descobre as imunidades, resistências e vulnerabilidades de uma criatura a 18 m', recharge: 'long', max: Math.max(1, m.wis) });
      if (subclassId === 'monsterslayer' && lv >= 11) add({ id: 'casterNemesis', label: 'Nêmesis dos Conjuradores', desc: 'Reação quando alguém a 18 m conjura ou se teleporta: salvaguarda de SAB ou a magia/teleporte falha', recharge: 'short', max: 1 });
      break;
    }
    case 'rogue': {
      if (subclassId === 'inquisitive' && lv >= 13) add({ id: 'unerringEye', label: 'Olho Infalível', desc: 'Ação: percebe ilusões, metamorfos e disfarces mágicos a 9 m por 1 minuto (sem ver através)', recharge: 'long', max: Math.max(1, m.wis) });
      // Dead Eye (homebrew): Mirar, usos iguais ao bônus de proficiência
      if (subclassId === 'deadeye' && lv >= 3) add({ id: 'deadEyeAim', label: 'Mirar', desc: 'Ação: escolhe um Alvo Observado (concentração). DES em dobro no dano à distância, ignora meia cobertura e rola de novo um 1', recharge: 'long', max: pb });
      if (subclassId === 'swashbuckler' && lv >= 17) add({ id: 'masterDuelist', label: 'Mestre Duelista', desc: 'Ao errar um ataque, rola de novo com vantagem', recharge: 'short', max: 1 });
      if (lv >= 20) add({ id: 'strokeOfLuck', label: 'Golpe de Sorte', desc: 'Transforma um erro em acerto ou um teste em 20', recharge: 'short', max: 1 });
      break;
    }
    case 'sorcerer': {
      if (lv >= 2) add({ id: 'sorcery', label: 'Pontos de Feitiçaria', desc: 'Alimentam a Metamagia e viram espaços de magia (Fonte de Magia)', recharge: 'long', max: lv });
      if (subclassId === 'divinesoul') add({ id: 'favoredGods', label: 'Favorecido pelos Deuses', desc: 'Ao falhar numa salvaguarda ou errar um ataque, soma 2d4', recharge: 'short', max: 1, die: '2d4' });
      if (subclassId === 'divinesoul' && lv >= 18) add({ id: 'unearthlyRecovery', label: 'Recuperação Sobrenatural', desc: 'Ação bônus abaixo da metade dos PV: recupera metade dos PV máximos', recharge: 'long', max: 1 });
      if (subclassId === 'storm' && lv >= 18) add({ id: 'windSoul', label: 'Alma do Vento', desc: 'Ação: reduz seu voo a 9 m e dá voo de 9 m a até 3 + CAR criaturas a 9 m por 1 hora', recharge: 'short', max: 1 });
      if (subclassId === 'shadowmagic') add({ id: 'graveStrength', label: 'Força da Sepultura', desc: 'Ao cair a 0 PV (sem ser dano radiante nem crítico): salvaguarda de CAR CD 5 + dano; se passar, fica com 1 PV', recharge: 'long', max: 1 });
      if (subclassId === 'wild') add({ id: 'tides', label: 'Marés do Caos', desc: 'Vantagem num ataque, teste ou salvaguarda', recharge: 'long', max: 1 });
      break;
    }
    case 'warlock': {
      // Arcano Místico: uma magia de cada círculo 1×/descanso longo
      for (const [need, circle] of [[11, 6], [13, 7], [15, 8], [17, 9]] as const) {
        if (lv >= need) add({ id: `arcanum${circle}`, label: `Arcano Místico (${circle}º)`, desc: `Conjura sua magia de ${circle}º círculo sem gastar espaço`, recharge: 'long', max: 1 });
      }
      if (subclassId === 'archfey') {
        add({ id: 'feyPresence', label: 'Presença Feérica', desc: 'Ação: cubo de 3 m — salvaguarda de SAB ou encantado/amedrontado até o fim do seu próximo turno', recharge: 'short', max: 1 });
        if (lv >= 6) add({ id: 'mistyEscape', label: 'Fuga Enevoada', desc: 'Reação ao sofrer dano: fica invisível e teleporta até 18 m', recharge: 'short', max: 1 });
        if (lv >= 14) add({ id: 'darkDelirium', label: 'Delírio Sombrio', desc: 'Ação: criatura a 18 m faz salvaguarda de SAB ou fica encantada/amedrontada num reino ilusório por 1 min', recharge: 'short', max: 1 });
      }
      if (subclassId === 'fiend') {
        if (lv >= 6) add({ id: 'darkLuck', label: 'Sorte do Tinhoso', desc: 'Soma 1d10 a um teste de atributo ou salvaguarda (depois de rolar, antes do resultado)', recharge: 'short', max: 1 });
        if (lv >= 14) add({ id: 'hurlHell', label: 'Arremesso pelo Inferno', desc: 'Ao acertar, envia o alvo ao inferno até o fim do seu próximo turno: 10d10 psíquico se não for corruptor', recharge: 'long', max: 1 });
      }
      if (subclassId === 'celestial') add({ id: 'healingLight', label: 'Luz Curativa', desc: `Ação bônus: cura uma criatura a 18 m gastando até ${Math.max(1, m.cha)} dado(s) da reserva`, recharge: 'long', max: 1 + lv, die: 'd6' });
      if (subclassId === 'celestial' && lv >= 14) add({ id: 'searingVengeance', label: 'Vingança Abrasadora', desc: 'Ao fazer salvaguarda contra a morte: levanta com metade dos PV, pode ficar de pé e inimigos a 9 m levam 2d8 + CAR radiante e ficam cegos até o fim do turno', recharge: 'long', max: 1 });
      if (subclassId === 'hexblade') add({ id: 'hexCurse', label: 'Maldição da Lâmina', desc: 'Ação bônus, 1 minuto: +proficiência no dano contra o alvo, crítico em 19–20 e cura ao matá-lo', recharge: 'short', max: 1 });
      if (subclassId === 'hexblade' && lv >= 6) add({ id: 'accursedSpecter', label: 'Espectro Amaldiçoado', desc: 'Ao matar um humanoide: o espírito dele vira um espectro que te serve até o descanso longo', recharge: 'long', max: 1 });
      if (subclassId === 'oldone' && lv >= 6) add({ id: 'entropicWard', label: 'Escudo Entrópico', desc: 'Reação: desvantagem num ataque contra você; se errar, vantagem no seu próximo ataque contra ele', recharge: 'short', max: 1 });
      // invocações que conjuram uma magia 1× por descanso longo (com espaço de pacto)
      const onceInv: Record<string, string> = {
        bewitchingWhispers: 'Sussurros Enfeitiçantes (compulsão)',
        dreadfulWord: 'Palavra Terrível (confusão)',
        minionsOfChaos: 'Lacaios do Caos (conjurar elemental)',
        mireTheMind: 'Atolar a Mente (lentidão)',
        sculptorOfFlesh: 'Escultor de Carne (metamorfose)',
        illOmen: 'Sinal de Mau Agouro (rogar maldição)',
        fiveFates: 'Ladrão dos Cinco Destinos (perdição)',
      };
      for (const id of choices['warlock.invocation'] ?? []) {
        if (onceInv[id]) add({ id: `inv-${id}`, label: onceInv[id], desc: 'Invocação: conjura com um espaço de Magia de Pacto, uma vez por descanso longo', recharge: 'long', max: 1 });
      }
      if (lv >= 20) add({ id: 'eldritchMaster', label: 'Mestre Místico', desc: 'Recupera todos os espaços de Magia de Pacto (1 minuto)', recharge: 'long', max: 1 });
      break;
    }
    case 'wizard': {
      if (subclassId === 'warmagic' && lv >= 6) add({ id: 'powerSurge', label: 'Surto de Poder', desc: `+${Math.floor(lv / 2)} de dano de energia numa magia de mago, 1× por turno. Volta 1 ao terminar uma magia com dissipar magia ou contramágica`, recharge: 'long', max: Math.max(1, m.int) });
      if (subclassId === 'bladesinging' && lv >= 2) add({ id: 'bladesong', label: 'Canção da Lâmina', desc: 'Ação bônus, 1 minuto: +INT na CA e na concentração, +3 m e vantagem em Acrobacia (sem armadura média/pesada nem escudo)', recharge: 'long', max: pb });
      if (subclassId === 'abjuration' && lv >= 2) add({ id: 'arcaneWard', label: 'Barreira Arcana (PV)', desc: `Absorve dano por você; recupera 2 × círculo ao conjurar abjuração${lv >= 6 ? ' · Barreira Projetada: reação para proteger aliado a 9 m' : ''}`, recharge: 'long', max: 2 * lv + Math.max(0, m.int) });
      if (subclassId === 'conjuration' && lv >= 6) add({ id: 'benignTransposition', label: 'Transposição Benigna', desc: 'Ação: teleporta até 9 m ou troca de lugar com criatura voluntária Pequena/Média. Volta também ao conjurar magia de conjuração de 1º+', recharge: 'long', max: 1 });
      if (subclassId === 'illusion' && lv >= 10) add({ id: 'illusorySelf', label: 'Eu Ilusório', desc: 'Reação: um ataque contra você erra automaticamente', recharge: 'short', max: 1 });
      if (subclassId === 'divination' && lv >= 2) add({ id: 'portent', label: 'Portento', desc: 'Role os d20 após o descanso longo e anote; troque qualquer jogada que você vê por um deles', recharge: 'long', max: lv >= 14 ? 3 : 2, die: 'd20' });
      // Magias de Assinatura (20º): cada uma 1× por descanso curto sem espaço
      if (lv >= 20) for (const id of choices['wizard.signature'] ?? []) add({ id: `signature-${id}`, label: 'Magia de Assinatura', desc: 'Conjura no 3º círculo sem gastar espaço', recharge: 'short', max: 1 });
      add({ id: 'recovery', label: 'Recuperação Arcana', desc: `Recupera espaços somando até ${Math.ceil(lv / 2)} níveis (nenhum de 6º+) num descanso curto`, recharge: 'long', max: 1 });
      break;
    }
  }
  return out;
}

/** Recursos do personagem inteiro (todas as classes que ele tem). */
export function characterResources(char: Character): ResourceState[] {
  const m = mods(char);
  const levels = char.classLevels?.length ? char.classLevels : [{ classId: char.classId, level: char.level }];
  const out: ResourceState[] = [];
  const add2 = (r: ResourceState) => out.push(r);
  for (const cl of levels) {
    // a subclasse registrada é a da classe principal
    const sub = subclassOf(char, cl.classId);
    out.push(...classResources(cl.classId, Math.max(1, cl.level), m, sub, char.choices ?? {}, proficiencyBonus(char.level)));
  }
  // traços raciais com uso (PHB 2014)
  if (char.raceId === 'dragonborn') {
    const anc = dragonAncestry(char.subraceId);
    const dice = char.level >= 16 ? 5 : char.level >= 11 ? 4 : char.level >= 6 ? 3 : 2;
    const dc = 8 + m.con + proficiencyBonus(char.level);
    add2({
      id: 'breath',
      label: 'Sopro Dracônico',
      desc: anc
        ? `Ação: ${dice}d6 de ${anc.type} numa ${anc.area} — salvaguarda de ${anc.save} CD ${dc} (metade se passar)`
        : `Ação: ${dice}d6 numa área (escolha seu Ancestral Dracônico) — CD ${dc}, metade se passar`,
      recharge: 'short',
      max: 1,
      die: `${dice}d6`,
    });
  }
  if (char.raceId === 'half-orc') {
    add2({ id: 'relentless', label: 'Resistência Implacável', desc: 'Ao cair a 0 PV sem morrer na hora, fica com 1 PV', recharge: 'long', max: 1 });
  }
  // usos de talentos (Desvanecer, Fúria Orc, Segunda Chance)
  for (const featId of char.feats ?? []) {
    const u = getFeat(featId)?.uses;
    if (u) out.push({ id: u.id, label: u.label, desc: u.desc, recharge: u.recharge, max: u.max ?? 1 });
  }
  // Canalizar Divindade é uma reserva compartilhada, com o maior máximo conquistado.
  const channel = out.filter((r) => r.id === 'channel');
  if (channel.length > 1) {
    const max = Math.max(...channel.map((r) => r.max));
    return [...out.filter((r) => r.id !== 'channel'), { ...channel[0], max }];
  }
  return out;
}

/** Máximo de cada recurso (ilimitados ficam fora — não há o que gastar). */
export function resourceMaxMap(char: Character): Record<string, number> {
  const out: Record<string, number> = {};
  for (const r of characterResources(char)) if (!r.unlimited) out[r.id] = r.max;
  return out;
}

/**
 * Ajusta o estado atual dos recursos ao que o personagem tem agora:
 * novos recursos chegam cheios, os que sumiram saem e nenhum passa do máximo.
 * `refill` enche todos (subida de nível / descanso longo).
 */
export function syncResources(char: Character, current: Record<string, number>, refill = false): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [id, max] of Object.entries(resourceMaxMap(char))) {
    out[id] = refill || current[id] === undefined ? max : Math.min(Math.max(0, current[id]), max);
  }
  return out;
}
