import { useMemo, useRef, useState } from 'react';
import { useEscClose } from '@/lib/useEscClose';
import type { CSSProperties, ReactNode } from 'react';
import type { Character } from '@/types/character';
import type { DerivedAttack } from '@/engine/dndRules';
import { useDiceRoller } from '@/components/dice/useDiceRoller';
import { useCharacterStore } from '@/store/characterStore';
import { useUiStore } from '@/store/uiStore';
import { damageExpr } from '@/engine/combat';
import { modStr } from '@/engine/dice';
import { hasMark, rollWeaponDamage, smiteDice, weaponExtras } from '@/engine/damageExtras';
import type { ExtrasChoice, MarkId } from '@/engine/damageExtras';
import { BLADE_FLOURISHES } from '@/engine/bard';
import type { FlourishId } from '@/engine/bard';
import { LoreTooltip } from '@/components/ui/LoreTooltip';
import { calcLore } from '@/lib/lore';
import { attacksPerAction } from '@/engine/extraAttack';
import { ammoStatus } from '@/engine/ammo';
import type { AmmoKind } from '@/engine/ammo';
import { toast } from '@/store/feedbackStore';
import { deriveCharacter } from '@/engine/dndRules';
import { monkState } from '@/engine/monk';
import { battleMasterState } from '@/engine/fighter';
import { ABILITY_SHORT } from '@/data/skills';
import { usePopFlip } from '@/components/ui/usePopFlip';

interface Props {
  char: Character;
  atk: DerivedAttack;
  hitStyle: CSSProperties;
  dmgStyle: CSSProperties;
  subStyle: CSSProperties;
  dmgSub: ReactNode;
}

/** Disparo que gastou munição (o "acertou?" mostra e deixa desfazer). */
type Shot = { kind: AmmoKind; left: number };
type Stage = { kind: 'attack'; total: number; crit: boolean; fail: boolean; shot?: Shot; precise?: number; power?: boolean } | { kind: 'damage' } | null;

/**
 * Botões ACERTO / DANO da arma. O ataque abre o "acertou?"; o dano junta
 * tudo que soma no acerto — crítico, versátil, Ataque Furtivo (1×/turno),
 * Destruição Divina (gasta espaço), Bruxaria, Marca do Caçador e Fúria.
 * Arco, besta, funda e zarabatana gastam 1 peça de munição por disparo.
 */
