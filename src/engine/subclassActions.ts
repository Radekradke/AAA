import { subclassOf } from './characterClasses';
import type { Character } from '@/types/character';
import type { DerivedCharacter } from './dndRules';
import { characterResources } from './classResources';
import { canConcentrate } from './concentration';
import { levelIn } from './damageExtras';
import type { MarkId } from './damageExtras';
import { ARCANE_SHOTS, RUNES } from '@/data/classChoices';
import { getItem } from '@/data/items';

/**
 * Subclasses do Xanathar e do Tasha que não têm painel próprio: o que vira
 * botão na aba Combate (com usos, CD e rolagem) e o que a ficha já faz
 * sozinha (lembretes). O componente SubclassPanel só desenha isto.
 *
 * Cobertas: Fanático, Forja, Sonhos, Cavaleiro Rúnico, Kensei, Conquista,
 * Perseguidor Sombrio, Espadachim, Alma Divina, Lâmina Maldita e Cantor da
 * Lâmina; e as leves: Samurai, Inquisitivo, Mentor, Batedor, Feitiçaria da
 * Tempestade, Magia de Guerra e Vigilantes; e as 13 restantes do Xanathar
 * (Guardião Ancestral, Arauto da Tempestade, Sepultura, Pastor, Arqueiro
 * Arcano, Cavaleiro, Mestre Bêbado, Alma Solar, Redenção, Andarilho do
 * Horizonte, Matador de Monstros, Magia das Sombras e Celestial).
 * Homebrew: Dead Eye (Ladino).
 * O dano das armas fica em damageExtras.ts.
 */
export interface SubclassAction {
  key: string;
  label: string;
  /** Linha pequena do botão (custo, usos, CD). */
  sub: string;
  /** Explicação completa (dica do botão). */
  title: string;
  /** Recurso gasto e quanto. */
  resId?: string;
  cost?: number;
  /** Quanto do recurso sobra (preenchido pelo motor). */
  have?: number;
  /** Parte do turno que usa. */
  turn?: 'action' | 'bonus' | 'reaction';
  /** Rolagem na hora (cura, PV temporários ou só o número). */
  roll?: { count: number; die: number; flat: number; label: string; kind: 'heal' | 'healTemp' | 'plain'; temp?: number };
  /** Cura fixa (Recuperação Sobrenatural, Maldição da Lâmina ao matar). */
  heal?: number;
  /** PV temporários fixos (Espírito de Luta). */
  temp?: number;
  markOn?: MarkId;
  markOff?: MarkId;
  /** Grava um valor de estado (Afiar a Lâmina). */
  setRes?: { id: string; value: number };
  /** Aviso depois de usar ({n} = número rolado). */
  toast: string;
  disabled?: boolean;
}

export interface SubclassPanelModel {
  id: string;
  label: string;
  /** Linha de cabeçalho (CD, reservas). */
  head: string;
  actions: SubclassAction[];
  notes: string[];
}

const RUNE_TURN: Record<string, SubclassAction['turn']> = { cloud: 'reaction', frost: 'bonus', stone: 'reaction', hill: 'bonus', storm: 'bonus' };
const RUNE_INVOKE: Record<string, string> = {
  cloud: 'Reação: quando você ou uma criatura a 9 m é atingida, o ataque passa a outra criatura a 9 m do atacante (que não seja ele).',
  frost: 'Ação bônus: +2 em testes e salvaguardas de FOR e CON por 10 minutos.',
  stone: 'Reação: uma criatura que termina o turno a 9 m faz salvaguarda de SAB ou fica enfeitiçada, incapacitada e com deslocamento 0 por 1 minuto (repete no fim de cada turno).',
  hill: 'Ação bônus: resistência a concussão, cortante e perfurante por 1 minuto.',
  storm: 'Ação bônus, 1 minuto: com a reação, dá vantagem ou desvantagem numa jogada de ataque, teste ou salvaguarda a 18 m.',
};

const signed = (n: number) => (n >= 0 ? `+${n}` : `${n}`);

