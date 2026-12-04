import { xpProgress } from '@/engine/xp';
import { useMemo, useState } from 'react';
import type { TabProps } from './tabProps';
import '@/styles/evoluir.css';
import { Panel, SectionLabel } from '@/components/ui/Panel';
import { Icon, InlineIcon } from '@/components/ui/Icon';
import { LoreTooltip } from '@/components/ui/LoreTooltip';
import { passiveLore } from '@/lib/lore';
import { useTheme } from '@/lib/useTheme';
import { TableRulesPanel } from './TableRulesPanel';
import { rulesSummary } from '@/engine/tableRules';
import { useCharacterStore } from '@/store/characterStore';
import { useSourceOn } from '@/store/uiStore';
import { useDiceRoller } from '@/components/dice/useDiceRoller';
import { CLASSES, getClass } from '@/data/classes';
import { availableSubclassesFor, getSubclass } from '@/data/subclasses';
import { subclassOf } from '@/engine/characterClasses';
import { isAsiLevel } from '@/data/classFeatures';
import { FEATS, getFeat } from '@/data/feats';
import { useHomebrewStore } from '@/store/homebrewStore';
import { HomebrewFeatEditor } from '@/components/homebrew/HomebrewFeatEditor';
import { ABILITY_LABELS, ABILITY_SHORT } from '@/data/skills';
import { ABILITY_KEYS } from '@/types/dnd';
import type { AbilityKey, Feat } from '@/types/dnd';
import type { AsiChoice, Character, LevelUpRecord } from '@/types/character';
import {
  averageHp,
  classLevelOf,
  effectiveAbilities,
  featPrereqIssue,
  featuresGained,
  MAX_LEVEL,
  subclassLevelFor,
  validateLevelUp,
} from '@/engine/levelUp';
import { proficiencyBonus } from '@/engine/modifiers';
import { chosenFor, groupSpecs, optionLabel, specsAt } from '@/engine/classChoices';
import type { ReplacePick } from '@/engine/classChoices';
import { casterOf } from '@/engine/spellcasting';
import { ChoicePicker } from './ChoicePicker';
import { PendingChoices } from './PendingChoices';
import { modStr } from '@/engine/dice';

type AsiMode = 'none' | 'plus2' | 'plus11' | 'feat';

/**
 * Aba Evoluir — subir de nível guiado (PHB 2014): classe, PV (média/rolagem/
 * manual + CON), subclasse e ASI/talento nos níveis corretos, com validação
 * e linha do tempo completa da evolução.
 */
/** XP do herói: recompensa do mestre (mesa ao vivo) ou soma manual. */
function XpBar({ char }: { char: TabProps['char'] }) {
  const store = useCharacterStore();
  const [add, setAdd] = useState('');
  const xp = char.xp ?? 0;
  const p = xpProgress(xp, char.level);
  const give = () => {
    const n = Number(add);
    if (Number.isFinite(n) && n !== 0) store.addXp(char.id, n);
    setAdd('');
  };
  return (
    <div className="fv-xp">
      <div className="fv-xp-top">
        <span className="fv-label">Experiência</span>
        <b>{xp.toLocaleString('pt-BR')} XP</b>
        {p.next !== null && <small>próximo nível: {p.next.toLocaleString('pt-BR')}</small>}
        {p.canLevel && <em>pode subir de nível!</em>}
      </div>
      <div className="fv-xp-bar" aria-hidden><i style={{ width: `${p.pct}%` }} /></div>
      <div className="fv-xp-add">
        <input className="fv-input" inputMode="numeric" placeholder="+ XP" value={add} onChange={(e) => setAdd(e.target.value.replace(/[^0-9-]/g, ''))} onKeyDown={(e) => e.key === 'Enter' && give()} aria-label="Somar XP" />
        <button type="button" onClick={give} disabled={!add}>Somar</button>
      </div>
    </div>
  );
}