export function AttackActions({ char, atk, hitStyle, dmgStyle, subStyle, dmgSub }: Props) {
  const { attack, rollDice, rollWith } = useDiceRoller();
  const store = useCharacterStore();
  const [stage, setStage] = useState<Stage>(null);
  const boxRef = useRef<HTMLSpanElement | null>(null);
  // Esc fecha o "acertou?" e o dano, e o foco volta ao botão (B-008)
  useEscClose(!!stage, () => setStage(null), boxRef);
  const [choice, setChoice] = useState<ExtrasChoice>({});
  const pop = usePopFlip<HTMLSpanElement>(stage?.kind);
  const avail = weaponExtras(char, atk);
  // Mestre de Batalha: manobras que somam o dado de superioridade (só com arma)
  const bm = useMemo(() => {
    if (!atk.weapon) return null;
    const d = deriveCharacter(char);
    return battleMasterState(char, d.proficiency, d.abilities.str.mod, d.abilities.dex.mod);
  }, [char, atk.weapon]);
  const maneuvers = bm && bm.left > 0 ? bm.damage : [];
  // Monge 5º: Golpe Atordoante (1 ki num acerto corpo a corpo)
  const monk = useMemo(() => {
    const d = deriveCharacter(char);
    return monkState(char, d.proficiency, d.abilities.wis.mod, d.abilities.dex.mod);
  }, [char]);
  const stunOk = !!monk?.stunning && (atk.range ?? 'melee') === 'melee' && monk.kiLeft > 0;
  const [stun, setStun] = useState(false);
  // Golpe poderoso: −5 no ataque escolhido ANTES de rolar; o +10 vai junto para o dano
  const [power, setPower] = useState(false);
  // Bardo das Espadas: qual Floreio de Lâmina (o número é rolado ao confirmar o dano)
  const [flourish, setFlourish] = useState<{ id: FlourishId; free: boolean } | null>(null);
  const hasOptions =
    !!atk.powerAttack || !!atk.versatileDie || !!avail.sneak || !!avail.divineStrike || !!avail.colossus || !!avail.foeSlayer || !!avail.smite || avail.improvedSmite || avail.hex || avail.huntersMark || !!avail.rage || !!avail.lifedrinker || maneuvers.length > 0 || stunOk || !!avail.psychicBlades || !!avail.flourish || !!avail.divineFury || !!avail.dreadAmbusher || !!avail.giantsMight || !!avail.fireRune || !!avail.hexCurse || !!avail.deftStrike || avail.kenseiShot || !!avail.songOfVictory || !!avail.deadEye || !!avail.planarWarrior || !!avail.slayersPrey;

  const openDamage = (crit: boolean, powered = false) => {
    // Furtivo já ligado por padrão quando ainda não foi usado neste turno
    setChoice({ crit, sneak: !!avail.sneak && !avail.sneak.used, divineStrike: !!avail.divineStrike && !avail.divineStrike.used, lifedrinker: !!avail.lifedrinker, power: powered, divineFury: !!avail.divineFury && !avail.divineFury.used, giantsMight: !!avail.giantsMight && !avail.giantsMight.used, slayersPrey: !!avail.slayersPrey && !avail.slayersPrey.used });
    setStun(false);
    setFlourish(null);
    setStage({ kind: 'damage' });
  };

  /** Rola o ataque; false se o jogador desistiu (dado físico). */
  const roll = async (shot?: Shot): Promise<boolean> => {
    // Ataque Imprudente (Bárbaro 2º): vantagem nos ataques corpo a corpo com FOR neste turno
    const reckless = hasMark(char, 'reckless') && (atk.range ?? 'melee') === 'melee' && atk.ability === 'str';
    // Assassinar (Assassino 3º) e Voto de Inimizade (Vingança 3º): vantagem no ataque
    const assassin = hasMark(char, 'assassinate') || hasMark(char, 'vow');
    const dis = useUiStore.getState().rollMode === 'disadvantage';
    const powered = power && !!atk.powerAttack;
    const used = powered ? { ...atk, name: `${atk.name} (−5/+10)`, attackBonus: atk.attackBonus - 5 } : atk;
    const r = await attack(used, reckless || assassin ? { advantage: !dis, disadvantage: false } : {});
    if (!r) return false;
    setStage({ kind: 'attack', total: r.total, crit: r.crit, fail: r.fail, shot, power: powered });
    if (r.crit && atk.gwmBonus) bonusAttackToast('Crítico');
    return true;
  };

  // Mestre em Armas Grandes: crítico ou derrubar alguém a 0 PV com arma corpo a corpo → ataque bônus
  const bonusAttackToast = (why: string) =>
    toast(`Mestre em Armas Grandes · ${why}: você pode fazer um ataque corpo a corpo com arma como ação bônus.`, {
      tone: 'ok',
      action: char.combat.turn.bonus ? undefined : { label: 'Usar ação bônus', run: () => store.useTurn(char.id, 'bonus') },
    });

  const onAttack = async () => {
    const res = store.fireAmmo(char.id, atk.uid);
    if (!res) return void (await roll());
    if (res.ok) {
      const shot = { kind: res.kind, left: res.left };
      // desistiu de rolar: a flecha volta para a aljava
      if (!(await roll(shot))) undoShot(shot);
      return;
    }
    // sem munição à mão: avisa, e o jogador decide (o mestre pode ter dado flechas fora da ficha)
    toast(`Sem ${res.kind.many} ${res.reason === 'stored' ? 'à mão — estão no Baú' : 'na Mochila'}.`, {
      tone: 'danger',
      action: { label: 'Atirar assim', run: () => void roll() },
    });
  };

  const undoShot = (shot: Shot) => {
    store.refundAmmo(char.id, shot.kind);
    setStage((st) => (st?.kind === 'attack' ? { ...st, shot: undefined } : st));
  };

  const rollIt = async (c0: ExtrasChoice) => {
    let c = c0;
    // Floreio de Lâmina: rola o dado de Inspiração (ou o d6 do Floreio do Mestre) antes do dano
    const fl = avail.flourish && !avail.flourish.used && flourish ? BLADE_FLOURISHES.find((f) => f.id === flourish.id) : undefined;
    if (fl && avail.flourish) {
      const free = flourish!.free && avail.flourish.master;
      if (!free && avail.flourish.left <= 0) return void toast('Sem Inspiração de Bardo para o Floreio.', { tone: 'danger' });
      const r = await rollDice(free ? 6 : avail.flourish.die, { label: fl.label });
      if (!r) return;
      c = { ...c, flourish: { id: fl.id, label: fl.label, value: r.total, free } };
    }
    // o dano sai antes de gastar Ataque Furtivo, espaço do Destruir etc.: desistiu, nada se gasta
    if (!(await rollWith(() => rollWeaponDamage(char, atk, avail, c)))) return;
    const spentInsp = (avail.psychicBlades && c.psychicBlades && !avail.psychicBlades.used && avail.psychicBlades.left > 0 ? 1 : 0) + (c.flourish && !c.flourish.free ? 1 : 0);
    if (spentInsp) store.setResource(char.id, 'inspiration', Math.max(0, (avail.psychicBlades?.left ?? avail.flourish?.left ?? 0) - spentInsp));
    if (spentInsp && avail.psychicBlades && c.psychicBlades) store.markTurn(char.id, 'psychicBlades');
    if (avail.divineFury && c.divineFury && !avail.divineFury.used) store.markTurn(char.id, 'divineFury');
    if (avail.dreadAmbusher && c.dreadAmbusher && !avail.dreadAmbusher.used) store.markTurn(char.id, 'dreadAmbusher');
    if (avail.giantsMight && c.giantsMight && !avail.giantsMight.used) store.markTurn(char.id, 'giantsMight');
    if (avail.slayersPrey && c.slayersPrey && !avail.slayersPrey.used) store.markTurn(char.id, 'slayersPrey');
    // Guerreiro Planar vale para um acerto só
    if (avail.planarWarrior) store.setMark(char.id, 'planarWarrior', false);
    if (avail.deftStrike && c.deftStrike && !avail.deftStrike.used && avail.deftStrike.ki > 0) {
      store.markTurn(char.id, 'deftStrike');
      store.setResource(char.id, 'ki', avail.deftStrike.ki - 1);
    }
    if (avail.fireRune && c.fireRune && avail.fireRune.left > 0) {
      store.setResource(char.id, 'rune-fire', avail.fireRune.left - 1);
      toast(`Runa do Fogo: salvaguarda de FOR CD ${avail.fireRune.dc} ou o alvo fica impedido e sofre 2d6 de fogo no início de cada turno por 1 minuto (repete a salvaguarda no fim de cada turno).`, { tone: 'info', ms: 9000 });
    }
    if (c.flourish && fl) {
      store.markTurn(char.id, 'flourish');
      toast(`${fl.label}${c.flourish.free ? ' (Floreio do Mestre, d6)' : ''}: +${c.flourish.value} no dano; ${fl.effect(c.flourish.value)}.`, { tone: 'info' });
    }
    if (avail.sneak && c.sneak && !avail.sneak.used) store.useSneakAttack(char.id);
    if (avail.divineStrike && c.divineStrike && !avail.divineStrike.used) store.useDivineStrike(char.id);
    if (avail.colossus && c.colossus && !avail.colossus.used) store.markTurn(char.id, 'colossus');
    if (avail.foeSlayer && c.foeSlayer && !avail.foeSlayer.used) store.markTurn(char.id, 'foeSlayer');
    if (avail.smite && c.smiteLevel) store.castWithSlot(char.id, c.smiteLevel);
    if (c.maneuver && bm) {
      store.setResource(char.id, 'superiority', bm.left - 1);
      const m = bm.damage.find((x) => x.id === c.maneuver!.id);
      if (m) toast(`${m.label}: ${m.save ? `salvaguarda de ${ABILITY_SHORT[m.save]} CD ${bm.dc} ou ` : ''}${m.effect}.`, { tone: 'info' });
    }
    // (só lembra enquanto a ação bônus do turno está livre; no crítico o aviso já saiu no acerto)
    if (atk.gwmBonus && !c.crit && !char.combat.turn.bonus) {
      toast('Mestre em Armas Grandes: se este golpe derrubou o alvo a 0 PV, você ganha um ataque bônus.', {
        tone: 'info',
        action: { label: 'Derrubou — ataque bônus', run: () => store.useTurn(char.id, 'bonus') },
      });
    }
    if (stun && stunOk && monk) {
      store.setResource(char.id, 'ki', monk.kiLeft - 1);
      toast(`Golpe Atordoante: salvaguarda de CON CD ${monk.dc} ou o alvo fica Atordoado até o fim do seu próximo turno.`, { tone: 'info' });
    }
    setStage(null);
  };

  const onDamage = () => {
    if (stage) return setStage(null);
    if (!hasOptions) return rollIt({});
    openDamage(false);
  };

  const mark = (m: MarkId) => store.setMark(char.id, m, !hasMark(char, m));
  const chip = (on: boolean, label: ReactNode, onClick: () => void, opts: { disabled?: boolean; title?: string } = {}) => (
    <button type="button" className={'fv-atk-chip' + (on ? ' is-on' : '')} aria-pressed={on} onClick={onClick} disabled={opts.disabled} title={opts.title}>
      {label}
    </button>
  );

  return (
    <span ref={boxRef} className="fv-cast fv-atk">
      {atk.powerAttack && (
        <button
          type="button"
          className={'fv-atk-power' + (power ? ' is-on' : '')}
          aria-pressed={power}
          aria-label={`${atk.powerAttack}: −5 no ataque, +10 no dano`}
          title={`${atk.powerAttack}: aceite −5 no ataque para causar +10 de dano se acertar. Decida antes de rolar.`}
          onClick={() => setPower((v) => !v)}
        >
          <b>−5</b>
          <b>+10</b>
        </button>
      )}
      <LoreTooltip info={calcLore(`Ataque · ${atk.name}`, atk.hitBreakdown, { intro: '1d20 + os bônus abaixo. Compare com a CA do alvo.' })}>
        <button type="button" onClick={onAttack} style={hitStyle} data-attack-hit={atk.uid}>
          {modStr(atk.attackBonus - (power && atk.powerAttack ? 5 : 0))}
          <div style={subStyle}>ACERTO</div>
          <span className="fv-sr-only"> com {atk.name}</span>
        </button>
      </LoreTooltip>
      <LoreTooltip info={calcLore(`Dano · ${atk.name}`, atk.damageBreakdown, { intro: `${atk.damageDice}d${atk.damageDie} ${atk.damageType} + os bônus abaixo (crítico: dobre os dados).` })}>
        <button type="button" onClick={onDamage} style={dmgStyle} aria-expanded={!!stage} data-attack-dmg={atk.uid}>
          {damageExpr(atk)}
          <div style={subStyle}>{dmgSub}</div>
          <span className="fv-sr-only"> de {atk.name}</span>
        </button>
      </LoreTooltip>

      {stage?.kind === 'attack' && (
        <span ref={pop.ref} className={'fv-cast-pop fv-panel fv-cast-hit' + (pop.up ? ' is-up' : '')} role="dialog" aria-label={`${atk.name}: acertou?`}>
          <span className="fv-cast-hit-head">
            <span className="fv-cast-pop-title">Acertou o alvo?</span>
            <button type="button" className="fv-cast-hit-close" onClick={() => setStage(null)} aria-label="Fechar">×</button>
          </span>
          <span className={'fv-cast-hit-row' + (stage.crit ? ' is-crit' : stage.fail ? ' is-miss' : '')}>
            <span className="fv-cast-hit-total">
              <b>{stage.total}</b>
              {stage.crit && <em>crítico!</em>}
              {stage.fail && <em>1 natural · erra</em>}
            </span>
          </span>
          {stage.shot && (
            <span className="fv-ammo-shot">
              <span>
                −1 {stage.shot.kind.one} · {stage.shot.left === 0 ? <b>era a última!</b> : `sobram ${stage.shot.left}`}
              </span>
              <button type="button" onClick={() => undoShot(stage.shot!)}>Desfazer</button>
            </span>
          )}
          {bm?.precision && bm.left > 0 && !stage.crit && !stage.fail && !stage.precise && (
            <button
              type="button"
              className="fv-atk-chip"
              title="Ataque Preciso: gasta 1 dado de superioridade e soma ao ataque (antes de saber se acertou)"
              onClick={async () => {
                const r = await rollDice(bm.die, { label: 'Ataque Preciso' });
                if (!r) return;
                store.setResource(char.id, 'superiority', bm.left - 1);
                setStage((st) => (st?.kind === 'attack' ? { ...st, total: st.total + r.total, precise: r.total } : st));
              }}
            >
              Ataque Preciso +1d{bm.die} <small>({bm.left} dados)</small>
            </button>
          )}
          {stage.precise && <small className="fv-atk-precise">Ataque Preciso: +{stage.precise} no ataque</small>}
          {stage.fail ? (
            <button type="button" className="fv-cast-hit-go" onClick={() => setStage(null)}>Errou — fechar</button>
          ) : (
            <span className="fv-atk-row">
              <button type="button" className="fv-cast-hit-go" onClick={() => (hasOptions || stage.crit ? openDamage(stage.crit, stage.power) : rollIt({}))}>
                {stage.crit ? 'Crítico — dano' : 'Acertou — dano'}
              </button>
              <button type="button" className="fv-atk-miss" onClick={() => setStage(null)}>Errou</button>
            </span>
          )}
        </span>
      )}

      {stage?.kind === 'damage' && (
        <span ref={pop.ref} className={'fv-cast-pop fv-panel fv-cast-hit fv-atk-pop' + (pop.up ? ' is-up' : '')} role="dialog" aria-label={`Dano de ${atk.name}`}>
          <span className="fv-cast-hit-head">
            <span className="fv-cast-pop-title">Dano · {atk.name}</span>
            <button type="button" className="fv-cast-hit-close" onClick={() => setStage(null)} aria-label="Fechar">×</button>
          </span>
          <span className="fv-atk-chips">
            {chip(!!choice.crit, hasMark(char, 'assassinate') ? 'Crítico (alvo surpreso: Assassinar)' : 'Crítico (dobra os dados)', () => setChoice((c) => ({ ...c, crit: !c.crit })), {
              title: hasMark(char, 'assassinate') ? 'Acertar uma criatura surpresa é crítico automático (Assassinar).' : undefined,
            })}
            {atk.versatileDie && chip(!!choice.versatile, `Duas mãos (1d${atk.versatileDie})`, () => setChoice((c) => ({ ...c, versatile: !c.versatile })))}
            {atk.powerAttack &&
              chip(!!choice.power, `${atk.powerAttack} +10`, () => setChoice((c) => ({ ...c, power: !c.power })), {
                title: 'Só vale se o ataque foi feito com −5 (ligue "−5/+10" antes de rolar o acerto).',
              })}
          </span>

          {avail.sneak && (
            <span className="fv-atk-group">
              {chip(!!choice.sneak && !avail.sneak.used, `Ataque Furtivo +${avail.sneak.dice}d6`, () => setChoice((c) => ({ ...c, sneak: !c.sneak })), {
                disabled: avail.sneak.used,
                title: 'Com vantagem, ou com um aliado a 1,5 m do alvo (e sem desvantagem). Uma vez por turno.',
              })}
              <small>{avail.sneak.used ? 'já usado neste turno' : '1× por turno'}</small>
            </span>
          )}

          {avail.divineStrike && (
            <span className="fv-atk-group">
              {chip(!!choice.divineStrike && !avail.divineStrike.used, `Golpe Divino +${avail.divineStrike.dice}d8 ${avail.divineStrike.type}`, () => setChoice((c) => ({ ...c, divineStrike: !c.divineStrike })), {
                disabled: avail.divineStrike.used,
                title: 'Clérigo: uma vez em cada um dos seus turnos, um acerto com arma causa dano extra do seu domínio.',
              })}
              <small>{avail.divineStrike.used ? 'já usado neste turno' : '1× por turno'}</small>
            </span>
          )}

          {(avail.colossus || avail.foeSlayer) && (
            <span className="fv-atk-group">
              <small>Patrulheiro · 1× por turno cada</small>
              <span className="fv-atk-chips">
                {avail.colossus &&
                  chip(!!choice.colossus && !avail.colossus.used, `Matador de Colossos +1d8${avail.colossus.used ? ' (usado)' : ''}`, () => setChoice((c) => ({ ...c, colossus: !c.colossus })), {
                    disabled: avail.colossus.used,
                    title: 'O alvo já estava abaixo dos PV máximos: +1d8 de dano, uma vez por turno.',
                  })}
                {avail.foeSlayer &&
                  chip(!!choice.foeSlayer && !avail.foeSlayer.used, `Matador de Inimigos +${avail.foeSlayer.bonus}${avail.foeSlayer.used ? ' (usado)' : ''}`, () => setChoice((c) => ({ ...c, foeSlayer: !c.foeSlayer })), {
                    disabled: avail.foeSlayer.used,
                    title: 'O alvo é um dos seus inimigos favoritos: soma SAB ao dano (ou ao ataque), uma vez por turno.',
                  })}
              </span>
            </span>
          )}

          {avail.smite && (
            <span className="fv-atk-group">
              <small>Destruição Divina (gasta espaço)</small>
              <span className="fv-atk-chips">
                {chip(!choice.smiteLevel, 'Não', () => setChoice((c) => ({ ...c, smiteLevel: 0 })))}
                {avail.smite.slots.map((s) =>
                  chip(choice.smiteLevel === s.lv, `${s.lv}º · ${smiteDice(s.lv, choice.smiteUndead)}d8`, () => setChoice((c) => ({ ...c, smiteLevel: s.lv })), {
                    title: `${s.left} espaço${s.left > 1 ? 's' : ''} de ${s.lv}º círculo`,
                  }),
                )}
                {avail.smite.slots.length === 0 && <small>sem espaços livres</small>}
              </span>
              {!!choice.smiteLevel && chip(!!choice.smiteUndead, 'Alvo morto-vivo ou corruptor (+1d8)', () => setChoice((c) => ({ ...c, smiteUndead: !c.smiteUndead })))}
            </span>
          )}

          {maneuvers.length > 0 && bm && (
            <span className="fv-atk-group">
              <small>Manobra · gasta 1 dado de superioridade (+1d{bm.die}) · CD {bm.dc} · {bm.left}/{bm.max} dados</small>
              <span className="fv-atk-chips">
                {chip(!choice.maneuver, 'Nenhuma', () => setChoice((c) => ({ ...c, maneuver: undefined })))}
                {maneuvers.map((m) =>
                  chip(choice.maneuver?.id === m.id, `${m.label} +1d${bm.die}`, () => setChoice((c) => ({ ...c, maneuver: c.maneuver?.id === m.id ? undefined : { id: m.id, label: m.label, die: bm.die } })), {
                    title: `${m.save ? `Salvaguarda de ${ABILITY_SHORT[m.save]} CD ${bm.dc}: ` : ''}${m.effect}`,
                  }),
                )}
              </span>
            </span>
          )}

          {avail.psychicBlades && (
            <span className="fv-atk-group">
              {chip(!!choice.psychicBlades && !avail.psychicBlades.used && avail.psychicBlades.left > 0, `Lâminas Psíquicas +${avail.psychicBlades.dice}d6 psíquico`, () => setChoice((c) => ({ ...c, psychicBlades: !c.psychicBlades })), {
                disabled: avail.psychicBlades.used || avail.psychicBlades.left <= 0,
                title: 'Colégio dos Sussurros: ao acertar com arma, gaste 1 Inspiração de Bardo para somar dano psíquico. Uma vez por turno.',
              })}
              <small>{avail.psychicBlades.used ? 'já usado neste turno' : avail.psychicBlades.left <= 0 ? 'sem Inspiração' : `gasta 1 Inspiração (${avail.psychicBlades.left}) · 1× por turno`}</small>
            </span>
          )}

          {avail.flourish && (
            <span className="fv-atk-group">
              <small>
                Floreio de Lâmina · {avail.flourish.used ? 'já usado neste turno' : `1× por turno · gasta 1 Inspiração (1d${avail.flourish.die}) · ${avail.flourish.left} sobrando`}
              </small>
              <span className="fv-atk-chips">
                {chip(!flourish, 'Nenhum', () => setFlourish(null))}
                {BLADE_FLOURISHES.map((f) =>
                  chip(flourish?.id === f.id, f.label, () => setFlourish((cur) => (cur?.id === f.id ? null : { id: f.id, free: avail.flourish!.master && avail.flourish!.left <= 0 })), {
                    disabled: avail.flourish!.used || (!avail.flourish!.master && avail.flourish!.left <= 0),
                    title: `Soma o número rolado ao dano; ${f.desc}. Ao usar a ação Atacar, seu deslocamento também sobe 3 m neste turno.`,
                  }),
                )}
              </span>
              {avail.flourish.master &&
                !!flourish &&
                chip(flourish.free, 'Floreio do Mestre: rolar 1d6 sem gastar Inspiração', () => setFlourish((cur) => (cur ? { ...cur, free: !cur.free } : cur)), {
                  disabled: avail.flourish.left <= 0,
                })}
            </span>
          )}

          {(avail.divineFury || avail.dreadAmbusher || avail.giantsMight || avail.deftStrike || avail.slayersPrey) && (
            <span className="fv-atk-group">
              <small>Subclasse · 1× por turno cada</small>
              <span className="fv-atk-chips">
                {avail.divineFury &&
                  chip(!!choice.divineFury && !avail.divineFury.used, `Fúria Divina +1d6+${avail.divineFury.flat}${avail.divineFury.used ? ' (usada)' : ''}`, () => setChoice((c) => ({ ...c, divineFury: !c.divineFury })), {
                    disabled: avail.divineFury.used,
                    title: 'Caminho do Fanático: em Fúria, o primeiro acerto com arma de cada turno causa 1d6 + metade do nível de bárbaro (radiante ou necrótico, escolhido no 3º nível).',
                  })}
                {avail.dreadAmbusher &&
                  chip(!!choice.dreadAmbusher && !avail.dreadAmbusher.used, `Emboscada Temível +1d8${avail.dreadAmbusher.used ? ' (usada)' : ''}`, () => setChoice((c) => ({ ...c, dreadAmbusher: !c.dreadAmbusher })), {
                    disabled: avail.dreadAmbusher.used,
                    title: 'Perseguidor Sombrio: só no seu 1º turno do combate, ao usar a ação Atacar, você faz um ataque a mais; se ele acertar, +1d8 do tipo da arma.',
                  })}
                {avail.giantsMight &&
                  chip(!!choice.giantsMight && !avail.giantsMight.used, `Poder do Gigante +1d${avail.giantsMight.die}${avail.giantsMight.used ? ' (usado)' : ''}`, () => setChoice((c) => ({ ...c, giantsMight: !c.giantsMight })), {
                    disabled: avail.giantsMight.used,
                    title: 'Cavaleiro Rúnico: enquanto o Poder do Gigante dura, um ataque por turno causa dano extra.',
                  })}
                {avail.slayersPrey &&
                  chip(!!choice.slayersPrey && !avail.slayersPrey.used, `Presa do Matador +1d6${avail.slayersPrey.used ? ' (usada)' : ''}`, () => setChoice((c) => ({ ...c, slayersPrey: !c.slayersPrey })), {
                    disabled: avail.slayersPrey.used,
                    title: 'Matador de Monstros: o primeiro acerto de cada turno contra a criatura escolhida como presa causa +1d6. Desligue se o alvo não é a presa.',
                  })}
                {avail.deftStrike &&
                  chip(!!choice.deftStrike && !avail.deftStrike.used, `Golpe Hábil +1d${avail.deftStrike.die} (1 ki)${avail.deftStrike.used ? ' (usado)' : ''}`, () => setChoice((c) => ({ ...c, deftStrike: !c.deftStrike })), {
                    disabled: avail.deftStrike.used || avail.deftStrike.ki <= 0,
                    title: 'Kensei: ao acertar com arma kensei, gaste 1 ki para somar o dado de artes marciais, uma vez por turno.',
                  })}
              </span>
            </span>
          )}

          {avail.fireRune && (
            <span className="fv-atk-group">
              {chip(!!choice.fireRune && avail.fireRune.left > 0, 'Invocar Runa do Fogo +2d6 fogo', () => setChoice((c) => ({ ...c, fireRune: !c.fireRune })), {
                disabled: avail.fireRune.left <= 0,
                title: `Ao acertar com arma: +2d6 de fogo e salvaguarda de FOR (CD ${avail.fireRune.dc}) ou o alvo fica impedido por 1 minuto.`,
              })}
              <small>{avail.fireRune.left > 0 ? `${avail.fireRune.left} uso(s) · volta no descanso curto` : 'já usada até o descanso'}</small>
            </span>
          )}

          {stunOk && monk && (
            <span className="fv-atk-group">
              <small>Monge · {monk.kiLeft}/{monk.kiMax} ki</small>
              <span className="fv-atk-chips">
                {chip(stun, `Golpe Atordoante (1 ki · CON CD ${monk.dc})`, () => setStun((v) => !v), {
                  title: 'Ao acertar corpo a corpo: gaste 1 ki; o alvo faz salvaguarda de CON ou fica Atordoado até o fim do seu próximo turno.',
                })}
              </span>
            </span>
          )}

          {(avail.hex || avail.huntersMark || avail.rage || avail.improvedSmite || avail.lifedrinker || avail.hexCurse || avail.kenseiShot || avail.songOfVictory || avail.deadEye || avail.planarWarrior) && (
            <span className="fv-atk-group">
              <small>Ligados (valem em todo acerto)</small>
              <span className="fv-atk-chips">
                {avail.rage && chip(hasMark(char, 'rage'), `Em Fúria +${avail.rage.bonus}`, () => (hasMark(char, 'rage') ? store.endRage(char.id) : store.startRage(char.id)), { title: 'Entrar em Fúria gasta 1 uso e a ação bônus (o painel de Fúria fica na aba Combate)' })}
                {avail.hex && chip(hasMark(char, 'hex'), 'Bruxaria +1d6 necrótico', () => mark('hex'))}
                {avail.huntersMark && chip(hasMark(char, 'huntersMark'), 'Marca do Caçador +1d6', () => mark('huntersMark'))}
                {avail.improvedSmite && <span className="fv-atk-fixed">Destruição Aprimorada +1d8 radiante</span>}
                {avail.hexCurse && chip(true, `Maldição da Lâmina +${avail.hexCurse.bonus}`, () => mark('hexCurse'), { title: 'Só contra o alvo amaldiçoado. Toque para encerrar a maldição.' })}
                {avail.kenseiShot && <span className="fv-atk-fixed">Tiro do Kensei +1d4</span>}
                {avail.planarWarrior && chip(true, `Guerreiro Planar +${avail.planarWarrior.dice}d8 energia`, () => mark('planarWarrior'), { title: 'Só no próximo acerto deste turno contra o alvo marcado; todo o dano vira energia. Toque para desmarcar.' })}
                {avail.deadEye && chip(true, `Mirar +${avail.deadEye.bonus} (Alvo Observado)`, () => mark('deadEyeTarget'), { title: 'Só contra o Alvo Observado: a DES soma de novo no dano. Toque para encerrar a observação.' })}
                {avail.songOfVictory && <span className="fv-atk-fixed">Canção da Vitória +{avail.songOfVictory.bonus}</span>}
                {avail.lifedrinker &&
                  chip(!!choice.lifedrinker, `Bebedor de Vida +${avail.lifedrinker.bonus} necrótico`, () => setChoice((c) => ({ ...c, lifedrinker: !c.lifedrinker })), {
                    title: 'Invocação: soma CAR de dano necrótico quando acerta com a arma de pacto. Desligue se este ataque não é com ela.',
                  })}
              </span>
            </span>
          )}

          <button type="button" className="fv-cast-hit-go" onClick={() => rollIt(choice)}>
            Rolar dano{choice.crit ? ' crítico' : ''}
          </button>
        </span>
      )}
    </span>
  );
}

