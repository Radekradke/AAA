import { describe, expect, it } from 'vitest';
import { facesOf, roll, withDiceSource } from '../dice';
import { withExtraDice } from '../damageExtras';
import { notation3d } from '@/lib/dice3d';

/** Dano misto (1d8 do arco + 3d6 do Ataque Furtivo): cada dado guarda o seu tipo, e o 3D desenha cada um certo. */
const seq = (...vals: number[]) => {
  let i = 0;
  return () => vals[i++ % vals.length];
};

describe('dados de tipos misturados', () => {
  it('rolagem simples: todos os dados têm o lado da rolagem', () => {
    const r = withDiceSource(seq(3, 4), () => roll(6, { count: 2 }));
    expect(facesOf(r)).toEqual([6, 6]);
    expect(notation3d(r)).toBe('2d6@3,4');
  });

  it('vantagem continua "2d20@a,b"', () => {
    const r = withDiceSource(seq(7, 15), () => roll(20, { advantage: true }));
    expect(notation3d(r)).toBe('2d20@7,15');
  });

  it('arco + Ataque Furtivo: 1d8 + 3d6, sem virar 4d8 na mesa', () => {
    const r = withDiceSource(seq(5, 2, 6, 4), () => withExtraDice(roll(8, { damage: true }), [{ count: 3, die: 6, type: 'perfurante', source: 'Ataque Furtivo' }], false));
    expect(r.rolls).toEqual([5, 2, 6, 4]);
    expect(facesOf(r)).toEqual([8, 6, 6, 6]);
    expect(r.total).toBe(17);
    expect(notation3d(r)).toBe('1d8+3d6@5,2,6,4');
  });

  it('crítico com dois extras diferentes mantém a ordem dos tipos', () => {
    const extras = [
      { count: 1, die: 6, type: 'perfurante', source: 'Ataque Furtivo' },
      { count: 1, die: 4, type: 'necrótico', source: 'Lâmina' },
    ];
    const r = withDiceSource(seq(1, 2, 3, 4, 2, 3), () => withExtraDice(roll(8, { count: 2, damage: true }), extras, true));
    expect(facesOf(r)).toEqual([8, 8, 6, 6, 4, 4]);
    expect(notation3d(r)).toBe('2d8+2d6+2d4@1,2,3,4,2,3');
  });
});