export function TabEvoluir({ char, derived }: TabProps) {
  const sourceOn = useSourceOn();
  // editor de talento homebrew: undefined = fechado, null = novo (a lista relê FEATS ao mudar)
  const [hbFeat, setHbFeat] = useState<Feat | null | undefined>(undefined);
  useHomebrewStore((st) => st.feats);
  const t = useTheme();
  const store = useCharacterStore();
  const { rollDice } = useDiceRoller();

  const campaign = char.campaign;
  const [classId, setClassId] = useState(char.classId);
  const cls = getClass(classId);
  const newClassLevel = classLevelOf(char, classId) + 1;
  const newLevel = char.level + 1;
  const atCap = char.level >= MAX_LEVEL;

  const [hpMethod, setHpMethod] = useState<'media' | 'rolagem' | 'manual'>(campaign.hpMode);
  const [hpRoll, setHpRoll] = useState<number | null>(null);
  const [hpManual, setHpManual] = useState('');
  const hpValue =
    hpMethod === 'media' ? averageHp(cls.hitDie) : hpMethod === 'rolagem' ? hpRoll ?? 0 : parseInt(hpManual) || 0;

  const asiHere = isAsiLevel(classId, newClassLevel);
  const [asiMode, setAsiMode] = useState<AsiMode>('none');
  const [asiPicks, setAsiPicks] = useState<AbilityKey[]>([]);
  const [featId, setFeatId] = useState<string>('');
  const [featAbility, setFeatAbility] = useState<AbilityKey | ''>('');

  const subLevel = subclassLevelFor(classId);
  const needsSubclass = newClassLevel >= subLevel && !subclassOf(char, classId);
  const [subPick, setSubPick] = useState('');

  // escolhas de classe do novo nível (Metamagia, Estilo de Luta, Manobras…)
  const [picks, setPicks] = useState<Record<string, string[]>>({});
  const [replace, setReplace] = useState<Record<string, ReplacePick | undefined>>({});
  const subForLevel = needsSubclass ? subPick || null : subclassOf(char, classId);
  const choiceGroups = useMemo(
    () => groupSpecs(char, specsAt(classId, newClassLevel, subForLevel, { ...(char.choices ?? {}), ...picks })),
    [char, classId, newClassLevel, subForLevel, picks],
  );
  const choiceKeys = new Set(choiceGroups.map((g) => g.spec.storeKey));

  const conMod = derived.abilities.con.mod;
  const totals = effectiveAbilities(char);

  const plan = useMemo(() => {
    let asi: AsiChoice | undefined;
    if (asiHere && asiMode === 'plus2' && asiPicks.length === 1) {
      asi = { kind: 'asi', increases: { [asiPicks[0]]: 2 } };
    } else if (asiHere && asiMode === 'plus11' && asiPicks.length === 2) {
      asi = { kind: 'asi', increases: { [asiPicks[0]]: 1, [asiPicks[1]]: 1 } };
    } else if (asiHere && asiMode === 'feat' && featId) {
      asi = { kind: 'feat', featId, ability: featAbility || undefined };
    }
    return {
      classId,
      hpMethod,
      hpValue,
      asi,
      subclassId: needsSubclass && subPick ? subPick : undefined,
      choices: Object.fromEntries(Object.entries(picks).filter(([k]) => choiceKeys.has(k))),
      replace: Object.fromEntries(Object.entries(replace).filter(([k, r]) => choiceKeys.has(k) && r?.from && r.to)),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [classId, hpMethod, hpValue, asiHere, asiMode, asiPicks, featId, featAbility, needsSubclass, newClassLevel, subLevel, subPick, picks, replace, choiceGroups]);

  const errors = atCap ? [`Nível máximo (${MAX_LEVEL}) alcançado.`] : validateLevelUp(char, plan);
  const pendingChoice =
    (hpMethod === 'rolagem' && hpRoll === null) ||
    (hpMethod === 'manual' && !hpManual) ||
    (asiHere && asiMode === 'none') ||
    (asiHere && asiMode === 'plus2' && asiPicks.length !== 1) ||
    (asiHere && asiMode === 'plus11' && asiPicks.length !== 2) ||
    (asiHere && asiMode === 'feat' && (!featId || (getFeat(featId)?.abilityChoice && !featAbility))) ||
    choiceGroups.some((g) => (picks[g.spec.storeKey]?.length ?? 0) !== g.need) ||
    Object.values(replace).some((r) => r?.from && !r.to);

  // magias novas deste nível: compara o perfil de conjurador de agora com o do próximo nível
  const spellNews = (() => {
    if (classId !== char.classId) return '';
    const next = {
      ...char,
      level: newLevel,
      classLevels: char.classLevels.map((c) => (c.classId === classId ? { ...c, level: c.level + 1 } : c)),
      subclassId: subForLevel ?? char.subclassId,
    };
    const now = casterOf(char, 0);
    const after = casterOf(next, 0);
    if (!after) return '';
    const dc = after.cantrips - (now?.cantrips ?? 0);
    const ds = after.kind === 'prepared' ? 0 : after.guide.count - (now?.guide.count ?? 0);
    const parts = [
      ds > 0 ? `+${ds} ${after.kind === 'spellbook' ? `magia${ds > 1 ? 's' : ''} no grimório` : `magia${ds > 1 ? 's' : ''} conhecida${ds > 1 ? 's' : ''}`}` : '',
      dc > 0 ? `+${dc} truque${dc > 1 ? 's' : ''}` : '',
    ].filter(Boolean);
    const newCircle = Math.max(0, ...Object.keys(after.slots).map(Number)) > Math.max(0, ...Object.keys(now?.slots ?? {}).map(Number));
    const lines = [
      !now ? `Você passa a conjurar (${after.via ?? getClass(classId).label}).` : '',
      parts.length ? `${parts.join(' e ')}.` : '',
      newCircle ? 'Novo círculo de magia liberado.' : '',
      after.kind === 'known' && now ? 'Pode trocar 1 magia que conhece por outra da lista.' : '',
    ].filter(Boolean);
    return lines.join(' ');
  })();

  const features = featuresGained(classId, newClassLevel, plan.subclassId ?? subclassOf(char, classId));
  const profNow = proficiencyBonus(char.level);
  const profNext = proficiencyBonus(newLevel);

  const rollHitDie = async () => {
    const r = await rollDice(cls.hitDie, { label: `Dado de Vida d${cls.hitDie}` });
    if (!r) return;
    setHpRoll(r.rolls[0]);
  };

  const confirm = () => {
    const res = store.levelUp(char.id, plan);
    if (res.ok) {
      setHpRoll(null);
      setHpManual('');
      setAsiMode('none');
      setAsiPicks([]);
      setFeatId('');
      setFeatAbility('');
      setSubPick('');
      setPicks({});
      setReplace({});
    }
  };

  const toggleAsiPick = (k: AbilityKey) => {
    const limit = asiMode === 'plus2' ? 1 : 2;
    setAsiPicks((prev) => (prev.includes(k) ? prev.filter((x) => x !== k) : [...prev, k].slice(-limit)));
  };

  /** Botão de opção (classe, PV, subclasse, ASI, talento): ligado fica dourado. */
  const seg = (active: boolean, extra = '') => 'fv-evo-seg' + (active ? ' is-on' : '') + (extra ? ' ' + extra : '');

  return (
    <div className="animate-riseIn fv-evo">
      <PendingChoices char={char} />
      {/* status + configurações da campanha */}
      <Panel>
        <div className="fv-evo-head">
          <div className="fv-evo-head-id">
            <Icon name="levelup" size={26} color={t.gold} />
            <div>
              <div className="fv-evo-title">Evolução do Herói</div>
              <div className="fv-evo-subtitle">
                {char.classLevels.map((cl) => `${getClass(cl.classId).label} ${cl.level}`).join(' · ')} — Nível total {char.level}
              </div>
            </div>
          </div>
          {/* as regras (opcionais do livro, da mesa, homebrew) ficam no painel próprio, mais abaixo */}
          <RulesLink char={char} />
        </div>
        <XpBar char={char} />
      </Panel>

      {/* plano do próximo nível (o "+" do cabeçalho rola até aqui) */}
      {!atCap && (
        <div id="fv-subir" className="fv-evo-anchor">
        <Panel>
          <SectionLabel
            right={
              <span className={'fv-evo-prof' + (profNext > profNow ? ' is-up' : '')}>
                Proficiência {modStr(profNow)}{profNext > profNow ? ` → ${modStr(profNext)}` : ''}
              </span>
            }
          >
            Subir para o Nível {newLevel}
          </SectionLabel>

          <div className="fv-evo-plan">
            {/* classe */}
            <div>
              <div className="fv-evo-micro">Classe que evolui {campaign.allowMulticlass ? '' : '(multiclasse desativada)'}</div>
              <div className="fv-evo-col">
                {(campaign.allowMulticlass ? CLASSES : CLASSES.filter((c) => c.id === char.classId)).map((c) => {
                  const active = classId === c.id;
                  const lvl = classLevelOf(char, c.id);
                  return (
                    <button key={c.id} onClick={() => { setClassId(c.id); setHpRoll(null); }} className={seg(active, 'is-row')}>
                      <span>{c.label}{lvl ? ` (${lvl} → ${lvl + 1})` : ' (novo)'}</span>
                      <span className="fv-evo-die">d{c.hitDie}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* PV do nível */}
            <div>
              <div className="fv-evo-micro">Pontos de vida do nível (d{cls.hitDie} + CON {modStr(conMod)})</div>
              <div className="fv-evo-row">
                <button className={seg(hpMethod === 'media')} onClick={() => setHpMethod('media')}>Média ({averageHp(cls.hitDie)})</button>
                <button className={seg(hpMethod === 'rolagem')} onClick={() => setHpMethod('rolagem')}>Rolar</button>
                <button className={seg(hpMethod === 'manual')} onClick={() => setHpMethod('manual')}>Manual</button>
              </div>
              {hpMethod === 'rolagem' && (
                <div className="fv-evo-roll">
                  <button onClick={rollHitDie} className="fv-btn-gold fv-evo-roll-btn">
                    <Icon name="d20" size={16} /> Rolar d{cls.hitDie}
                  </button>
                  <span className={'fv-evo-roll-value' + (hpRoll ? ' is-on' : '')}>
                    {hpRoll ?? '—'}
                  </span>
                </div>
              )}
              {hpMethod === 'manual' && (
                <input
                  className="fv-input fv-evo-hp-input"
                  inputMode="numeric"
                  placeholder={`1–${cls.hitDie}`}
                  value={hpManual}
                  onChange={(e) => setHpManual(e.target.value)}
                />
              )}
              <div className="fv-evo-gain">
                Ganho total: <b>{Math.max(0, hpValue) + conMod}</b> PV
                ({hpValue || '?'} + {conMod} CON)
              </div>
            </div>
          </div>

          {/* subclasse no nível certo */}
          {needsSubclass && newClassLevel >= subLevel && (
            <div className="fv-evo-block">
              <div className="fv-evo-micro">Subclasse de {cls.label} (nível {subLevel})</div>
              <div className="fv-evo-subs">
                {availableSubclassesFor(classId, subPick).map((sub) => {
                  const active = subPick === sub.id;
                  return (
                    <button key={sub.id} onClick={() => setSubPick(sub.id)} className={seg(active, 'is-card is-sub')}>
                      <div className="fv-evo-card-title">{sub.label}</div>
                      <div className="fv-evo-card-desc">{sub.desc}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* escolhas de classe deste nível */}
          {choiceGroups.map(({ spec, need, canReplace, options }) => (
            <ChoicePicker
              key={spec.storeKey}
              label={spec.label}
              hint={spec.hint}
              source={`${spec.source} · nível ${spec.classLevel}`}
              options={options}
              taken={chosenFor(char, spec.storeKey)}
              need={need}
              value={picks[spec.storeKey] ?? []}
              onChange={(next) => setPicks((p) => ({ ...p, [spec.storeKey]: next }))}
              canReplace={canReplace}
              replace={replace[spec.storeKey]}
              onReplace={(r) => setReplace((p) => ({ ...p, [spec.storeKey]: r }))}
            />
          ))}

          {spellNews && (
            <div className="fv-spell-warn fv-evo-spells">
              <b>Magias:</b> {spellNews} Escolha na aba Magias depois de confirmar.
            </div>
          )}

          {/* ASI / talento no nível certo */}
          {asiHere && (
            <div className="fv-evo-block">
              <div className="fv-evo-micro">Aumento de Atributo ou Talento (nível {newClassLevel} de {cls.label})</div>
              <div className="fv-evo-wrap">
                <button className={seg(asiMode === 'plus2', 'is-pill')} onClick={() => { setAsiMode('plus2'); setAsiPicks([]); }}>+2 em um atributo</button>
                <button className={seg(asiMode === 'plus11', 'is-pill')} onClick={() => { setAsiMode('plus11'); setAsiPicks([]); }}>+1 em dois atributos</button>
                {campaign.allowFeats && (
                  <button className={seg(asiMode === 'feat', 'is-pill')} onClick={() => setAsiMode('feat')}>Talento</button>
                )}
              </div>

              {(asiMode === 'plus2' || asiMode === 'plus11') && (
                <div className="fv-evo-wrap fv-evo-mt10">
                  {ABILITY_KEYS.map((k) => {
                    const active = asiPicks.includes(k);
                    const inc = asiMode === 'plus2' ? 2 : 1;
                    const wouldExceed = totals[k] + inc > 20;
                    return (
                      <button
                        key={k}
                        onClick={() => !wouldExceed && toggleAsiPick(k)}
                        disabled={wouldExceed && !active}
                        className={seg(active, 'is-ability' + (wouldExceed && !active ? ' is-dim' : ''))}
                        title={wouldExceed ? `${ABILITY_LABELS[k]} passaria de 20` : ABILITY_LABELS[k]}
                      >
                        {ABILITY_SHORT[k]} {totals[k]} → {Math.min(20, totals[k] + (active ? inc : inc))}
                      </button>
                    );
                  })}
                </div>
              )}

              {asiMode === 'feat' && (
                <div className="fv-evo-mt10">
                  {(['PHB 2014', 'XGE', 'TCE', 'Homebrew'] as const).filter((source) => sourceOn(source)).map((source) => {
                    const list = FEATS.filter((f) => f.source === source && !char.feats.includes(f.id));
                    if (list.length === 0) return null;
                    return (
                      <div key={source} className="fv-evo-source">
                        <div className="fv-evo-source-head">
                          <span className="fv-evo-source-name">
                            {source === 'PHB 2014' ? 'LIVRO DO JOGADOR 2014' : source === 'XGE' ? 'GUIA DE XANATHAR (RACIAIS)' : source === 'TCE' ? 'CALDEIRÃO DE TASHA' : 'SEUS TALENTOS (HOMEBREW)'}
                          </span>
                          <span aria-hidden className="fv-evo-source-rule" />
                          {source === 'Homebrew' && (
                            <span className="fv-hb-lib">
                              {list.map((f) => (
                                <button key={f.id} type="button" className="fv-hb-chip" onClick={() => setHbFeat(f)} aria-label={`Editar ${f.label}`}><InlineIcon name="pencil" /> {f.label}</button>
                              ))}
                            </span>
                          )}
                        </div>
                        <div className="fv-evo-feats">
                          {list.map((f) => {
                            const active = featId === f.id;
                            const issue = featPrereqIssue(char, f);
                            return (
                              <LoreTooltip
                                key={f.id}
                                info={passiveLore(
                                  f.label,
                                  `Talento · ${f.source}${f.prereq ? ` · requer ${f.prereq}` : ''}`,
                                  `${f.desc}${f.notes ? `\n\n${f.notes}` : ''}${issue ? `\n\nProblema: ${issue}` : ''}`,
                                  [f.source, ...(f.prereq ? ['Pré-requisito'] : [])],
                                )}
                                anchorStyle={{ display: 'block' }}
                              >
                                <button
                                  onClick={() => { if (!issue) { setFeatId(f.id); setFeatAbility(''); } }}
                                  disabled={!!issue}
                                  className={seg(active, 'is-card is-feat' + (issue ? ' is-blocked' : ''))}
                                >
                                  <div className="fv-evo-feat-top">
                                    <span className="fv-evo-feat-name">{f.label}</span>
                                    {f.prereq && (
                                      <span className="fv-evo-req">
                                        REQ
                                      </span>
                                    )}
                                  </div>
                                  <div className="fv-evo-feat-desc">{f.desc}</div>
                                </button>
                              </LoreTooltip>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                  <button type="button" className="fv-btn-ghost" onClick={() => setHbFeat(null)} title="Talento seu: a ficha soma os bônus e cria o contador de usos">
                    <InlineIcon name="sparkle" /> Criar talento homebrew
                  </button>
                  {featId && getFeat(featId)?.abilityChoice && (
                    <div className="fv-evo-wrap fv-evo-featabil">
                      <span className="fv-evo-featabil-label">+1 em:</span>
                      {getFeat(featId)!.abilityChoice!.map((k) => (
                        <button key={k} onClick={() => setFeatAbility(k)} disabled={totals[k] >= 20} className={seg(featAbility === k, 'is-mini' + (totals[k] >= 20 ? ' is-dim' : ''))}>
                          {ABILITY_SHORT[k]}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* características ganhas */}
          {features.length > 0 && (
            <div className="fv-evo-block">
              <div className="fv-evo-micro">Você desbloqueia neste nível</div>
              <div className="fv-evo-wrap">
                {features.map((f) => (
                  <span key={f} className="fv-chip fv-chip-gold">{f}</span>
                ))}
              </div>
            </div>
          )}

          {/* validação + confirmar */}
          {errors.length > 0 && (
            <div className="fv-evo-errors">
              {errors.map((e) => (
                <div key={e}>• {e}</div>
              ))}
            </div>
          )}
          <button
            onClick={confirm}
            disabled={errors.length > 0 || pendingChoice}
            className={'fv-btn-gold fv-evo-confirm' + (errors.length > 0 || pendingChoice ? ' is-dim' : '')}
          >
            Confirmar Evolução para o Nível {newLevel}
          </button>
        </Panel>
        </div>
      )}

      {atCap && (
        <Panel>
          <div className="fv-evo-cap">
            Lenda consolidada — nível máximo {MAX_LEVEL} alcançado.
          </div>
        </Panel>
      )}

      {/* linha do tempo */}
      <TableRulesPanel char={char} />

      <Panel>
        <SectionLabel>Linha do Tempo da Evolução</SectionLabel>
        <div className="fv-evo-timeline">
          {[...char.levelHistory].reverse().map((r) => (
            <TimelineEntry key={r.level} record={r} conMod={conMod} />
          ))}
          {char.levelHistory.length === 0 && (
            <div className="fv-evo-empty">Sem registros ainda — evolua o personagem para começar a crônica.</div>
          )}
        </div>
      </Panel>
      {hbFeat !== undefined && <HomebrewFeatEditor feat={hbFeat} onClose={() => setHbFeat(undefined)} onSaved={(f) => { if (!hbFeat && !featPrereqIssue(char, f)) { setFeatId(f.id); setFeatAbility(''); } }} />}
    </div>
  );
}

/** Atalho para o painel de regras: diz de cara se a ficha está no 2014 puro. */
function RulesLink({ char }: { char: Character }) {
  const { label, pure } = rulesSummary(char);
  return (
    <button
      type="button"
      className={'fv-rules-link' + (pure ? '' : ' is-off')}
      onClick={() => document.getElementById('fv-regras')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
      title="Ver as regras desta ficha"
    >
      {label} · regras <span aria-hidden>↓</span>
    </button>
  );
}

function TimelineEntry({ record, conMod }: { record: LevelUpRecord; conMod: number }) {
  const cls = getClass(record.classId);
  const sub = getSubclass(record.subclassId);
  const asiText =
    record.asi?.kind === 'asi'
      ? 'ASI: ' + Object.entries(record.asi.increases).map(([k, v]) => `+${v} ${ABILITY_SHORT[k as AbilityKey]}`).join(', ')
      : record.asi?.kind === 'feat'
        ? `Talento: ${getFeat(record.asi.featId)?.label ?? record.asi.featId}${record.asi.ability ? ` (+1 ${ABILITY_SHORT[record.asi.ability]})` : ''}`
        : null;
  const hpLabel = record.level === 1 ? 'PV inicial' : 'PV ganho';
  const methodLabel = record.hpMethod === 'media' ? 'média' : record.hpMethod === 'rolagem' ? 'rolagem' : 'manual';

  return (
    <div className="fv-evo-entry">
      <div className="fv-evo-entry-level">{record.level}</div>
      <div className="fv-evo-min0">
        <div className="fv-evo-entry-title">
          Nível {record.level} — {cls.label} {record.classLevel}
          {record.synthetic && <span className="fv-evo-entry-tag">migrado (média)</span>}
        </div>
        <div className="fv-evo-entry-hp">
          {hpLabel}: {record.hpValue} ({methodLabel}) {conMod >= 0 ? '+' : ''}{conMod} CON
        </div>
        {record.choices && Object.entries(record.choices).map(([key, ids]) => (
          <div key={key} className="fv-evo-entry-line is-acc">
            {ids.map((id) => optionLabel(key, id)).join(', ')}
          </div>
        ))}
        {sub && record.subclassId && (
          <div className="fv-evo-entry-line is-gold">Subclasse escolhida: {sub.label}</div>
        )}
        {asiText && <div className="fv-evo-entry-line is-gold">{asiText}</div>}
        {record.features.length > 0 && (
          <div className="fv-evo-entry-feats">
            {record.features.map((f) => (
              <span key={f} className="fv-chip fv-evo-entry-chip">{f}</span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
