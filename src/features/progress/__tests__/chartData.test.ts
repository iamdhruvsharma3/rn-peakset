import { buildChartData, filterByRange } from '../chartData';

const points = [
  { performedOn: '2025-01-01', weightKg: 70, reps: 8 },
  { performedOn: '2026-06-01', weightKg: 80, reps: 8 },
  { performedOn: '2026-07-01', weightKg: 85, reps: 6 },
];

describe('progress chart data', () => {
  it('sorts history and maps the selected metric', () => {
    expect(buildChartData(points.slice().reverse(), 'weight', 'kg')).toEqual([
      expect.objectContaining({ value: 70, date: '2025-01-01' }),
      expect.objectContaining({ value: 80, date: '2026-06-01' }),
      expect.objectContaining({ value: 85, date: '2026-07-01' }),
    ]);
  });

  it('converts chart values into pounds', () => {
    const data = buildChartData(points.slice(1), 'weight', 'lb');
    expect(data[0]?.value).toBeCloseTo(176.4, 1);
  });

  it('filters a rolling range while preserving all-time history', () => {
    expect(filterByRange(points, '3M', new Date('2026-08-01'))).toHaveLength(2);
    expect(filterByRange(points, 'ALL', new Date('2026-08-01'))).toHaveLength(3);
  });
});
