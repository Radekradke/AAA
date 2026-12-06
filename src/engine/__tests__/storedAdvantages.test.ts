import { beforeEach, describe, expect, it } from 'vitest';
import '@/test/loadCharacterActions';
import { createDraftCharacter, finalizeCharacter } from '../characterBuilder';
import { useCharacterStore } from '@/store/characterStore';

describe('vantagens guardadas', () => {
  let id: string;
  beforeEach(() => {
    const c = finalizeCharacter(createDraftCharacter({ ownerId: 't', name: 'Finn', classId: 'rogue', raceId: 'elf' }));
    id = c.id;
    useCharacterStore.setState({ characters: [c] });
  });
  const stored = () => useCharacterStore.getState().characters[0].combat.storedAdvantages ?? 0;

  it('ficha nova começa sem nenhuma; guardar e usar só mexem no contador', () => {
    expect(stored()).toBe(0);
    const s = useCharacterStore.getState();
    s.setStoredAdvantages(id, 3);
    expect(stored()).toBe(3);
    s.setStoredAdvantages(id, stored() - 1);
    expect(stored()).toBe(2);
  });

  it('fica entre 0 e 99', () => {
    const s = useCharacterStore.getState();
    s.setStoredAdvantages(id, -4);
    expect(stored()).toBe(0);
    s.setStoredAdvantages(id, 250);
    expect(stored()).toBe(99);
  });

  it('não somem nos descansos (regra da mesa, não recurso de classe)', () => {
    const s = useCharacterStore.getState();
    s.setStoredAdvantages(id, 2);
    s.shortRest(id);
    s.longRest(id);
    expect(stored()).toBe(2);
  });
});
