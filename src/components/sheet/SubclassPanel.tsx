import type { Character } from '@/types/character';
import type { DerivedCharacter } from '@/engine/dndRules';
import { subclassPanels } from '@/engine/subclassActions';
import type { SubclassAction } from '@/engine/subclassActions';
import { useCharacterStore } from '@/store/characterStore';
import { useDiceRoller } from '@/components/dice/useDiceRoller';
import { toast } from '@/store/feedbackStore';

/**
 * Painel das subclasses do Xanathar e do Tasha sem painel próprio (Fanático,
 * Forja, Sonhos, Cavaleiro Rúnico, Kensei, Conquista, Perseguidor Sombrio,
 * Espadachim, Alma Divina, Lâmina Maldita, Cantor da Lâmina, Samurai,
 * Inquisitivo, Mentor, Batedor, Tempestade, Magia de Guerra e Vigilantes). O que cada
 * botão faz vem de engine/subclassActions.ts.
 */
export function SubclassPanel({ char, derived }: { char: Character; derived: DerivedCharacter }) {
  const store = useCharacterStore();
  const { rollDice } = useDiceRoller();
  const panels = subclassPanels(char, derived);
  if (!panels.length) return null;
  const turn = char.combat.turn;

  const run = async (a: SubclassAction) => {
    let n = 0;
    if (a.roll) {
      const r = await rollDice(a.roll.die, { count: a.roll.count, modifier: a.roll.flat, label: a.roll.label });
      if (!r) return;
      n = r.total;
    }
    if (a.resId) store.setResource(char.id, a.resId, Math.max(0, (a.have ?? 0) - (a.cost ?? 1)));
    if (a.turn) store.useTurn(char.id, a.turn);
    if (a.markOn) store.setMark(char.id, a.markOn, true);
    if (a.markOff) store.setMark(char.id, a.markOff, false);
    if (a.setRes) store.setResource(char.id, a.setRes.id, a.setRes.value);
    if (a.heal) store.heal(char.id, a.heal);
    if (a.temp) store.gainTempHp(char.id, a.temp);
    const text = a.toast.replace('{n}', String(n));
    const heal = a.roll?.kind === 'heal' || a.roll?.kind === 'healTemp';
    toast(text, {
      tone: 'ok',
      ms: 8000,
      action: heal
        ? {
            label: `Em mim (+${n}${a.roll?.temp ? ` e ${a.roll.temp} temp.` : ''})`,
            run: () => {
              store.heal(char.id, n);
              if (a.roll?.temp) store.gainTempHp(char.id, a.roll.temp);
            },
          }
        : undefined,
    });
  };
  const blocked = (a: SubclassAction) => {
    if (a.disabled) return true;
    if (a.turn && turn[a.turn]) return true;
    if (a.resId && (a.have ?? 0) < (a.cost ?? 1)) return true;
    return false;
  };

  return (
    <>
      {panels.map((p) => (
        <section key={p.id} className="fv-rage fv-subclass" aria-label={p.label}>
          <div className="fv-monk-ki">
            <b>{p.label}</b>
            <small>{p.head}</small>
          </div>
          {p.actions.length > 0 && (
            <div className="fv-rage-start">
              {p.actions.map((a) => (
                <button key={a.key} type="button" className="fv-rage-go is-steel" disabled={blocked(a)} title={a.title} onClick={() => void run(a)}>
                  {a.label} <small>{a.sub}</small>
                </button>
              ))}
            </div>
          )}
          {p.notes.length > 0 && (
            <ul className="fv-rage-effects">
              {p.notes.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </>
  );
}