/** "Ação Atacar: 2 ataques" (Ataque Extra) — sem isso o jogador ataca uma vez só. */
export function ExtraAttackNote({ char }: { char: Character }) {
  const { count, source } = attacksPerAction(char);
  if (count < 2) return null;
  return (
    <p className="fv-extra-attack">
      <b>Ação Atacar: {count} ataques</b> · {source}
    </p>
  );
}

/**
 * Munição da arma de disparo ao lado do nome: quantas peças sobram e, depois
 * da luta, "Recolher" devolve metade do que foi disparado (PHB 2014).
 */
export function AmmoBadge({ char, atk }: { char: Character; atk: DerivedAttack }) {
  const recover = useCharacterStore((s) => s.recoverAmmo);
  const st = ammoStatus(char, atk.uid);
  if (!st) return null;
  const back = Math.floor(st.spent / 2);
  const label = st.count === 1 ? `1 ${st.kind.one}` : `${st.count} ${st.kind.many}`;
  const onRecover = () => {
    const n = recover(char.id, atk.uid);
    if (n) toast(`${n} ${n === 1 ? st.kind.one : st.kind.many} recolhida${n === 1 ? '' : 's'} depois da luta.`, { tone: 'ok' });
  };
  return (
    <>
      <span
        className={'fv-ammo-badge' + (st.count === 0 ? ' is-empty' : st.count <= 5 ? ' is-low' : '')}
        title={st.stored ? `Mais ${st.stored} no Baú (passe para a Mochila para usar)` : 'Cada disparo gasta uma'}
      >
        {st.count === 0 ? `sem ${st.kind.many}` : label}
      </span>
      {back > 0 && (
        <button
          type="button"
          className="fv-ammo-recover"
          onClick={onRecover}
          title={`Depois da luta, um minuto de busca recupera metade do que foi disparado (${st.spent})`}
        >
          Recolher +{back}
        </button>
      )}
    </>
  );
}

/** Crítico ampliado (Campeão: 19–20; Crítico Superior: 18–20). */
export function CritBadge({ atk }: { atk: DerivedAttack }) {
  if (atk.critMin >= 20) return null;
  return <span className="fv-crit-badge" title="Acerto crítico com este resultado ou mais no d20">crítico {atk.critMin}–20</span>;
}
