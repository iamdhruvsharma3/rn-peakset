import { elapsedSince, formatTrainingTime, remainingSince } from '../trainingClockUtils';

describe('training clock helpers', () => {
  it('formats compact session and timer durations', () => {
    expect(formatTrainingTime(65)).toBe('1:05');
    expect(formatTrainingTime(3_665)).toBe('1:01:05');
  });

  it('derives accurate stopwatch and countdown values from timestamps', () => {
    expect(elapsedSince(1_000, 66_400)).toBe(65);
    expect(remainingSince(1_000, 90, 66_400)).toBe(25);
    expect(remainingSince(1_000, 30, 66_400)).toBe(0);
  });
});
