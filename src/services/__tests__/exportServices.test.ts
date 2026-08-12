import type { DailyPerformance, Exercise } from '@/domain/models';
import { createBackupDocument, parseBackupDocument } from '../backupService';
import { createHistoryCsv } from '../csvService';

const exercise: Exercise = { id: 'bench', name: 'Bench, Press', muscleGroup: 'Chest', isCustom: false, isFavorite: true, isArchived: false };
const performance: DailyPerformance = {
  id: 'p1', exerciseId: 'bench', exerciseName: 'Bench, Press', muscleGroup: 'Chest',
  performedOn: '2026-08-07', weightKg: 100, reps: 5, note: 'Heavy "top" set',
  createdAt: '2026-08-07T10:00:00Z', updatedAt: '2026-08-07T10:00:00Z',
};

describe('local exports', () => {
  it('creates and parses a versioned backup round trip', () => {
    const document = createBackupDocument([exercise], [performance], { weightUnit: 'kg', theme: 'dark' }, '2026-08-07T12:00:00Z');
    expect(document.version).toBe(2);
    expect(document.calorieEntries).toEqual([]);
    expect(parseBackupDocument(JSON.stringify(document))).toEqual(document);
  });

  it('rejects malformed backup documents', () => {
    expect(() => parseBackupDocument('{"version":99}')).toThrow('Invalid PeakSet backup');
  });

  it('escapes commas and quotes in CSV history', () => {
    const csv = createHistoryCsv([performance]);
    expect(csv).toContain('"Bench, Press"');
    expect(csv).toContain('"Heavy ""top"" set"');
    expect(csv.split('\n')).toHaveLength(2);
  });
});
