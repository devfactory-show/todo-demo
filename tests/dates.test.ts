import { describe, expect, it } from 'vitest';
import { formatCreated, formatDue, isOverdue, todayKey } from '../src/dates';

describe('dates', () => {
  it('reads today as the local calendar date', () => {
    expect(todayKey(new Date(2026, 11, 12, 23, 59))).toBe('2026-12-12');
    expect(todayKey(new Date(2026, 0, 3, 0, 5))).toBe('2026-01-03');
  });

  it('is overdue only from the day after the due date', () => {
    expect(isOverdue('2026-12-11', '2026-12-12')).toBe(true);
    expect(isOverdue('2026-12-12', '2026-12-12')).toBe(false);
    expect(isOverdue('2026-12-13', '2026-12-12')).toBe(false);
  });

  it('shows the year only when it is not the current year', () => {
    const now = new Date(2026, 11, 12);
    expect(formatDue('2026-12-09', now)).toBe('9 Dec');
    expect(formatDue('2025-12-09', now)).toBe('9 Dec 2025');
    expect(formatDue('2026-09-01', now)).toBe('1 Sep');
  });

  it('formats the creation day in local time, with the year only when it is not this year', () => {
    const now = new Date(2026, 11, 12);
    expect(formatCreated(new Date(2026, 11, 13, 9, 30).toISOString(), now)).toBe('13 Dec');
    expect(formatCreated(new Date(2025, 11, 9, 23, 59).toISOString(), now)).toBe('9 Dec 2025');
  });
});