export function subclassPanels(char: Character, d: DerivedCharacter): SubclassPanelModel[] {
  const res = Object.fromEntries(characterResources(char).map((r) => [r.id, r]));
  const left = (id: string) => (res[id] ? Math.min(res[id].max, char.combat?.resources?.[id] ?? res[id].max) : 0);
  const marks = char.combat?.marks ?? [];
  const prof = d.proficiency;
  const mod = (k: keyof DerivedCharacter['abilities']) => d.abilities[k].mod;
  const out: SubclassPanelModel[] = [];
  const uses = (id: string) => `${left(id)}/${res[id]?.max ?? 0}`;

  // ---------- Bárbaro · Caminho do Fanático ----------
  const barb = levelIn(char, 'barbarian');
  if (barb >= 3 && subclassOf(char, 'barbarian') === 'zealot') {
    const actions: SubclassAction[] = [];
    if (barb >= 10)
      actions.push({ key: 'zealous', label: 'Presença Zelosa', sub: `ação bônus · ${uses('zealousPresence')}`, title: 'Ação bônus: um grito de guerra; até 10 criaturas à sua escolha a 18 m que te ouçam têm vantagem em ataques e salvaguardas até o início do seu próximo turno.', resId: 'zealousPresence', turn: 'bonus', toast: 'Presença Zelosa: até 10 aliados a 18 m com vantagem em ataques e salvaguardas até o início do seu próximo turno.' });
    out.push({
      id: 'zealot',
      label: 'Caminho do Fanático',
      head: `Fúria Divina: 1d6 + ${Math.floor(barb / 2)} no 1º acerto com arma de cada turno em Fúria`,
      actions,
      notes: [
        'Fúria Divina: aparece no dano da arma enquanto você está em Fúria (radiante ou necrótico, escolhido no 3º nível).',
        'Guerreiro dos Deuses: magias que te trazem de volta à vida não pedem componentes materiais.',
        ...(barb >= 6 ? ['Foco Fanático: uma vez por Fúria, rola de novo uma salvaguarda que falhou (fica com a nova).'] : []),
        ...(barb >= 14 ? ['Fúria Além da Morte: em Fúria, cair a 0 PV não te deixa inconsciente; você ainda faz testes contra a morte e morre se a Fúria acabar a 0 PV.'] : []),
      ],
    });
  }

  // ---------- Clérigo · Domínio da Forja ----------
  const cleric = levelIn(char, 'cleric');
  if (cleric >= 1 && subclassOf(char, 'cleric') === 'forge') {
    out.push({
      id: 'forge',
      label: 'Domínio da Forja',
      head: 'Magias de domínio sempre preparadas · Canalizar no painel do Clérigo',
      actions: [
        { key: 'forgeBlessing', label: 'Bênção da Forja', sub: `fim do descanso longo · ${uses('forgeBlessing')}`, title: 'No fim de um descanso longo, toque uma armadura (ou escudo) ou uma arma não mágica: ela vira mágica com +1 na CA, ou +1 no ataque e no dano, até o próximo descanso longo.', resId: 'forgeBlessing', toast: 'Bênção da Forja: +1 na arma (ataque e dano) ou na armadura (CA) até o próximo descanso longo. Anote o +1 no item, em Inventário → Editar.' },
      ],
      notes: [
        'Proficiência com armadura pesada e ferramentas de ferreiro.',
        ...(cleric >= 6 ? ['Alma da Forja: resistência a fogo e +1 de CA com armadura pesada (já na ficha).'] : []),
        ...(cleric >= 8 ? ['Golpe Divino: +1d8 de fogo (2d8 no 14º) 1× por turno, no dano da arma.'] : []),
        ...(cleric >= 17 ? ['Santo da Forja e do Fogo: imune a fogo; com armadura pesada, resistência a dano físico não mágico.'] : []),
      ],
    });
  }

  // ---------- Druida · Círculo dos Sonhos ----------
  const druid = levelIn(char, 'druid');
  if (druid >= 2 && subclassOf(char, 'druid') === 'dreams') {
    const balm = left('balm');
    const maxSpend = Math.min(balm, Math.max(1, Math.floor(druid / 2)));
    const actions: SubclassAction[] = [1, maxSpend]
      .filter((n, i, arr) => n > 0 && arr.indexOf(n) === i)
      .map((n) => ({
        key: `balm${n}`,
        label: `Bálsamo ${n}d6`,
        sub: `ação bônus · 36 m · ${balm}/${res.balm?.max ?? 0} dados`,
        title: `Ação bônus: uma criatura que você veja a 36 m recupera ${n}d6 PV e ganha ${n} PV temporário(s). Você pode gastar até ${Math.floor(druid / 2)} dados por vez.`,
        resId: 'balm',
        cost: n,
        turn: 'bonus' as const,
        roll: { count: n, die: 6, flat: 0, label: 'Bálsamo da Corte de Verão', kind: 'healTemp' as const, temp: n },
        toast: `Bálsamo da Corte de Verão: {n} PV e ${n} PV temporário(s) para a criatura.`,
      }));
    if (druid >= 10)
      actions.push({ key: 'hiddenPaths', label: 'Caminhos Ocultos', sub: `ação bônus · ${uses('hiddenPaths')}`, title: 'Ação bônus: teleporta até 18 m para um espaço que você veja. Ou, com uma ação, teleporta uma criatura voluntária que você toca até 9 m.', resId: 'hiddenPaths', turn: 'bonus', toast: 'Caminhos Ocultos: teleporte de até 18 m (ou 9 m para quem você tocar, com uma ação).' });
    if (druid >= 14)
      actions.push({ key: 'walkerDreams', label: 'Andarilho dos Sonhos', sub: `depois do descanso curto · ${uses('walkerDreams')}`, title: 'Ao terminar um descanso curto: conjura sonho, vidência ou círculo de teletransporte (até o local do último descanso longo) sem espaço nem componentes materiais.', resId: 'walkerDreams', toast: 'Andarilho dos Sonhos: sonho, vidência ou círculo de teletransporte, sem espaço.' });
    out.push({
      id: 'dreams',
      label: 'Círculo dos Sonhos',
      head: `Bálsamo da Corte de Verão: ${balm}/${res.balm?.max ?? 0} d6 · volta no descanso longo`,
      actions,
      notes: druid >= 6 ? ['Lar de Luar e Sombra: no descanso curto ou longo, uma esfera de 9 m dá +5 em Furtividade e Percepção ao grupo, e luz de chamas não aparece de fora.'] : [],
    });
  }

  // ---------- Guerreiro · Cavaleiro Rúnico ----------
  const fighter = levelIn(char, 'fighter');
  if (fighter >= 3 && subclassOf(char, 'fighter') === 'runeknight') {
    const dc = 8 + prof + mod('con');
    const die = fighter >= 18 ? 10 : fighter >= 10 ? 8 : 6;
    const giant = marks.includes('giantsMight');
    const actions: SubclassAction[] = [
      giant
        ? { key: 'giantEnd', label: 'Encerrar Poder do Gigante', sub: 'volta ao tamanho normal', title: 'Termina o Poder do Gigante.', markOff: 'giantsMight', toast: 'Poder do Gigante encerrado.' }
        : { key: 'giant', label: 'Poder do Gigante', sub: `ação bônus · 1 minuto · ${uses('giantsMight')}`, title: `Ação bônus, 1 minuto: você fica ${fighter >= 18 ? 'Grande ou Enorme (+1,5 m de alcance)' : 'Grande'} se houver espaço, tem vantagem em testes e salvaguardas de FOR e, 1× por turno, um ataque com arma ou desarmado causa +1d${die}.`, resId: 'giantsMight', turn: 'bonus', markOn: 'giantsMight', toast: `Poder do Gigante: vantagem em FOR e +1d${die} 1× por turno (no dano da arma), por 1 minuto.` },
    ];
    if (fighter >= 7)
      actions.push({ key: 'runicShield', label: 'Escudo Rúnico', sub: `reação · ${uses('runicShield')}`, title: 'Reação: quando uma criatura que você vê a 18 m é atingida, o atacante rola o ataque de novo e fica com o novo resultado.', resId: 'runicShield', turn: 'reaction', toast: 'Escudo Rúnico: o atacante rola o ataque de novo.' });
    const runes = char.choices?.['fighter.runes'] ?? [];
    for (const id of runes) {
      if (id === 'fire' || !RUNE_INVOKE[id]) continue;
      const rune = RUNES.find((r) => r.id === id)!;
      actions.push({ key: `rune-${id}`, label: `Invocar ${rune.label}`, sub: `${RUNE_TURN[id] === 'reaction' ? 'reação' : 'ação bônus'} · CD ${dc} · ${uses(`rune-${id}`)}`, title: RUNE_INVOKE[id], resId: `rune-${id}`, turn: RUNE_TURN[id], toast: `${rune.label}: ${RUNE_INVOKE[id].replace(/^(Reação|Ação bônus)[^:]*: /, '')}${id === 'stone' ? ` CD ${dc}.` : ''}` });
    }
    out.push({
      id: 'runeknight',
      label: 'Cavaleiro Rúnico',
      head: `CD das runas ${dc} · ${runes.length} runa(s)${giant ? ' · Poder do Gigante ativo' : ''}`,
      actions,
      notes: [
        ...(runes.length ? runes.map((id) => `${RUNES.find((r) => r.id === id)?.label}: ${RUNES.find((r) => r.id === id)?.desc.split(' Invocar')[0].replace('Sempre: ', '')}`) : ['Escolha as runas em Escolhas (aba Evoluir).']),
        ...(runes.includes('fire') ? ['Runa do Fogo: invoque no dano da arma, ao acertar.'] : []),
        ...(fighter >= 10 ? [`Grande Estatura: você cresceu 3d4 polegadas; o dano extra do Poder do Gigante é 1d${die}.`] : []),
        ...(fighter >= 15 ? ['Mestre das Runas: cada runa pode ser invocada 2× por descanso curto.'] : []),
      ],
    });
  }

  // ---------- Monge · Caminho do Kensei ----------
  const monk = levelIn(char, 'monk');
  if (monk >= 3 && subclassOf(char, 'monk') === 'kensei') {
    const ki = left('ki');
    const sharpen = Math.min(3, char.combat?.resources?.sharpenBlade ?? 0);
    const weapons = (char.choices?.['monk.kenseiWeapons'] ?? []).map((id) => getItem(id)?.name ?? id);
    const actions: SubclassAction[] = [
      marks.includes('agileParry')
        ? { key: 'parryOff', label: 'Aparar Ágil (+2 CA)', sub: 'ativo até o seu próximo turno', title: 'Toque para tirar.', markOff: 'agileParry', toast: 'Aparar Ágil encerrado.' }
        : { key: 'parry', label: 'Aparar Ágil', sub: '+2 CA', title: 'Se na ação Atacar você deu um golpe desarmado e segura uma arma kensei corpo a corpo: +2 de CA até o início do seu próximo turno.', markOn: 'agileParry', toast: 'Aparar Ágil: +2 de CA até o início do seu próximo turno.' },
      { key: 'shot', label: 'Tiro do Kensei', sub: 'ação bônus · +1d4 à distância', title: 'Ação bônus: até o fim do turno, seus ataques à distância com arma kensei causam +1d4 (já no dano da arma).', turn: 'bonus', markOn: 'kenseiShot', toast: 'Tiro do Kensei: +1d4 nos ataques à distância com arma kensei neste turno.', disabled: marks.includes('kenseiShot') },
    ];
    if (monk >= 11) {
      if (sharpen) actions.push({ key: 'sharpenOff', label: `Afiar a Lâmina +${sharpen}`, sub: 'encerrar', title: 'Termina o bônus (dura 1 minuto).', setRes: { id: 'sharpenBlade', value: 0 }, toast: 'Afiar a Lâmina encerrado.' });
      else
        for (const n of [1, 2, 3])
          actions.push({ key: `sharpen${n}`, label: `Afiar a Lâmina +${n}`, sub: `ação bônus · ${n} ki`, title: `Ação bônus: gaste ${n} ki; por 1 minuto, uma arma kensei sem bônus mágico ganha +${n} no ataque e no dano (já na ficha).`, resId: 'ki', cost: n, turn: 'bonus', setRes: { id: 'sharpenBlade', value: n }, toast: `Afiar a Lâmina: +${n} no ataque e no dano com a arma kensei por 1 minuto.`, disabled: ki < n });
    }
    out.push({
      id: 'kensei',
      label: 'Caminho do Kensei',
      head: `Armas kensei: ${weapons.length ? weapons.join(', ') : 'escolha em Escolhas'} · ${ki} ki`,
      actions,
      notes: [
        'Armas kensei contam como armas de monge: usam o dado de artes marciais e DES (já na ficha).',
        'Caminho do Pincel: proficiência com suprimentos de caligrafia ou de pintor.',
        ...(monk >= 6 ? ['Uno com a Lâmina: as armas kensei contam como mágicas. Golpe Hábil (1 ki, + dado de artes marciais) aparece no dano da arma.'] : []),
        ...(monk >= 17 ? ['Precisão Infalível: 1× por turno, se errar um ataque com arma de monge no seu turno, rola de novo.'] : []),
      ],
    });
  }

  // ---------- Paladino · Juramento de Conquista ----------
  const paladin = levelIn(char, 'paladin');
  if (paladin >= 3 && subclassOf(char, 'paladin') === 'conquest') {
    out.push({
      id: 'conquest',
      label: 'Juramento de Conquista',
      head: 'Canalizar Divindade e Conquistador Invencível ficam no painel do Paladino',
      actions: [],
      notes: [
        ...(paladin >= 7 ? [`Aura de Conquista (${paladin >= 18 ? 9 : 3} m): criatura amedrontada por você fica com deslocamento 0 ali e sofre ${Math.floor(paladin / 2)} de dano psíquico ao começar o turno nela.`] : []),
        ...(paladin >= 15 ? [`Repreensão Desdenhosa: quem te acerta com um ataque sofre ${Math.max(1, mod('cha'))} de dano psíquico (se você não estiver incapacitado).`] : []),
        ...(paladin >= 20 ? ['Conquistador Invencível: ao usar, a ficha já conta crítico em 19–20; você também tem resistência a todo dano e um ataque a mais na ação Atacar por 1 minuto.'] : []),
      ],
    });
  }

  // ---------- Patrulheiro · Perseguidor Sombrio ----------
  const ranger = levelIn(char, 'ranger');
  if (ranger >= 3 && subclassOf(char, 'ranger') === 'gloomstalker') {
    out.push({
      id: 'gloomstalker',
      label: 'Perseguidor Sombrio',
      head: `Iniciativa já soma SAB (${signed(mod('wis'))})`,
      actions: ranger >= 15 ? [{ key: 'shadowDodge', label: 'Esquiva Sombria', sub: 'reação', title: 'Reação: quando uma criatura te ataca sem vantagem, ela tem desvantagem nesse ataque.', turn: 'reaction', toast: 'Esquiva Sombria: o ataque contra você tem desvantagem.' }] : [],
      notes: [
        'Emboscada Temível: no seu 1º turno do combate, +3 m de deslocamento e, na ação Atacar, um ataque a mais com +1d8 (escolha no dano da arma).',
        'Visão Umbral: visão no escuro de 18 m (ou +9 m) e invisível para quem depende de visão no escuro para te ver no escuro.',
        'Magias do Perseguidor Sombrio: já nas suas magias, fora do limite.',
        ...(ranger >= 7 ? ['Mente de Ferro: proficiência em salvaguardas de SAB (ou INT, se já tinha), já na ficha.'] : []),
        ...(ranger >= 11 ? ['Rajada do Perseguidor: 1× por turno, ao errar um ataque com arma, faz outro ataque na mesma ação.'] : []),
      ],
    });
  }

  // ---------- Ladino · Espadachim ----------
  const rogue = levelIn(char, 'rogue');
  if (rogue >= 3 && subclassOf(char, 'rogue') === 'swashbuckler') {
    const actions: SubclassAction[] = [];
    if (rogue >= 9)
      actions.push({ key: 'panache', label: 'Panache', sub: 'ação · Persuasão × Intuição', title: 'Ação: teste de Persuasão contra Intuição de uma criatura que te ouça. Hostil: por 1 minuto ela tem desvantagem para atacar outros e não faz ataques de oportunidade contra outros. Não hostil: fica enfeitiçada por 1 minuto.', turn: 'action', toast: 'Panache: role Persuasão contra a Intuição da criatura (aba Ficha → Perícias).' });
    if (rogue >= 13)
      actions.push({ key: 'elegant', label: 'Manobra Elegante', sub: 'ação bônus', title: 'Ação bônus: vantagem no próximo teste de Acrobacia ou Atletismo neste turno.', turn: 'bonus', toast: 'Manobra Elegante: vantagem no próximo teste de Acrobacia ou Atletismo neste turno.' });
    if (rogue >= 17)
      actions.push({ key: 'duelist', label: 'Mestre Duelista', sub: `ao errar · ${uses('masterDuelist')}`, title: 'Ao errar um ataque, role de novo com vantagem.', resId: 'masterDuelist', toast: 'Mestre Duelista: role o ataque de novo, com vantagem.' });
    out.push({
      id: 'swashbuckler',
      label: 'Espadachim',
      head: `Iniciativa já soma CAR (${signed(mod('cha'))})`,
      actions,
      notes: [
        'Jogo de Pés Elegante: quem você ataca corpo a corpo no seu turno não pode te fazer ataque de oportunidade nesse turno.',
        'Audácia Arrojada: Ataque Furtivo sem vantagem se você está a 1,5 m do alvo, ninguém mais está a 1,5 m de você e você não tem desvantagem.',
      ],
    });
  }

  // ---------- Feiticeiro · Alma Divina ----------
  const sorc = levelIn(char, 'sorcerer');
  if (sorc >= 1 && subclassOf(char, 'sorcerer') === 'divinesoul') {
    const actions: SubclassAction[] = [
      { key: 'favored', label: 'Favorecido pelos Deuses', sub: `+2d4 · ${uses('favoredGods')}`, title: 'Ao falhar numa salvaguarda ou errar um ataque, some 2d4 ao resultado (pode virar sucesso).', resId: 'favoredGods', roll: { count: 2, die: 4, flat: 0, label: 'Favorecido pelos Deuses', kind: 'plain' }, toast: 'Favorecido pelos Deuses: +{n} na salvaguarda ou no ataque.' },
    ];
    if (sorc >= 6)
      actions.push({ key: 'empowered', label: 'Cura Fortalecida', sub: `1 ponto de feitiçaria · ${left('sorcery')} pontos`, title: 'Quando você ou um aliado a 1,5 m rola dados para curar, gaste 1 ponto de feitiçaria para rolar de novo quantos dados quiser (uma vez por cura, 1× por turno).', resId: 'sorcery', toast: 'Cura Fortalecida: role de novo os dados de cura que quiser.' });
    if (sorc >= 14)
      actions.push({ key: 'wings', label: 'Asas Sobrenaturais', sub: 'ação bônus · voo 9 m', title: 'Ação bônus: asas de anjo ou de demônio; deslocamento de voo de 9 m até você recolhê-las.', turn: 'bonus', toast: 'Asas Sobrenaturais: voo de 9 m até recolhê-las.' });
    if (sorc >= 18)
      actions.push({ key: 'unearthly', label: 'Recuperação Sobrenatural', sub: `ação bônus · +${Math.floor(d.maxHp / 2)} PV · ${uses('unearthlyRecovery')}`, title: 'Ação bônus, com menos da metade dos PV: recupera metade dos PV máximos.', resId: 'unearthlyRecovery', turn: 'bonus', heal: Math.floor(d.maxHp / 2), toast: `Recuperação Sobrenatural: +${Math.floor(d.maxHp / 2)} PV.`, disabled: char.hpCurrent >= d.maxHp / 2 });
    out.push({
      id: 'divinesoul',
      label: 'Alma Divina',
      head: 'A lista do clérigo entra nas magias que você pode aprender (aba Magias)',
      actions,
      notes: ['Magia Divina: a magia de afinidade (Escolhas) fica nas suas magias, fora do limite.'],
    });
  }

  // ---------- Bruxo · A Lâmina Maldita ----------
  const warlock = levelIn(char, 'warlock');
  if (warlock >= 1 && subclassOf(char, 'warlock') === 'hexblade') {
    const cursed = marks.includes('hexCurse');
    const regain = Math.max(1, warlock + mod('cha'));
    const actions: SubclassAction[] = cursed
      ? [
          { key: 'curseKill', label: 'Alvo amaldiçoado morreu', sub: warlock >= 14 ? `+${regain} PV · pode passar adiante` : `+${regain} PV`, title: `Você recupera ${regain} PV (nível de bruxo + CAR).${warlock >= 14 ? ' Mestre das Maldições: pode passar a maldição a outra criatura a 9 m (sem recuperar PV dessa vez).' : ''}`, heal: regain, markOff: warlock >= 14 ? undefined : 'hexCurse', toast: `Maldição da Lâmina: +${regain} PV.${warlock >= 14 ? ' Mestre das Maldições: a maldição pode passar a outra criatura a 9 m.' : ''}` },
          { key: 'curseEnd', label: 'Encerrar maldição', sub: 'fim', title: 'A maldição acaba (1 minuto, você caiu ou o alvo saiu).', markOff: 'hexCurse', toast: 'Maldição da Lâmina encerrada.' },
        ]
      : [{ key: 'curse', label: 'Maldição da Lâmina', sub: `ação bônus · 9 m · ${uses('hexCurse')}`, title: `Ação bônus, 1 minuto: amaldiçoa uma criatura a 9 m. Contra ela: +${prof} no dano, crítico em 19–20; se ela morrer, você recupera ${regain} PV.`, resId: 'hexCurse', turn: 'bonus', markOn: 'hexCurse', toast: `Maldição da Lâmina: +${prof} no dano e crítico em 19–20 contra o alvo (já no dano da arma).` }];
    if (warlock >= 6)
      actions.push({ key: 'specter', label: 'Espectro Amaldiçoado', sub: `ao matar humanoide · ${uses('accursedSpecter')}`, title: `Ao matar um humanoide, o espírito dele vira um espectro sob seu comando até o próximo descanso longo, com ${Math.floor(warlock / 2)} PV temporários e +${Math.max(0, mod('cha'))} nos ataques.`, resId: 'accursedSpecter', toast: `Espectro Amaldiçoado: o espectro age no seu turno, com ${Math.floor(warlock / 2)} PV temporários.` });
    if (warlock >= 10 && cursed)
      actions.push({ key: 'armorHexes', label: 'Armadura de Maldições', sub: 'reação · d6 ≥ 4 erra', title: 'Reação quando o alvo amaldiçoado te acerta: role 1d6; com 4 ou mais, o ataque erra.', turn: 'reaction', roll: { count: 1, die: 6, flat: 0, label: 'Armadura de Maldições', kind: 'plain' }, toast: 'Armadura de Maldições: {n} — com 4 ou mais, o ataque erra.' });
    out.push({
      id: 'hexblade',
      label: 'A Lâmina Maldita',
      head: `Guerreiro Maldito: a arma da mão principal ataca com CAR (${signed(mod('cha'))}) · lista expandida na aba Magias`,
      actions,
      notes: ['Proficiência com armadura média, escudos e armas marciais (já na ficha).'],
    });
  }

  // ---------- Mago · Cantor da Lâmina ----------
  const wizard = levelIn(char, 'wizard');
  if (wizard >= 2 && subclassOf(char, 'wizard') === 'bladesinging') {
    const on = marks.includes('bladesong');
    const intB = Math.max(1, mod('int'));
    const actions: SubclassAction[] = [
      on
        ? { key: 'songEnd', label: 'Encerrar Canção da Lâmina', sub: 'fim', title: 'A Canção acaba (1 minuto, incapacitado, armadura média/pesada, escudo ou arma com as duas mãos).', markOff: 'bladesong', toast: 'Canção da Lâmina encerrada.' }
        : { key: 'song', label: 'Canção da Lâmina', sub: `ação bônus · 1 minuto · ${uses('bladesong')}`, title: `Ação bônus, 1 minuto: +${intB} na CA, +3 m, vantagem em Acrobacia e +${intB} nas salvaguardas de CON para manter concentração. Sem armadura média ou pesada nem escudo.`, resId: 'bladesong', turn: 'bonus', markOn: 'bladesong', toast: `Canção da Lâmina: +${intB} na CA, +3 m e vantagem em Acrobacia (já na ficha); +${intB} nas salvaguardas de concentração.` },
    ];
    if (wizard >= 10 && on)
      actions.push({ key: 'songDefense', label: 'Canção de Defesa', sub: 'reação · gasta um espaço', title: 'Reação ao sofrer dano durante a Canção: gaste um espaço de magia e reduza o dano em 5 × o círculo do espaço.', turn: 'reaction', toast: 'Canção de Defesa: gaste o espaço na aba Magias; o dano cai 5 × o círculo.' });
    out.push({
      id: 'bladesinging',
      label: 'Cantor da Lâmina',
      head: on ? `Canção ativa: +${intB} CA, +3 m` : 'Canção da Lâmina pronta',
      actions,
      notes: [
        'Treino de Guerra e Canção: armadura leve, uma arma corpo a corpo de uma mão (Escolhas) e Atuação.',
        ...(wizard >= 6 ? ['Ataque Extra: 2 ataques na ação Atacar; um deles pode ser um truque.'] : []),
        ...(wizard >= 14 ? [`Canção da Vitória: +${intB} no dano corpo a corpo durante a Canção (já no dano da arma).`] : []),
      ],
    });
  }

  // ---------- Guerreiro · Samurai ----------
  if (fighter >= 3 && subclassOf(char, 'fighter') === 'samurai') {
    const temp = fighter >= 15 ? 15 : fighter >= 10 ? 10 : 5;
    const actions: SubclassAction[] = [
      { key: 'spirit', label: 'Espírito de Luta', sub: `ação bônus · ${temp} PV temp. · ${uses('fightingSpirit')}`, title: `Ação bônus: vantagem em todas as jogadas de ataque com arma neste turno e ${temp} PV temporários.`, resId: 'fightingSpirit', turn: 'bonus', temp, toast: `Espírito de Luta: vantagem nos ataques com arma neste turno e ${temp} PV temporários.` },
    ];
    if (fighter >= 18)
      actions.push({ key: 'strengthDeath', label: 'Força Antes da Morte', sub: `reação · ${uses('strengthDeath')}`, title: 'Reação ao cair a 0 PV sem morrer: você adia a queda e faz um turno extra na hora. Se ainda estiver a 0 PV no fim desse turno, cai inconsciente.', resId: 'strengthDeath', turn: 'reaction', toast: 'Força Antes da Morte: faça um turno extra agora; a 0 PV no fim dele, você cai.' });
    out.push({
      id: 'samurai',
      label: 'Samurai',
      head: `Espírito de Luta: ${left('fightingSpirit')}/3`,
      actions,
      notes: [
        'Proficiência do Samurai: História, Intuição, Atuação ou Persuasão (Escolhas).',
        ...(fighter >= 7 ? [`Cortesão Elegante: Persuasão soma SAB (${signed(Math.max(0, mod('wis')))}) e você é proficiente em salvaguardas de SAB (ou INT), já na ficha.`] : []),
        ...(fighter >= 10 ? ['Espírito Incansável: ao rolar iniciativa sem Espírito de Luta, a ficha devolve 1.'] : []),
        ...(fighter >= 15 ? ['Golpe Rápido: 1× por turno, troque a vantagem num ataque com arma por um ataque a mais contra a mesma criatura.'] : []),
      ],
    });
  }

  // ---------- Ladino · Inquisitivo, Mentor e Batedor ----------
  if (rogue >= 3 && subclassOf(char, 'rogue') === 'inquisitive') {
    const reading = marks.includes('insightful');
    const actions: SubclassAction[] = [
      reading
        ? { key: 'insightfulOff', label: 'Encerrar Luta Perspicaz', sub: 'fim', title: 'A leitura acaba (1 minuto ou outro alvo).', markOff: 'insightful', toast: 'Luta Perspicaz encerrada.' }
        : { key: 'insightful', label: 'Luta Perspicaz', sub: 'ação bônus · Intuição × Enganação', title: 'Ação bônus: Intuição contra Enganação de uma criatura que você vê (sem incapacitar). Venceu: por 1 minuto, Ataque Furtivo contra ela sem precisar de vantagem (mas não com desvantagem). Role Intuição em Ficha → Perícias e ligue se vencer.', turn: 'bonus', markOn: 'insightful', toast: `Luta Perspicaz: se você venceu a disputa, Ataque Furtivo sem vantagem contra o alvo por 1 minuto${rogue >= 17 ? ' (+3d6, Olho para Fraquezas, já no dano)' : ''}.` },
      { key: 'eyeDetail', label: 'Olho para Detalhes', sub: 'ação bônus', title: 'Ação bônus: teste de Percepção para achar uma criatura ou objeto escondido, ou de Investigação para descobrir pistas.', turn: 'bonus', toast: 'Olho para Detalhes: role Percepção ou Investigação (Ficha → Perícias).' },
    ];
    if (rogue >= 13)
      actions.push({ key: 'unerring', label: 'Olho Infalível', sub: `ação · ${uses('unerringEye')}`, title: 'Ação: percebe ilusões, metamorfos e criaturas disfarçadas por magia a 9 m por 1 minuto (sabe que estão ali, não o que são).', resId: 'unerringEye', turn: 'action', toast: 'Olho Infalível: você percebe ilusões e disfarces mágicos a 9 m por 1 minuto.' });
    out.push({
      id: 'inquisitive',
      label: 'Inquisitivo',
      head: reading ? 'Luta Perspicaz ativa: Furtivo sem vantagem contra o alvo' : 'Ouvido para Mentiras: Intuição nunca abaixo de 8 no d20',
      actions,
      notes: [
        'Ouvido para Mentiras: ao rolar Intuição, a ficha troca um d20 de 7 ou menos por 8.',
        ...(rogue >= 9 ? ['Olhar Firme: vantagem em Percepção e Investigação se você andou no máximo metade do deslocamento (a ficha aplica).'] : []),
        ...(rogue >= 17 ? ['Olho para Fraquezas: +3d6 no Ataque Furtivo contra o alvo da Luta Perspicaz (já no dano).'] : []),
      ],
    });
  }
  if (rogue >= 3 && subclassOf(char, 'rogue') === 'mastermind') {
    const actions: SubclassAction[] = [
      { key: 'help', label: 'Ajudar (Mestre das Táticas)', sub: 'ação bônus · até 9 m', title: 'Ajudar como ação bônus. Para ajudar num ataque, o alvo pode estar a até 9 m de você, se puder te ver ou ouvir.', turn: 'bonus', toast: 'Ajudar: o aliado tem vantagem no próximo teste ou ataque contra o alvo (até 9 m).' },
    ];
    if (rogue >= 13)
      actions.push({ key: 'misdirection', label: 'Desvio', sub: 'reação', title: 'Reação: quando alguém te ataca e uma criatura a 1,5 m de você te dá cobertura, o ataque passa para ela.', turn: 'reaction', toast: 'Desvio: o ataque vai para a criatura que te dava cobertura.' });
    out.push({
      id: 'mastermind',
      label: 'Mentor',
      head: 'Mestre das Táticas: Ajudar como ação bônus',
      actions,
      notes: [
        'Mestre da Intriga: kit de disfarce, kit de falsificação, um jogo e 2 idiomas (Escolhas); imita a fala de alguém que ouviu por 1 minuto.',
        ...(rogue >= 9 ? ['Manipulador Perspicaz: 1 minuto observando alguém revela se ele é melhor, pior ou igual a você em dois de: INT, SAB, CAR e níveis de classe.'] : []),
        ...(rogue >= 17 ? ['Alma Enganadora: pensamentos não podem ser lidos (Enganação × Intuição se tentarem) e magia não detecta suas mentiras.'] : []),
      ],
    });
  }
  if (rogue >= 3 && subclassOf(char, 'rogue') === 'scout') {
    out.push({
      id: 'scout',
      label: 'Batedor',
      head: 'Natureza e Sobrevivência com proficiência dobrada (já na ficha)',
      actions: [{ key: 'skirmisher', label: 'Escaramuçador', sub: 'reação · metade do deslocamento', title: 'Reação: quando um inimigo termina o turno a 1,5 m de você, ande até metade do deslocamento sem provocar ataques de oportunidade.', turn: 'reaction', toast: 'Escaramuçador: ande até metade do deslocamento sem ataques de oportunidade.' }],
      notes: [
        ...(rogue >= 9 ? ['Mobilidade Superior: +3 m de deslocamento (já na ficha).'] : []),
        ...(rogue >= 13 ? ['Mestre da Emboscada: vantagem na iniciativa (a ficha aplica); na 1ª rodada, aliados têm vantagem contra a primeira criatura que você acertar.'] : []),
        ...(rogue >= 17 ? ['Golpe Súbito: na ação Atacar, um ataque a mais como ação bônus; o Ataque Furtivo pode valer 2× no turno, em alvos diferentes.'] : []),
      ],
    });
  }

  // ---------- Ladino · Dead Eye (homebrew) ----------
  if (rogue >= 3 && subclassOf(char, 'rogue') === 'deadeye') {
    const observing = marks.includes('deadEyeTarget');
    const dex = Math.max(0, mod('dex'));
    const actions: SubclassAction[] = observing
      ? [{ key: 'deadEyeEnd', label: 'Encerrar observação', sub: 'fim', title: 'A observação acaba: você ficou incapacitado, perdeu a concentração, quis outro alvo ou o alvo ficou 2 turnos fora da sua visão.', markOff: 'deadEyeTarget', toast: 'Mirar encerrado: sem Alvo Observado.' }]
      : [
          {
            key: 'deadEyeAim',
            label: 'Mirar',
            sub: `ação · concentração · ${uses('deadEyeAim')}`,
            title: `Ação: escolha uma criatura que você veja ao alcance da arma à distância em mãos. Ela vira o Alvo Observado (um por vez, com concentração, como uma magia). Contra ela: +${dex} de DES a mais no dano à distância, seus ataques ignoram meia cobertura e, 1× por turno, um 1 no dado de ataque ou de dano pode ser rolado de novo.`,
            resId: 'deadEyeAim',
            turn: 'action',
            markOn: 'deadEyeTarget',
            toast: `Mirar: Alvo Observado. +${dex} no dano à distância contra ele (já no dano da arma), ignora meia cobertura e rola de novo um 1 por turno. Conta como concentração.`,
            disabled: !canConcentrate(char),
          },
        ];
    actions.push({ key: 'deadEyeSearch', label: 'Procurar', sub: 'ação bônus', title: 'Atirador Especializado: você pode usar a ação Procurar como ação bônus.', turn: 'bonus', toast: 'Procurar como ação bônus: role Percepção ou Investigação (aba Ficha → Perícias).' });
    out.push({
      id: 'deadeye',
      label: 'Dead Eye',
      head: observing ? `Alvo Observado · +${dex} no dano à distância · concentração` : 'Proficiente com todas as armas à distância · alcance +⅓ (já na ficha)',
      actions,
      notes: [
        'Atirador Especializado: proficiência com todas as armas à distância; alcance normal e máximo delas aumentam em um terço (já nos ataques).',
        'Mirar: contra o Alvo Observado, seus ataques ignoram meia cobertura e, 1× por turno, um 1 no dado de ataque ou de dano pode ser rolado de novo (fica com o novo resultado).',
        'A observação acaba se você ficar incapacitado, perder a concentração, escolher outro alvo ou o alvo ficar 2 turnos fora da sua visão.',
      ],
    });
  }

  // ---------- Feiticeiro · Feitiçaria da Tempestade ----------
  if (sorc >= 1 && subclassOf(char, 'sorcerer') === 'storm') {
    const half = Math.floor(sorc / 2);
    const actions: SubclassAction[] = [
      { key: 'tempest', label: 'Magia Tempestuosa', sub: 'ação bônus · voa 3 m', title: 'Logo antes ou depois de conjurar uma magia de 1º círculo ou maior: ação bônus para voar até 3 m sem provocar ataques de oportunidade.', turn: 'bonus', toast: 'Magia Tempestuosa: voe até 3 m sem ataques de oportunidade.' },
    ];
    if (sorc >= 6)
      actions.push({ key: 'heart', label: 'Coração da Tempestade', sub: `${half} elétrico ou trovejante · 3 m`, title: `Ao conjurar uma magia de 1º círculo ou maior que cause dano elétrico ou trovejante: criaturas à sua escolha a 3 m sofrem ${half} de dano elétrico ou trovejante.`, toast: `Coração da Tempestade: ${half} de dano elétrico ou trovejante nas criaturas escolhidas a 3 m.` });
    if (sorc >= 14)
      actions.push({ key: 'fury', label: 'Fúria da Tempestade', sub: `reação · ${sorc} elétrico`, title: `Reação ao ser atingido corpo a corpo: o atacante sofre ${sorc} de dano elétrico e faz salvaguarda de FOR (CD ${d.spellProfiles?.sorcerer?.dc ?? 8 + prof + mod('cha')}) ou é empurrado 6 m.`, turn: 'reaction', toast: `Fúria da Tempestade: ${sorc} de dano elétrico; salvaguarda de FOR CD ${d.spellProfiles?.sorcerer?.dc ?? 8 + prof + mod('cha')} ou empurrado 6 m.` });
    if (sorc >= 18)
      actions.push({ key: 'windSoul', label: 'Alma do Vento', sub: `ação · 1 hora · ${uses('windSoul')}`, title: `Ação: seu voo cai para 9 m e até ${3 + Math.max(0, mod('cha'))} criaturas a 9 m ganham voo de 9 m por 1 hora.`, resId: 'windSoul', turn: 'action', toast: `Alma do Vento: até ${3 + Math.max(0, mod('cha'))} criaturas voam 9 m por 1 hora.` });
    out.push({
      id: 'storm',
      label: 'Feitiçaria da Tempestade',
      head: sorc >= 18 ? 'Imune a elétrico e trovejante · voo de 18 m' : sorc >= 6 ? 'Resistência a elétrico e trovejante (já na ficha)' : 'Voz do Vento: fala Primordial',
      actions,
      notes: [
        'Voz do Vento: fala Primordial (e os dialetos Aquan, Auran, Ignan e Terran).',
        ...(sorc >= 6 ? ['Guia da Tempestade: ação para parar a chuva a 6 m, ou ação bônus para mudar a direção do vento a 30 m.'] : []),
      ],
    });
  }

  // ---------- Mago · Magia de Guerra ----------
  if (wizard >= 2 && subclassOf(char, 'wizard') === 'warmagic') {
    const half = Math.floor(wizard / 2);
    const surge = left('powerSurge');
    const actions: SubclassAction[] = [
      { key: 'deflection', label: 'Deflexão Arcana', sub: 'reação · +2 CA ou +4 salvaguarda', title: `Reação ao ser atingido ou falhar numa salvaguarda: +2 de CA contra esse ataque ou +4 nessa salvaguarda. Até o fim do seu próximo turno, só truques.${wizard >= 14 ? ` Manto Defletor: até 3 criaturas a 18 m sofrem ${half} de dano de energia.` : ''}`, turn: 'reaction', toast: `Deflexão Arcana: +2 de CA contra o ataque ou +4 na salvaguarda; só truques até o fim do seu próximo turno.${wizard >= 14 ? ` Manto Defletor: ${half} de energia em até 3 criaturas a 18 m.` : ''}` },
    ];
    if (wizard >= 6) {
      actions.push({ key: 'surge', label: 'Surto de Poder', sub: `+${half} energia · ${surge}/${res.powerSurge?.max ?? 0}`, title: `Ao causar dano com uma magia de mago, gaste um surto: +${half} de dano de energia num alvo, 1× por turno.`, resId: 'powerSurge', toast: `Surto de Poder: +${half} de dano de energia.` });
      actions.push({ key: 'surgeGain', label: 'Ganhar surto', sub: 'dissipar magia ou contramágica', title: 'Ao terminar uma magia com dissipar magia ou contramágica, você ganha um surto (até o máximo).', setRes: { id: 'powerSurge', value: Math.min(res.powerSurge?.max ?? 1, surge + 1) }, toast: 'Surto de Poder: +1 surto.', disabled: surge >= (res.powerSurge?.max ?? 1) });
    }
    out.push({
      id: 'warmagic',
      label: 'Magia de Guerra',
      head: `Astúcia Tática: iniciativa soma INT (${signed(mod('int'))})`,
      actions,
      notes: [
        ...(wizard >= 6 ? ['Surto de Poder: o descanso longo deixa 1 surto; um descanso curto sem nenhum também dá 1.'] : []),
        ...(wizard >= 10 ? ['Magia Durável: concentrando, +2 de CA e +2 em todas as salvaguardas (a ficha aplica quando a concentração está ligada).'] : []),
      ],
    });
  }

  // ---------- Paladino · Juramento dos Vigilantes ----------
  if (paladin >= 3 && subclassOf(char, 'paladin') === 'watchers') {
    out.push({
      id: 'watchers',
      label: 'Juramento dos Vigilantes',
      head: 'Canalizar Divindade e Baluarte Mortal ficam no painel do Paladino',
      actions: paladin >= 15 ? [{ key: 'rebuke', label: 'Repreensão Vigilante', sub: `reação · 2d8${signed(mod('cha'))} energia`, title: 'Reação: quando você ou uma criatura a 9 m passa numa salvaguarda de INT, SAB ou CAR, quem a forçou sofre 2d8 + CAR de dano de energia.', turn: 'reaction', roll: { count: 2, die: 8, flat: mod('cha'), label: 'Repreensão Vigilante', kind: 'plain' }, toast: 'Repreensão Vigilante: {n} de dano de energia em quem forçou a salvaguarda.' }] : [],
      notes: [
        ...(paladin >= 7 ? [`Aura da Sentinela (${paladin >= 18 ? 9 : 3} m): você e os aliados na aura somam +${prof} na iniciativa (o seu já está na ficha).`] : []),
      ],
    });
  }

  // ================= Xanathar: as 13 restantes =================
  const choice = (key: string) => char.choices?.[key] ?? [];
  const isRaging = marks.includes('rage');

  // ---------- Bárbaro · Guardião Ancestral ----------
  if (barb >= 3 && subclassOf(char, 'barbarian') === 'ancestral') {
    const actions: SubclassAction[] = [];
    if (barb >= 6) {
      const n = barb >= 14 ? 4 : barb >= 10 ? 3 : 2;
      actions.push({ key: 'spiritShield', label: 'Escudo Espiritual', sub: `reação · −${n}d6 de dano`, title: `Em Fúria, reação quando um aliado que você vê a 9 m sofre dano: reduz o dano em ${n}d6.${barb >= 14 ? ' Ancestrais Vingativos: o atacante sofre de energia o mesmo tanto que foi reduzido.' : ''}`, turn: 'reaction', roll: { count: n, die: 6, flat: 0, label: 'Escudo Espiritual', kind: 'plain' }, toast: `Escudo Espiritual: o aliado sofre {n} a menos de dano.${barb >= 14 ? ' Ancestrais Vingativos: o atacante leva {n} de energia.' : ''}`, disabled: !isRaging });
    }
    if (barb >= 10)
      actions.push({ key: 'consult', label: 'Consultar os Espíritos', sub: `augúrio ou clarividência · ${uses('consultSpirits')}`, title: 'Conjura augúrio ou clarividência sem espaço nem componentes materiais. Na clarividência, o sensor é um espírito ancestral invisível.', resId: 'consultSpirits', toast: 'Consultar os Espíritos: augúrio ou clarividência, sem espaço (SAB é o atributo).' });
    out.push({
      id: 'ancestral',
      label: 'Caminho do Guardião Ancestral',
      head: isRaging ? 'Em Fúria: os ancestrais protegem seus aliados' : 'Os poderes valem enquanto você está em Fúria',
      actions,
      notes: [
        'Protetores Ancestrais: em Fúria, o 1º alvo que você acerta no seu turno tem desvantagem em ataques contra outros que não você, e quem ele acertar (fora você) tem resistência ao dano, até o início do seu próximo turno.',
      ],
    });
  }

  // ---------- Bárbaro · Arauto da Tempestade ----------
  if (barb >= 3 && subclassOf(char, 'barbarian') === 'stormherald') {
    const aura = choice('barbarian.stormAura')[0];
    const flat = barb >= 20 ? 6 : barb >= 15 ? 5 : barb >= 10 ? 4 : barb >= 5 ? 3 : 2;
    const seaDice = barb >= 20 ? 4 : barb >= 15 ? 3 : barb >= 10 ? 2 : 1;
    const dc = 8 + prof + mod('con');
    const actions: SubclassAction[] = [];
    const sub = isRaging ? 'ação bônus · 3 m' : 'só em Fúria';
    if (aura === 'desert') actions.push({ key: 'auraDesert', label: 'Aura do Deserto', sub: `${sub} · ${flat} fogo`, title: `Ao entrar em Fúria (e com ação bônus nos turnos seguintes): cada criatura à sua escolha a 3 m sofre ${flat} de fogo.`, turn: 'bonus', toast: `Aura do Deserto: ${flat} de fogo em cada criatura à sua escolha a 3 m.`, disabled: !isRaging });
    if (aura === 'sea') actions.push({ key: 'auraSea', label: 'Aura do Mar', sub: `${sub} · ${seaDice}d6 elétrico`, title: `Ao entrar em Fúria (e com ação bônus nos turnos seguintes): uma criatura a 3 m faz salvaguarda de DES CD ${dc}; sofre ${seaDice}d6 elétrico, ou metade se passar.`, turn: 'bonus', roll: { count: seaDice, die: 6, flat: 0, label: 'Aura do Mar', kind: 'plain' }, toast: `Aura do Mar: {n} elétrico (salvaguarda de DES CD ${dc}, metade se passar).`, disabled: !isRaging });
    if (aura === 'tundra') actions.push({ key: 'auraTundra', label: 'Aura da Tundra', sub: `${sub} · ${flat} PV temp.`, title: `Ao entrar em Fúria (e com ação bônus nos turnos seguintes): você e cada criatura à sua escolha a 3 m ganham ${flat} PV temporários.`, turn: 'bonus', temp: flat, toast: `Aura da Tundra: ${flat} PV temporários para você (já aplicados) e para cada aliado à sua escolha a 3 m.`, disabled: !isRaging });
    const notes: Record<string, string[]> = {
      desert: ['Alma da Tempestade: resistência a fogo (já na ficha); você não sente calor extremo e pode acender objetos inflamáveis com o toque.', 'Tempestade Protetora: aliados na aura têm resistência a fogo.', `Tempestade Furiosa: reação quando alguém na aura te acerta — salvaguarda de DES CD ${dc} ou sofre ${Math.floor(barb / 2)} de fogo.`],
      sea: ['Alma da Tempestade: resistência a elétrico (já na ficha); você respira debaixo d’água e nada 9 m.', 'Tempestade Protetora: aliados na aura têm resistência a elétrico.', `Tempestade Furiosa: reação quando você acerta alguém na aura — salvaguarda de FOR CD ${dc} ou cai.`],
      tundra: ['Alma da Tempestade: resistência a frio (já na ficha); você não sente frio extremo e pode congelar 1,5 m de água com o toque.', 'Tempestade Protetora: aliados na aura têm resistência a frio.', `Tempestade Furiosa: quando a aura ativa, uma criatura na aura faz salvaguarda de FOR CD ${dc} ou fica com deslocamento 0 até o início do seu próximo turno.`],
    };
    const lvNotes = aura ? notes[aura].filter((_, i) => barb >= [6, 10, 14][i]) : [];
    out.push({
      id: 'stormherald',
      label: 'Caminho do Arauto da Tempestade',
      head: aura ? `Aura de 3 m enquanto em Fúria · CD ${dc}` : 'Escolha o ambiente da aura na aba Evoluir',
      actions,
      notes: lvNotes,
    });
  }

  // ---------- Clérigo · Domínio da Sepultura ----------
  if (cleric >= 1 && subclassOf(char, 'cleric') === 'grave') {
    const actions: SubclassAction[] = [
      { key: 'eyesGrave', label: 'Olhos da Sepultura', sub: `ação · 18 m · ${uses('eyesGrave')}`, title: 'Ação: até o fim do seu próximo turno, você sabe onde está cada morto-vivo a 18 m que não esteja atrás de cobertura total nem protegido de adivinhação.', resId: 'eyesGrave', turn: 'action', toast: 'Olhos da Sepultura: você sente os mortos-vivos a 18 m até o fim do seu próximo turno.' },
    ];
    if (cleric >= 6)
      actions.push({ key: 'sentinel', label: 'Sentinela à Porta da Morte', sub: `reação · ${uses('sentinelDoor')}`, title: 'Reação: quando você ou uma criatura que você vê a 9 m sofre um crítico, ele vira acerto normal (e qualquer efeito do crítico é cancelado).', resId: 'sentinelDoor', turn: 'reaction', toast: 'Sentinela à Porta da Morte: o crítico vira acerto normal.' });
    out.push({
      id: 'grave',
      label: 'Domínio da Sepultura',
      head: 'Magias de domínio sempre preparadas · Canalizar no painel do Clérigo',
      actions,
      notes: [
        'Círculo da Mortalidade: ao curar com magia uma criatura que está a 0 PV, os dados de cura dão o máximo. Você conhece poupar os moribundos (anote na aba Magias), com alcance de 9 m e como ação bônus.',
        ...(cleric >= 8 ? ['Conjuração Potente: + SAB no dano dos seus truques de clérigo (já na rolagem).'] : []),
        ...(cleric >= 17 ? ['Guardião das Almas: quando um inimigo morre a 18 m, você ou um aliado a 18 m recupera PV iguais aos dados de vida do inimigo (1× por rodada, sem estar incapacitado).'] : []),
      ],
    });
  }

  // ---------- Druida · Círculo do Pastor ----------
  if (druid >= 2 && subclassOf(char, 'druid') === 'shepherd') {
    const totem = (key: string, label: string, title: string, extra: Partial<SubclassAction> = {}): SubclassAction => ({ key, label, sub: `ação bônus · 1 minuto · ${uses('spiritTotem')}`, title, resId: 'spiritTotem', turn: 'bonus', toast: title, ...extra });
    const bearTemp = 5 + druid;
    const actions: SubclassAction[] = [
      totem('bear', 'Espírito do Urso', `Totem do Urso (aura de 9 m, 1 minuto): cada aliado na aura, você incluso, ganha ${bearTemp} PV temporários e vantagem em testes e salvaguardas de FOR.`, { temp: bearTemp, toast: `Espírito do Urso: ${bearTemp} PV temporários (já aplicados em você) e vantagem em FOR para os aliados na aura de 9 m.` }),
      totem('hawk', 'Espírito do Falcão', 'Totem do Falcão (aura de 9 m, 1 minuto): com a sua reação, dá vantagem num ataque de um aliado na aura; aliados na aura têm vantagem em Percepção (Sabedoria).'),
      totem('unicorn', 'Espírito do Unicórnio', `Totem do Unicórnio (aura de 9 m, 1 minuto): aliados têm vantagem para detectar criaturas na aura; quando você cura alguém com magia de espaço, cada criatura à sua escolha na aura recupera ${druid} PV.`),
    ];
    if (druid >= 14)
      actions.push({ key: 'faithful', label: 'Invocações Fiéis', sub: `ao cair a 0 PV · ${uses('faithfulSummons')}`, title: 'Ao cair a 0 PV ou ficar incapacitado contra a vontade: conjura conjurar animais no 9º círculo (quatro feras de ND 2 ou menos) que te protegem por 1 hora, sem concentração.', resId: 'faithfulSummons', toast: 'Invocações Fiéis: quatro feras de ND 2 aparecem para te proteger por 1 hora.' });
    out.push({
      id: 'shepherd',
      label: 'Círculo do Pastor',
      head: 'Mover o totem: ação bônus, até 18 m',
      actions,
      notes: [
        'Fala dos Bosques: você fala Silvestre (já na ficha) e entende e é entendido por feras.',
        ...(druid >= 6 ? ['Invocador Poderoso: feras e fadas que você invoca ganham +2 PV por dado de vida e os ataques naturais delas contam como mágicos.'] : []),
        ...(druid >= 10 ? [`Espírito Guardião: feras e fadas suas que terminam o turno na aura do totem recuperam ${Math.floor(druid / 2)} PV.`] : []),
      ],
    });
  }

  // ---------- Guerreiro · Arqueiro Arcano ----------
  if (fighter >= 3 && subclassOf(char, 'fighter') === 'arcanearcher') {
    const dc = 8 + prof + mod('int');
    const big = fighter >= 18 ? 4 : 2;
    const small = fighter >= 18 ? 2 : 1;
    const SHOT_ROLL: Record<string, { count: number; type: string } | null> = {
      banishing: fighter >= 18 ? { count: 2, type: 'energia' } : null,
      beguiling: { count: big, type: 'psíquico' },
      bursting: { count: big, type: 'energia (alvo e quem está a 3 m)' },
      enfeebling: { count: big, type: 'necrótico' },
      grasping: { count: big, type: 'veneno' },
      piercing: { count: small, type: 'perfurante extra (salvaguarda de DES, metade se passar)' },
      seeking: { count: small, type: 'energia extra (salvaguarda de DES, metade se passar)' },
      shadow: { count: big, type: 'psíquico' },
    };
    const actions: SubclassAction[] = choice('fighter.arcaneShot').map((id) => {
      const opt = ARCANE_SHOTS.find((o) => o.id === id);
      const r = SHOT_ROLL[id];
      return {
        key: `shot-${id}`,
        label: opt?.label ?? id,
        sub: `${r ? `+${r.count}d6 · ` : ''}CD ${dc} · ${uses('arcaneShot')}`,
        title: `${opt?.desc ?? ''} CD ${dc}.`,
        resId: 'arcaneShot',
        roll: r ? { count: r.count, die: 6, flat: 0, label: opt?.label ?? 'Tiro Arcano', kind: 'plain' as const } : undefined,
        toast: `${opt?.label ?? 'Tiro Arcano'}${r ? `: +{n} ${r.type}` : ''} — CD ${dc}.`,
      };
    });
    if (fighter >= 7)
      actions.push({ key: 'curving', label: 'Tiro Curvo', sub: 'ação bônus · flecha mágica errada', title: 'Ação bônus: quando um ataque com flecha mágica erra, você a desvia para outro alvo a 18 m do primeiro e rola o ataque de novo.', turn: 'bonus', toast: 'Tiro Curvo: role o ataque de novo contra outro alvo a 18 m do primeiro.' });
    out.push({
      id: 'arcanearcher',
      label: 'Arqueiro Arcano',
      head: `Tiro Arcano: 1 por turno, ao acertar com arco · ${uses('arcaneShot')}`,
      actions,
      notes: [
        ...(actions.length ? [] : ['Escolha suas opções de Tiro Arcano na aba Evoluir.']),
        ...(fighter >= 7 ? ['Flecha Mágica: as flechas que você dispara com arco contam como mágicas.'] : []),
        ...(fighter >= 15 ? ['Tiro Sempre Pronto: se rolar iniciativa sem nenhum Tiro Arcano, recupera 1.'] : []),
      ],
    });
  }

  // ---------- Guerreiro · Cavaleiro ----------
  if (fighter >= 3 && subclassOf(char, 'fighter') === 'cavalier') {
    const actions: SubclassAction[] = [
      { key: 'unwavering', label: 'Marca Inabalável', sub: `ação bônus · +${Math.floor(fighter / 2)} dano · ${uses('unwaveringMark')}`, title: `Quando uma criatura marcada causa dano a alguém que não é você: no seu turno seguinte, com ação bônus, faça um ataque corpo a corpo com vantagem contra ela; se acertar, +${Math.floor(fighter / 2)} de dano.`, resId: 'unwaveringMark', turn: 'bonus', toast: `Marca Inabalável: ataque com vantagem; se acertar, some +${Math.floor(fighter / 2)} ao dano.` },
    ];
    if (fighter >= 7)
      actions.push({ key: 'warding', label: 'Manobra Protetora', sub: `reação · +1d8 CA · ${uses('wardingManeuver')}`, title: 'Reação quando você ou uma criatura a 1,5 m é atingida: role 1d8 e some à CA contra o ataque; se ainda acertar, o alvo tem resistência ao dano dele.', resId: 'wardingManeuver', turn: 'reaction', roll: { count: 1, die: 8, flat: 0, label: 'Manobra Protetora', kind: 'plain' }, toast: 'Manobra Protetora: +{n} na CA contra este ataque; se ainda acertar, resistência ao dano.' });
    out.push({
      id: 'cavalier',
      label: 'Cavaleiro',
      head: 'Marque quem você acerta corpo a corpo',
      actions,
      notes: [
        'Marca Inabalável: quem você acerta corpo a corpo fica marcado até o fim do seu próximo turno — desvantagem em ataques que não sejam contra você enquanto estiver a 1,5 m de você.',
        'Nascido para a Sela: vantagem para não cair da montaria; cair até 3 m dela, você cai de pé; montar ou desmontar custa só 1,5 m.',
        ...(fighter >= 10 ? ['Segurar a Linha: criaturas provocam ataque de oportunidade ao se mover 1,5 m ou mais dentro do seu alcance; acertar zera o deslocamento delas no turno.'] : []),
        ...(fighter >= 15 ? ['Investida Feroz: andou 3 m em linha reta antes de acertar? Salvaguarda de FOR ou o alvo cai (1× por turno).'] : []),
        ...(fighter >= 18 ? ['Defensor Vigilante: uma reação extra por rodada, só para ataques de oportunidade (não no seu turno).'] : []),
      ],
    });
  }

  // ---------- Monge · Mestre Bêbado e Alma Solar ----------
  const kiLeft = left('ki');
  const kiDc = 8 + prof + mod('wis');
  if (monk >= 3 && subclassOf(char, 'monk') === 'drunken') {
    const actions: SubclassAction[] = [];
    if (monk >= 6)
      actions.push({ key: 'redirect', label: 'Redirecionar Ataque', sub: 'reação · 1 ki', title: 'Gingado Embriagado: quando um ataque corpo a corpo te erra, gaste 1 ki e use a reação para que o atacante acerte outra criatura que você escolher a 1,5 m dele (não ele mesmo).', resId: 'ki', cost: 1, turn: 'reaction', toast: 'Redirecionar Ataque: o atacante acerta outra criatura a 1,5 m dele.' });
    if (monk >= 11)
      actions.push({ key: 'drunkLuck', label: 'Sorte do Bêbado', sub: '2 ki', title: 'Ao fazer um teste, ataque ou salvaguarda com desvantagem: gaste 2 ki para anular a desvantagem.', resId: 'ki', cost: 2, toast: 'Sorte do Bêbado: role sem desvantagem.' });
    out.push({
      id: 'drunken',
      label: 'Caminho do Mestre Bêbado',
      head: `Ki: ${kiLeft}/${res.ki?.max ?? 0}`,
      actions,
      notes: [
        'Proficiência em Atuação (já na ficha) e suprimentos de cervejeiro.',
        'Técnica Bêbada: ao usar Rajada de Golpes, você ganha Desengajar e +3 m de deslocamento até o fim do turno.',
        ...(monk >= 6 ? ['Gingado Embriagado: levantar-se do chão custa só 1,5 m.'] : []),
        ...(monk >= 17 ? ['Frenesi Embriagado: na Rajada de Golpes, até 3 ataques extras (5 no total), cada um contra uma criatura diferente.'] : []),
      ],
    });
  }
  if (monk >= 3 && subclassOf(char, 'monk') === 'sunsoul') {
    const md = monk >= 17 ? 10 : monk >= 11 ? 8 : monk >= 5 ? 6 : 4;
    const dex = mod('dex');
    const actions: SubclassAction[] = [
      { key: 'sunBolt', label: 'Raio de Sol Radiante', sub: `ação · ${signed(dex + prof)} · 1d${md}${signed(dex)} radiante`, title: `Ataque à distância (9 m) no lugar de um ataque da ação Atacar: d20 ${signed(dex + prof)}, 1d${md} ${signed(dex)} de dano radiante. Depois da ação Atacar, pode gastar 1 ki para fazer 2 como ação bônus.`, roll: { count: 1, die: md, flat: dex, label: 'Raio de Sol Radiante', kind: 'plain' }, toast: `Raio de Sol Radiante: {n} radiante (se o ataque ${signed(dex + prof)} acertar).` },
    ];
    if (monk >= 6)
      actions.push({ key: 'arc', label: 'Golpe do Arco Abrasador', sub: `ação bônus · 2 ki · 3d6 fogo · CD ${kiDc}`, title: `Depois da ação Atacar, gaste 2 ki: mãos flamejantes (cone de 4,5 m, 3d6 de fogo, salvaguarda de DES CD ${kiDc} para metade). Cada ki a mais sobe um círculo (+1d6).`, resId: 'ki', cost: 2, turn: 'bonus', roll: { count: 3, die: 6, flat: 0, label: 'Golpe do Arco Abrasador', kind: 'plain' }, toast: `Golpe do Arco Abrasador: {n} de fogo no cone de 4,5 m (DES CD ${kiDc}, metade se passar).` });
    if (monk >= 11) {
      actions.push({ key: 'burst', label: 'Explosão Solar 2d6', sub: `ação · 45 m · CD ${kiDc}`, title: `Ação: esfera de 6 m a até 45 m; cada criatura nela faz salvaguarda de CON CD ${kiDc} ou sofre 2d6 radiante. Cada ki gasto (até 3) soma +2d6.`, turn: 'action', roll: { count: 2, die: 6, flat: 0, label: 'Explosão Solar Abrasadora', kind: 'plain' }, toast: `Explosão Solar: {n} radiante na esfera de 6 m (CON CD ${kiDc}, nada se passar).` });
      actions.push({ key: 'burst3', label: 'Explosão Solar 8d6', sub: `ação · 3 ki · CD ${kiDc}`, title: `A Explosão Solar com 3 ki: 8d6 radiante (CON CD ${kiDc}).`, resId: 'ki', cost: 3, turn: 'action', roll: { count: 8, die: 6, flat: 0, label: 'Explosão Solar Abrasadora', kind: 'plain' }, toast: `Explosão Solar: {n} radiante na esfera de 6 m (CON CD ${kiDc}, nada se passar).` });
    }
    out.push({
      id: 'sunsoul',
      label: 'Caminho da Alma Solar',
      head: `Ki: ${kiLeft}/${res.ki?.max ?? 0} · CD ${kiDc}`,
      actions,
      notes: [
        ...(monk >= 17 ? [`Escudo Solar: ação bônus para acender (luz de 9 m); quem te acerta corpo a corpo leva ${5 + mod('wis')} radiante com a sua reação. Apaga com outra ação bônus.`] : []),
      ],
    });
  }

  // ---------- Paladino · Juramento da Redenção ----------
  if (paladin >= 3 && subclassOf(char, 'paladin') === 'redemption') {
    const half = Math.floor(paladin / 2);
    out.push({
      id: 'redemption',
      label: 'Juramento da Redenção',
      head: 'Canalizar Divindade e Emissário da Redenção ficam no painel do Paladino',
      actions:
        paladin >= 15
          ? [{ key: 'protSpirit', label: 'Espírito Protetor', sub: `fim do turno · 1d6+${half}`, title: `No fim de cada turno seu, se estiver abaixo da metade dos PV e não incapacitado, recupera 1d6 + ${half} PV.`, roll: { count: 1, die: 6, flat: half, label: 'Espírito Protetor', kind: 'heal' }, toast: 'Espírito Protetor: {n} PV.' }]
          : [],
      notes: [
        ...(paladin >= 7 ? [`Aura do Guardião (${paladin >= 18 ? 9 : 3} m): reação quando uma criatura na aura sofre dano — o dano passa para você (sem resistência nem redução).`] : []),
      ],
    });
  }

  // ---------- Patrulheiro · Andarilho do Horizonte ----------
  if (ranger >= 3 && subclassOf(char, 'ranger') === 'horizonwalker') {
    const n = ranger >= 11 ? 2 : 1;
    const marked = marks.includes('planarWarrior');
    const actions: SubclassAction[] = [
      marked
        ? { key: 'planarOff', label: 'Guerreiro Planar (marcado)', sub: 'toque para desmarcar', title: 'O próximo acerto neste turno já soma o dano de energia. Toque para desmarcar.', markOff: 'planarWarrior', toast: 'Guerreiro Planar desmarcado.' }
        : { key: 'planar', label: 'Guerreiro Planar', sub: `ação bônus · +${n}d8 energia`, title: `Ação bônus: escolha uma criatura a 9 m. No próximo acerto contra ela neste turno, todo o dano vira energia e soma +${n}d8 (já no dano da arma).`, turn: 'bonus', markOn: 'planarWarrior', toast: `Guerreiro Planar: +${n}d8 de energia no próximo acerto deste turno (já no dano da arma).` },
      { key: 'portal', label: 'Detectar Portal', sub: `ação · 1,5 km · ${uses('detectPortal')}`, title: 'Ação: sente a direção e a distância do portal planar mais próximo a até 1,5 km.', resId: 'detectPortal', turn: 'action', toast: 'Detectar Portal: o mestre diz a direção e a distância do portal mais próximo.' },
    ];
    if (ranger >= 7)
      actions.push({ key: 'ethereal', label: 'Passo Etéreo', sub: `ação bônus · ${uses('etherealStep')}`, title: 'Ação bônus: conjura passeio etéreo sem espaço; a magia acaba no fim do turno.', resId: 'etherealStep', turn: 'bonus', toast: 'Passo Etéreo: você está no Plano Etéreo até o fim do turno.' });
    if (ranger >= 15)
      actions.push({ key: 'spectral', label: 'Defesa Espectral', sub: 'reação · resistência', title: 'Reação ao sofrer dano de um ataque: resistência a esse dano.', turn: 'reaction', toast: 'Defesa Espectral: metade do dano deste ataque.' });
    out.push({
      id: 'horizonwalker',
      label: 'Andarilho do Horizonte',
      head: 'Magias do Andarilho já nas suas magias, fora do limite',
      actions,
      notes: [...(ranger >= 11 ? ['Golpe Distante: na ação Atacar, teleporta até 3 m antes de cada ataque; se atacar duas criaturas diferentes, ganha um ataque extra contra uma terceira.'] : [])],
    });
  }

  // ---------- Patrulheiro · Matador de Monstros ----------
  if (ranger >= 3 && subclassOf(char, 'ranger') === 'monsterslayer') {
    const dc = 8 + prof + mod('wis');
    const prey = marks.includes('slayersPrey');
    const actions: SubclassAction[] = [
      { key: 'prey', label: prey ? 'Trocar a presa' : 'Presa do Matador', sub: 'ação bônus · 9 m · +1d6 1×/turno', title: 'Ação bônus: escolha uma criatura que você vê a 9 m. O primeiro acerto de cada turno contra ela soma +1d6 (já no dano da arma). Dura até um descanso curto ou longo, ou até você escolher outra.', turn: 'bonus', markOn: 'slayersPrey', toast: 'Presa do Matador: +1d6 no 1º acerto de cada turno contra ela (ligado no dano da arma).' },
      { key: 'sense', label: 'Sentido do Caçador', sub: `ação · 18 m · ${uses('huntersSense')}`, title: 'Ação: descubra se uma criatura a 18 m tem imunidades, resistências ou vulnerabilidades a dano, e quais (proteções contra adivinhação bloqueiam).', resId: 'huntersSense', turn: 'action', toast: 'Sentido do Caçador: pergunte ao mestre as imunidades, resistências e vulnerabilidades da criatura.' },
    ];
    if (prey) actions.push({ key: 'preyOff', label: 'Encerrar presa', sub: 'sem custo', title: 'A presa morreu ou fugiu: desliga o dano extra.', markOff: 'slayersPrey', toast: 'Presa do Matador encerrada.' });
    if (ranger >= 7)
      actions.push({ key: 'superDef', label: 'Defesa Sobrenatural', sub: '+1d6 contra a presa', title: 'Quando a presa te força uma salvaguarda, ou você tenta escapar do agarrão dela, some 1d6.', roll: { count: 1, die: 6, flat: 0, label: 'Defesa Sobrenatural', kind: 'plain' }, toast: 'Defesa Sobrenatural: +{n} na salvaguarda ou no teste.', disabled: !prey });
    if (ranger >= 11)
      actions.push({ key: 'nemesis', label: 'Nêmesis dos Conjuradores', sub: `reação · SAB CD ${dc} · ${uses('casterNemesis')}`, title: `Reação quando alguém que você vê a 18 m conjura uma magia ou se teleporta: salvaguarda de SAB CD ${dc} ou a magia (ou o teleporte) falha e se perde.`, resId: 'casterNemesis', turn: 'reaction', toast: `Nêmesis dos Conjuradores: salvaguarda de SAB CD ${dc} ou a magia/teleporte falha.` });
    out.push({
      id: 'monsterslayer',
      label: 'Matador de Monstros',
      head: prey ? 'Presa marcada: +1d6 no 1º acerto de cada turno' : 'Magias do Matador já nas suas magias, fora do limite',
      actions,
      notes: [...(ranger >= 15 ? ['Contra-ataque do Matador: quando a presa te força uma salvaguarda, use a reação para atacá-la antes; se acertar, você passa automaticamente.'] : [])],
    });
  }

  // ---------- Feiticeiro · Magia das Sombras ----------
  if (sorc >= 1 && subclassOf(char, 'sorcerer') === 'shadowmagic') {
    const sp = left('sorcery');
    const actions: SubclassAction[] = [
      { key: 'graveStr', label: 'Força da Sepultura', sub: `ao cair a 0 PV · ${uses('graveStrength')}`, title: 'Ao cair a 0 PV (sem ser por dano radiante nem por crítico): salvaguarda de CAR com CD 5 + dano sofrido; se passar, fica com 1 PV.', resId: 'graveStrength', toast: 'Força da Sepultura: salvaguarda de CAR (CD 5 + dano). Passou? Fique com 1 PV.' },
    ];
    if (sorc >= 3) actions.push({ key: 'darkness', label: 'Escuridão (2 PF)', sub: `ação · ${sp} PF`, title: 'Olhos da Escuridão: conjura escuridão gastando 2 Pontos de Feitiçaria (ou um espaço). Assim, você enxerga dentro dela.', resId: 'sorcery', cost: 2, turn: 'action', toast: 'Escuridão: esfera de 4,5 m por até 10 minutos (concentração). Você enxerga através dela.' });
    if (sorc >= 6) actions.push({ key: 'hound', label: 'Cão do Mau Agouro', sub: `ação bônus · 3 PF · ${sp} PF`, title: 'Ação bônus, 3 PF: um cão das sombras persegue uma criatura a 36 m por 5 minutos. Ela tem desvantagem nas salvaguardas contra suas magias enquanto o cão estiver a 1,5 m dela.', resId: 'sorcery', cost: 3, turn: 'bonus', toast: 'Cão do Mau Agouro: o alvo tem desvantagem nas salvaguardas contra suas magias enquanto o cão estiver ao lado.' });
    if (sorc >= 14) actions.push({ key: 'shadowWalk', label: 'Caminhar nas Sombras', sub: 'ação bônus · 36 m', title: 'Ação bônus, na penumbra ou escuridão: teleporta até 36 m para outro espaço na penumbra ou escuridão que você veja.', turn: 'bonus', toast: 'Caminhar nas Sombras: teleporte de até 36 m entre sombras.' });
    if (sorc >= 18) actions.push({ key: 'umbral', label: 'Forma Umbral', sub: `ação bônus · 6 PF · ${sp} PF`, title: 'Ação bônus, 6 PF, 1 minuto: resistência a todo dano exceto energia e radiante e você atravessa criaturas e objetos (5 de energia se terminar o turno dentro de um).', resId: 'sorcery', cost: 6, turn: 'bonus', toast: 'Forma Umbral: resistência a tudo exceto energia e radiante; você atravessa coisas por 1 minuto.' });
    out.push({
      id: 'shadowmagic',
      label: 'Magia das Sombras',
      head: 'Olhos da Escuridão: visão no escuro de 36 m (já na ficha)',
      actions,
      notes: [],
    });
  }

  // ---------- Bruxo · O Celestial ----------
  if (warlock >= 1 && subclassOf(char, 'warlock') === 'celestial') {
    const pool = left('healingLight');
    const cha = mod('cha');
    const maxSpend = Math.min(pool, Math.max(1, cha));
    const actions: SubclassAction[] = [1, maxSpend]
      .filter((n, i, arr) => n > 0 && arr.indexOf(n) === i)
      .map((n) => ({
        key: `heal${n}`,
        label: `Luz Curativa ${n}d6`,
        sub: `ação bônus · 18 m · ${pool}/${res.healingLight?.max ?? 0} dados`,
        title: `Ação bônus: uma criatura que você vê a 18 m recupera ${n}d6 PV. Até ${Math.max(1, cha)} dados por vez.`,
        resId: 'healingLight',
        cost: n,
        turn: 'bonus' as const,
        roll: { count: n, die: 6, flat: 0, label: 'Luz Curativa', kind: 'heal' as const },
        toast: 'Luz Curativa: {n} PV para a criatura.',
      }));
    if (warlock >= 10)
      actions.push({ key: 'resilience', label: 'Resiliência Celestial', sub: `fim do descanso · ${warlock + cha} PV temp.`, title: `Ao terminar um descanso curto ou longo: você ganha ${warlock + cha} PV temporários; até 5 aliados ganham ${Math.floor(warlock / 2) + cha}.`, temp: warlock + cha, toast: `Resiliência Celestial: ${warlock + cha} PV temporários (já aplicados); até 5 aliados ganham ${Math.floor(warlock / 2) + cha}.` });
    if (warlock >= 14)
      actions.push({ key: 'vengeance', label: 'Vingança Abrasadora', sub: `teste contra a morte · ${uses('searingVengeance')}`, title: `No lugar de um teste contra a morte: levanta com ${Math.floor(d.maxHp / 2)} PV e pode ficar de pé; inimigos a 9 m sofrem 2d8 ${signed(cha)} radiante e ficam cegos até o fim do turno.`, resId: 'searingVengeance', heal: Math.floor(d.maxHp / 2), toast: `Vingança Abrasadora: ${Math.floor(d.maxHp / 2)} PV (já aplicados); inimigos a 9 m sofrem 2d8 ${signed(cha)} radiante e ficam cegos até o fim do turno.` });
    out.push({
      id: 'celestial',
      label: 'O Celestial',
      head: 'Luz e chama sagrada já nos seus truques',
      actions,
      notes: [...(warlock >= 6 ? [`Alma Radiante: resistência a radiante (já na ficha) e, ao conjurar magia que cause radiante ou fogo, + ${Math.max(0, cha)} no dano contra um alvo.`] : [])],
    });
  }

  // quanto sobra de cada recurso usado pelos botões
  for (const p of out) for (const a of p.actions) if (a.resId) a.have = left(a.resId);
  return out;
}
