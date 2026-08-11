import {
  calculateE1RM,
  comparePerformance,
  findPersonalRecords,
  getRecordTypes,
} from '../strength';

const history = [
  { weightKg: 80, reps: 8, performedOn: '2026-07-01' },
  { weightKg: 85, reps: 5, performedOn: '2026-07-08' },
  { weightKg: 80, reps: 10, performedOn: '2026-07-15' },
];

describe('strength calculations', () => {
  it('calculates Epley estimated one-rep max', () => {
    expect(calculateE1RM(100, 5)).toBeCloseTo(116.67, 2);
  });

  it('finds weight, reps-at-weight, and estimated strength records', () => {
    const records = findPersonalRecords(history);
    expect(records.maxWeightKg).toBe(85);
    expect(records.maxE1RMKg).toBeCloseTo(106.67, 2);
    expect(records.bestRepsByWeight[80]).toBe(10);
  });

  it('detects every record earned by a new result', () => {
    expect(getRecordTypes({ weightKg: 90, reps: 6 }, history)).toEqual([
      'weight',
      'estimatedStrength',
    ]);
    expect(getRecordTypes({ weightKg: 80, reps: 11 }, history)).toEqual([
      'repsAtWeight',
      'estimatedStrength',
    ]);
  });

  it('describes a mixed progressive-overload result clearly', () => {
    expect(
      comparePerformance(
        { weightKg: 82.5, reps: 8 },
        { weightKg: 80, reps: 8 },
        'kg',
      ),
    ).toBe('+2.5 kg · same reps');
  });
});
