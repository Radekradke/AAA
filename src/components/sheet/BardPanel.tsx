import { useState } from 'react';
import type { Character } from '@/types/character';
import type { DerivedCharacter } from '@/engine/dndRules';
import { bardState, taleFormula, taleOf, taleOptions, TALES } from '@/engine/bard';
import type { Uses } from '@/engine/bard';
import { syncSpellSlots } from '@/engine/spellcasting';
import { useCharacterStore } from '@/store/characterStore';
import { historyFor, useUiStore } from '@/store/uiStore';
import { useDiceRoller } from '@/components/dice/useDiceRoller';
import { toast } from '@/store/feedbackStore';

/**
 * Bardo na mesa: a Inspiração de Bardo à vista e gastável (dar a um aliado,
 * Palavras Cortantes, Habilidade Incomparável), Canção de Descanso no
 * descanso curto, Contraencanto e os botões de cada um dos 8 colégios.
 */
export function BardPanel({ char, derived }: { char: Character; derived: DerivedCharacter }) {
  const store = useCharacterStore();
  const { rollDice } = useDiceRoller();
  const history = useUiStore((s) => s.history);
  // Contos do Além com Conexão Mística: as opções que saíram nos dois dados
  const [taleChoice, setTaleChoice] = useState<number[] | null>(null);
  const bd = bardState(char, derived.proficiency, derived.abilities.cha.mod);
  if (!bd) return null;
  const turn = char.combat.turn;
  const d = `1d${bd.die}`;
  const spend = () => store.setResource(char.id, 'inspiration', bd.left - 1);
  const spendUse = (resId: string, u: Uses) => store.setResource(char.id, resId, u.left - 1);
  const act = (kind: 'action' | 'bonus' | 'reaction') => store.useTurn(char.id, kind);
  const lastCheck = historyFor(history, char.id).find((r) => r.sides === 20 && !r.damage && !/Habilidade Incomparável/.test(r.label));
  const btn = (key: string, label: string, sub: string, title: string, disabled: boolean, run: () => void) => (
    <button key={key} type="button" className="fv-rage-go is-steel" disabled={disabled} onClick={run} title={title}>
      {label} <small>{sub}</small>
    </button>
  );
  /** Menor espaço livre de pelo menos `min` círculo (Criação e Fala Universal recarregam assim). */
  const openSlot = (min: number) =>
    Object.entries(syncSpellSlots(char))
      .map(([lv, s]) => ({ lv: Number(lv), left: s.max - s.used }))
      .filter((s) => s.lv >= min && s.left > 0)
      .sort((a, b) => a.lv - b.lv)[0];
  /** Usa o recurso do colégio; sem usos, gasta um espaço (quando a característica permite). */
  const spendOrSlot = (resId: string, u: Uses, minSlot: number | null): string | null => {
    if (u.left > 0) {
      spendUse(resId, u);
      return '';
    }
    const slot = minSlot !== null ? openSlot(minSlot) : undefined;
    if (!slot) return null;
    store.castWithSlot(char.id, slot.lv);
    return ` (gastou um espaço de ${slot.lv}º círculo)`;
  };

  let giveText = bd.combatInspiration
    ? `o aliado soma ${d} a um teste, ataque ou salvaguarda — ou ao dano de uma arma, ou à CA contra um ataque (Inspiração de Combate)`
    : `o aliado soma ${d} a um teste, ataque ou salvaguarda nos próximos 10 minutos`;
  if (bd.mote)
    giveText += `. Partícula de Potencial: no teste, rola o dado duas vezes e fica com o maior; no ataque que acerta, o alvo e quem você escolher a 1,5 m dele fazem salvaguarda de CON CD ${bd.dc} ou sofrem ${d} trovejante; na salvaguarda, ganha ${d} + ${bd.chaMod} PV temporários`;
  if (bd.unfailing) giveText += '. Inspiração Infalível: se a jogada falhar mesmo com o dado, o aliado continua com ele';

  const tale = taleOf(bd.tale);
  const keepTale = (n: number) => {
    store.setResource(char.id, 'spiritTale', n);
    setTaleChoice(null);
    const t = taleOf(n)!;
    toast(`Conto guardado: ${t.label}. Use uma ação para contá-lo a uma criatura a 9 m (pode ser você).`, { tone: 'ok' });
  };
  const tellTale = async () => {
    if (!tale) return;
    const f = taleFormula(tale, bd);
    const told = () => {
      act('action');
      store.setResource(char.id, 'spiritTale', 0);
    };
    const save = tale.save ? ` Salvaguarda de ${tale.save.toUpperCase()} CD ${bd.dc}.` : '';
    if (!f) {
      told();
      return void toast(`${tale.label}: ${tale.effect}${save}`, { tone: 'info' });
    }
    const r = await rollDice(f.die, { count: f.count, modifier: f.flat, label: `${tale.label} (${tale.roll!.kind})`, damage: tale.roll!.kind === 'dano' });
    if (!r) return;
    told();
    const heal = tale.roll!.kind === 'cura';
    const temp = tale.roll!.kind === 'PV temporários';
    toast(`${tale.label}: ${r.total}${tale.roll!.type ? ` de ${tale.roll!.type}` : ` ${tale.roll!.kind}`}. ${tale.effect}${save}`, {
      tone: 'info',
      ms: 9000,
      action: heal && char.hpCurrent < derived.maxHp ? { label: `Em mim (+${r.total})`, run: () => store.heal(char.id, r.total) } : temp ? { label: `Em mim (${r.total} PV temp.)`, run: () => store.gainTempHp(char.id, r.total) } : undefined,
    });
  };

  return (
    <section className="fv-rage fv-bard" aria-label="Bardo">
      <div className="fv-monk-ki">
        <b>Inspiração de Bardo {bd.left}/{bd.max}</b>
        <small>{d} · volta no descanso {bd.shortRest ? 'curto (Fonte de Inspiração)' : 'longo'} · CD {bd.dc}</small>
      </div>
      <div className="fv-rage-start">
        {btn('give', 'Dar Inspiração', `ação bônus · ${d} · 18 m`, `Ação bônus: uma criatura (não você) que te ouça a 18 m ganha um dado de Inspiração; ${giveText}.`, !bd.left || turn.bonus, () => {
          spend();
          act('bonus');
          toast(`Inspiração de Bardo: ${giveText}.`, { tone: 'ok', ms: bd.mote ? 10000 : undefined });
        })}
        {bd.cuttingWords &&
          btn('cutting', 'Palavras Cortantes', `reação · −${d}`, 'Reação: quando uma criatura a 18 m faz uma jogada de ataque, teste de atributo ou de dano, subtraia o dado de Inspiração (depois de ver o d20, antes do resultado).', !bd.left || turn.reaction, async () => {
            const r = await rollDice(bd.die, { label: 'Palavras Cortantes' });
            if (!r) return;
            spend();
            act('reaction');
            toast(`Palavras Cortantes: −${r.total} na jogada da criatura.`, { tone: 'info' });
          })}
        {bd.peerless &&
          btn('peerless', 'Habilidade Incomparável', lastCheck ? `+${d} em ${lastCheck.label.split(' · ')[0]} (${lastCheck.total})` : 'faça um teste antes', 'Gaste uma Inspiração para somar o dado a um teste de atributo seu (depois de rolar, antes do resultado).', !bd.left || !lastCheck, async () => {
            const r = await rollDice(bd.die, { label: 'Habilidade Incomparável' });
            if (!r) return;
            spend();
            toast(`Habilidade Incomparável: ${lastCheck!.label.split(' · ')[0]} ${lastCheck!.total} + ${r.total} = ${lastCheck!.total + r.total}.`, { tone: 'ok' });
          })}

        {/* ---------- Colégio do Glamour ---------- */}
        {bd.mantle &&
          btn('mantle', 'Manto de Inspiração', `ação bônus · ${bd.mantle.tempHp} PV temp. · até ${bd.mantle.targets}`, `Ação bônus: gaste uma Inspiração; até ${bd.mantle.targets} criatura(s) que você veja a 18 m ganham ${bd.mantle.tempHp} PV temporários e podem usar a reação para se mover até o deslocamento sem provocar ataques de oportunidade.`, !bd.left || turn.bonus, () => {
            spend();
            act('bonus');
            toast(`Manto de Inspiração: até ${bd.mantle!.targets} criatura(s) a 18 m ganham ${bd.mantle!.tempHp} PV temporários e podem usar a reação para andar sem provocar ataques.`, {
              tone: 'ok',
              action: { label: `Em mim (${bd.mantle!.tempHp} PV temp.)`, run: () => store.gainTempHp(char.id, bd.mantle!.tempHp) },
            });
          })}
        {bd.enthralling &&
          btn('enthralling', 'Atuação Fascinante', `1 minuto · CD ${bd.dc} · ${bd.enthralling.left}/1`, `Depois de atuar por pelo menos 1 minuto: até ${Math.max(1, bd.chaMod)} humanoide(s) que te viram e ouviram a 18 m fazem salvaguarda de SAB. Falhou: enfeitiçado por 1 hora, idolatra você, fala bem de você e atrapalha quem se opuser (sem lutar). Termina se sofrer dano, se você o atacar ou se ele te vir atacando aliados dele. Quem passar não sabe que você tentou.`, !bd.enthralling.left, () => {
            spendUse('enthralling', bd.enthralling!);
            toast(`Atuação Fascinante: salvaguarda de SAB CD ${bd.dc} para até ${Math.max(1, bd.chaMod)} humanoide(s); falhou, enfeitiçado por 1 hora.`, { tone: 'info' });
          })}
        {bd.majesty &&
          btn('majesty', 'Manto de Majestade', `ação bônus · comando · CD ${bd.dc} · ${bd.majesty.left}/1`, 'Ação bônus: conjure comando sem gastar espaço. Por 1 minuto (concentração), conjure comando de novo como ação bônus em cada turno, sem espaço. Quem está enfeitiçado por você falha automaticamente.', !bd.majesty.left || turn.bonus, () => {
            spendUse('majesty', bd.majesty!);
            act('bonus');
            if (!char.combat.concentration) store.toggleConcentration(char.id);
            toast(`Manto de Majestade: comando (salvaguarda de SAB CD ${bd.dc}); repita como ação bônus a cada turno por 1 minuto. Enfeitiçados por você falham sozinhos.`, { tone: 'ok' });
          })}
        {bd.unbreakable &&
          btn('unbreakable', 'Majestade Inquebrável', `ação bônus · 1 minuto · ${bd.unbreakable.left}/1`, `Ação bônus, por 1 minuto: a primeira vez em cada turno que alguém for te atacar, faz salvaguarda de CAR CD ${bd.dc}. Falhou: escolhe outro alvo ou perde o ataque. Passou: desvantagem nas salvaguardas contra as suas magias no seu próximo turno.`, !bd.unbreakable.left || turn.bonus, () => {
            spendUse('unbreakable', bd.unbreakable!);
            act('bonus');
            toast(`Majestade Inquebrável (1 minuto): quem for te atacar faz salvaguarda de CAR CD ${bd.dc} ou escolhe outro alvo.`, { tone: 'ok' });
          })}

        {/* ---------- Colégio dos Sussurros ---------- */}
        {bd.wordsTerror &&
          btn('terror', 'Palavras de Terror', `1 minuto · CD ${bd.dc} · ${bd.wordsTerror.left}/1`, 'Depois de 1 minuto falando a sós com uma criatura: ela faz salvaguarda de SAB ou fica amedrontada de você (ou de outra criatura que você escolher) por 1 hora. Termina se ela for atacada ou ferida, ou se vir um aliado ser atacado ou ferido. Passou: não sabe que você tentou.', !bd.wordsTerror.left, () => {
            spendUse('wordsTerror', bd.wordsTerror!);
            toast(`Palavras de Terror: salvaguarda de SAB CD ${bd.dc} ou amedrontado por 1 hora.`, { tone: 'info' });
          })}
        {bd.mantleWhispers &&
          btn('whispers', 'Manto de Sussurros', `reação · ${bd.mantleWhispers.left}/1`, `Reação quando um humanoide morre a 9 m: você guarda a sombra dele. Depois, com uma ação, assume a aparência dele por 1 hora; para passar por ele, Enganação +5 contra Intuição. Você sabe o que ele sabia de superfície (nome, idioma, laços).`, !bd.mantleWhispers.left || turn.reaction, () => {
            spendUse('mantleWhispers', bd.mantleWhispers!);
            act('reaction');
            toast('Manto de Sussurros: sombra capturada. Use uma ação para vesti-la por 1 hora (Enganação +5 para se passar pela pessoa).', { tone: 'ok' });
          })}
        {bd.shadowLore &&
          btn('shadowlore', 'Saber das Sombras', `ação · CD ${bd.dc} · ${bd.shadowLore.left}/1`, 'Ação: sussurre para uma criatura a 9 m que entenda um idioma. Salvaguarda de SAB ou fica enfeitiçada por 8 horas, achando que você sabe o segredo mais vergonhoso dela; obedece (sem arriscar a vida nem lutar por você). Passou: não sabe que você tentou.', !bd.shadowLore.left || turn.action, () => {
            spendUse('shadowLore', bd.shadowLore!);
            act('action');
            toast(`Saber das Sombras: salvaguarda de SAB CD ${bd.dc} ou enfeitiçada por 8 horas.`, { tone: 'info' });
          })}

        {/* ---------- Colégio da Criação ---------- */}
        {bd.creation &&
          btn('creation', 'Atuação da Criação', `ação · ${bd.creation.items > 1 ? `${bd.creation.items} objetos, sem limite de po` : `até ${bd.creation.gp} po`} · ${bd.creation.left}/1`, `Ação: cria ${bd.creation.items > 1 ? `até ${bd.creation.items} objetos não mágicos (um até ${bd.creation.size}, os outros Pequenos ou menores, sem limite de valor — Crescendo Criativo)` : `um objeto não mágico ${bd.creation.size} ou menor de até ${bd.creation.gp} po`} num espaço livre a 3 m. Dura ${bd.creation.hours} hora(s). Sem usos, gaste um espaço de 2º círculo ou maior.`, (!bd.creation.left && !openSlot(2)) || turn.action, () => {
            const how = spendOrSlot('creationPerf', bd.creation!, 2);
            if (how === null) return;
            act('action');
            toast(`Atuação da Criação${how}: ${bd.creation!.items > 1 ? `até ${bd.creation!.items} objetos, sem limite de valor` : `objeto de até ${bd.creation!.gp} po`} (${bd.creation!.size}), dura ${bd.creation!.hours} h.`, { tone: 'ok' });
          })}
        {bd.animating &&
          btn('animating', 'Atuação Animadora', `ação · Item Dançante · ${bd.animating.left}/1`, `Ação: um objeto não mágico Grande ou menor a 9 m vira um Item Dançante por 1 hora (CA 16, ${bd.animating.hp} PV, deslocamento e voo 9 m). Age no seu turno; ação bônus para comandá-lo. Golpe: +${bd.animating.attack} para acertar, ${bd.animating.slam}. Sem usos, gaste um espaço de 3º círculo ou maior.`, (!bd.animating.left && !openSlot(3)) || turn.action, () => {
            const how = spendOrSlot('animatingPerf', bd.animating!, 3);
            if (how === null) return;
            act('action');
            toast(`Atuação Animadora${how}: Item Dançante com CA 16 e ${bd.animating!.hp} PV; golpe +${bd.animating!.attack}, ${bd.animating!.slam}.`, { tone: 'ok', ms: 9000 });
          })}

        {/* ---------- Colégio da Eloquência ---------- */}
        {bd.unsettling &&
          btn('unsettling', 'Palavras Perturbadoras', `ação bônus · −${d} na salvaguarda`, 'Ação bônus: gaste uma Inspiração e role o dado; uma criatura que você veja a 18 m subtrai o número da próxima salvaguarda que fizer antes do início do seu próximo turno.', !bd.left || turn.bonus, async () => {
            const r = await rollDice(bd.die, { label: 'Palavras Perturbadoras' });
            if (!r) return;
            spend();
            act('bonus');
            toast(`Palavras Perturbadoras: −${r.total} na próxima salvaguarda da criatura (até o início do seu próximo turno).`, { tone: 'info' });
          })}
        {bd.universalSpeech &&
          btn('speech', 'Fala Universal', `ação · ${bd.universalSpeech.targets} criatura(s) · ${bd.universalSpeech.left}/1`, `Ação: até ${bd.universalSpeech.targets} criatura(s) a 18 m entendem o que você diz por 1 hora, seja qual for o idioma. Sem usos, gaste qualquer espaço de magia.`, (!bd.universalSpeech.left && !openSlot(1)) || turn.action, () => {
            const how = spendOrSlot('universalSpeech', bd.universalSpeech!, 1);
            if (how === null) return;
            act('action');
            toast(`Fala Universal${how}: ${bd.universalSpeech!.targets} criatura(s) te entendem por 1 hora.`, { tone: 'ok' });
          })}
        {bd.infectious &&
          btn('infectious', 'Inspiração Contagiante', `reação · ${bd.infectious.left}/${bd.infectious.max}`, 'Reação: quando alguém a 18 m tem sucesso usando a sua Inspiração, dê uma Inspiração a outra criatura a 18 m que te ouça, sem gastar a sua.', !bd.infectious.left || turn.reaction, () => {
            spendUse('infectious', bd.infectious!);
            act('reaction');
            toast(`Inspiração Contagiante: outra criatura ganha ${d} de Inspiração (a sua não foi gasta).`, { tone: 'ok' });
          })}

        {/* ---------- Colégio dos Espíritos ---------- */}
        {bd.tales &&
          !tale &&
          !taleChoice &&
          btn('tales', 'Contos do Além', `ação bônus · rola ${d}${bd.mysticalConnection ? ' 2×' : ''}`, `Ação bônus: gaste uma Inspiração e role o dado de Inspiração na tabela de Contos do Além. Você guarda o conto até usá-lo ou descansar (um por vez).${bd.mysticalConnection ? ' Conexão Mística: rola duas vezes e escolhe; números iguais, escolhe qualquer conto.' : ''}`, !bd.left || turn.bonus, async () => {
            const r = await rollDice(bd.die, { count: bd.mysticalConnection ? 2 : 1, label: 'Contos do Além' });
            if (!r) return;
            const res = taleOptions(r.rolls, bd.mysticalConnection);
            if (res.any) toast('Conexão Mística: os dois dados deram igual — escolha qualquer conto.', { tone: 'ok' });
            spend();
            act('bonus');
            if (res.options.length === 1) keepTale(res.options[0]);
            else setTaleChoice(res.options);
          })}
        {tale && btn('tell', `Contar: ${tale.label}`, `ação · CD ${bd.dc}`, `${tale.effect}${tale.save ? ` Salvaguarda de ${tale.save.toUpperCase()} CD ${bd.dc}.` : ''}`, turn.action, () => void tellTale())}
        {bd.spiritFocus &&
          btn('focus', 'Foco Espiritual', '+1d6 dano ou cura', 'Ao conjurar uma magia de bardo que cause dano ou cure através do Foco Espiritual, role 1d6 e some a uma das rolagens.', false, async () => {
            const r = await rollDice(6, { label: 'Foco Espiritual' });
            if (r) toast(`Foco Espiritual: +${r.total} no dano ou na cura da magia.`, { tone: 'ok' });
          })}
        {bd.spiritSession &&
          btn('session', 'Sessão Espiritual', `ritual de 1 hora · ${bd.spiritSession.left}/1`, 'Ritual de 1 hora com até 5 criaturas voluntárias: aprende uma magia de adivinhação ou necromancia de qualquer lista, de círculo até o número de participantes (e que você consiga conjurar). Conta como magia de bardo e fica até o próximo descanso longo.', !bd.spiritSession.left, () => {
            spendUse('spiritSession', bd.spiritSession!);
            toast('Sessão Espiritual: escolha uma magia de adivinhação ou necromancia (círculo ≤ participantes). Ela vale até o próximo descanso longo.', { tone: 'ok' });
          })}

        {bd.songDie &&
          btn('song', 'Canção de Descanso', `descanso curto · +1d${bd.songDie}`, 'No descanso curto, quem gastar Dados de Vida e te ouvir recupera mais 1 dado de PV (uma vez por descanso).', false, async () => {
            const r = await rollDice(bd.songDie!, { label: 'Canção de Descanso' });
            if (!r) return;
            toast(`Canção de Descanso: +${r.total} PV para cada aliado que gastou Dados de Vida neste descanso.`, {
              tone: 'ok',
              action: char.hpCurrent < derived.maxHp ? { label: `Em mim (+${r.total})`, run: () => store.heal(char.id, r.total) } : undefined,
            });
          })}
        {bd.countercharm &&
          btn('counter', 'Contraencanto', 'ação · até o fim do próximo turno', 'Ação: você e aliados a 9 m que te ouçam têm vantagem contra ficar amedrontados ou enfeitiçados.', turn.action, () => {
            act('action');
            toast('Contraencanto: vantagem contra amedrontado e enfeitiçado a 9 m até o fim do seu próximo turno.', { tone: 'ok' });
          })}
      </div>
      {taleChoice && (
        <div className="fv-rage-start" role="group" aria-label="Escolha o conto">
          {taleChoice.map((n) => {
            const t = taleOf(n)!;
            return btn(`tale-${n}`, `${n}. ${t.label}`, 'guardar', t.effect, false, () => keepTale(n));
          })}
        </div>
      )}
      <ul className="fv-rage-effects">
        {bd.jack !== null && <li>Pau pra Toda Obra: +{bd.jack} nos testes sem proficiência e na iniciativa (já nas perícias).</li>}
        {bd.level >= 3 && <li>Aptidão: escolha as perícias com o bônus dobrado em Ficha → Perícias.</li>}
        {bd.battleMagic && <li>Magia de Batalha: ao conjurar com uma ação, faça um ataque com arma como ação bônus.</li>}
        {bd.flourish && <li>Floreio de Lâmina: ao usar a ação Atacar, +3 m de deslocamento; o floreio aparece no dano da arma (1× por turno){bd.masterFlourish ? ' — Floreio do Mestre: pode rolar 1d6 em vez de gastar Inspiração' : ''}. Você pode usar uma arma corpo a corpo como foco de conjuração.</li>}
        {bd.psychicBlades && <li>Lâminas Psíquicas: +{bd.psychicBlades}d6 psíquico ao acertar com arma, gastando 1 Inspiração (escolha no dano da arma, 1× por turno).</li>}
        {bd.silverTongue && <li>Língua de Prata: em Persuasão e Enganação, o d20 nunca fica abaixo de 10 (a ficha aplica sozinha).</li>}
        {bd.tales && <li>Sussurros Orientadores: orientação já está nas suas magias, com alcance de 18 m. Foco Espiritual: vela, bola de cristal, crânio, instrumento de cordas ou varinha entalhada servem de foco.</li>}
        {tale && <li>Conto guardado: {tale.n}. {tale.label} — some no descanso.</li>}
        {bd.tales && !tale && <li>Tabela: {TALES.filter((t) => t.n <= bd.die).map((t) => `${t.n}. ${t.label.replace('Conto d', '')}`).join(' · ')}.</li>}
        {bd.superior && <li>Inspiração Superior: sem Inspiração ao rolar iniciativa, a ficha devolve 1.</li>}
      </ul>
    </section>
  );
}
