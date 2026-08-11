import { fromKilograms, formatWeight, toKilograms } from '../units';

describe('weight units', () => {
  it('round-trips pounds through normalized kilograms', () => {
    const normalized = toKilograms(225, 'lb');
    expect(fromKilograms(normalized, 'lb')).toBeCloseTo(225, 5);
  });

  it('leaves kilograms unchanged', () => {
    expect(toKilograms(100, 'kg')).toBe(100);
    expect(fromKilograms(100, 'kg')).toBe(100);
  });

  it('formats whole and fractional display weights without noise', () => {
    expect(formatWeight(100)).toBe('100');
    expect(formatWeight(82.5)).toBe('82.5');
    expect(formatWeight(82.333)).toBe('82.3');
  });
});
