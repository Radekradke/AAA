import { describe, expect, it } from 'vitest';
import { detectPerfMode } from '../devicePerf';

const nav = (p: { deviceMemory?: number; hardwareConcurrency?: number; saveData?: boolean }) =>
  ({ deviceMemory: p.deviceMemory, hardwareConcurrency: p.hardwareConcurrency, connection: { saveData: p.saveData } }) as unknown as Navigator;

describe('detectPerfMode', () => {
  it('Galaxy Tab S6 Lite (4 GB, 8 núcleos) entra no modo leve', () => {
    expect(detectPerfMode(nav({ deviceMemory: 4, hardwareConcurrency: 8 }))).toBe('lite');
  });

  it('aparelho com folga fica no modo completo', () => {
    expect(detectPerfMode(nav({ deviceMemory: 8, hardwareConcurrency: 8 }))).toBe('full');
  });

  it('poucos núcleos ou economia de dados também deixam leve', () => {
    expect(detectPerfMode(nav({ deviceMemory: 8, hardwareConcurrency: 4 }))).toBe('lite');
    expect(detectPerfMode(nav({ deviceMemory: 8, hardwareConcurrency: 8, saveData: true }))).toBe('lite');
  });

  it('navegador que não informa nada fica no completo', () => {
    expect(detectPerfMode(nav({}))).toBe('full');
  });

  it('a escolha salva vence a detecção', () => {
    expect(detectPerfMode(nav({ deviceMemory: 4 }), 'full')).toBe('full');
    expect(detectPerfMode(nav({ deviceMemory: 16, hardwareConcurrency: 16 }), 'lite')).toBe('lite');
    expect(detectPerfMode(nav({ deviceMemory: 4 }), 'outra')).toBe('lite');
  });
});
