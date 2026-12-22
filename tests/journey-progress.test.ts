import { describe, it, expect } from 'vitest';
import {
  memberProgress,
  journeyTotals,
  type JourneyPlanDay,
  type JourneyProgressRow,
} from '../src/lib/journeyProgress';

// 2026-12-21: a,b · 2026-12-22: rest · 2026-12-23: c,d · 2026-12-24: e
const plan: JourneyPlanDay[] = [
  { scheduled_date: '2026-12-21', journey_plan_chapters: [{ chapter_id: 'a' }, { chapter_id: 'b' }] },
  { scheduled_date: '2026-12-22', journey_plan_chapters: [] },
  { scheduled_date: '2026-12-23', journey_plan_chapters: [{ chapter_id: 'c' }, { chapter_id: 'd' }] },
  { scheduled_date: '2026-12-24', journey_plan_chapters: [{ chapter_id: 'e' }] },
];
const done = (user_id: string, chapter_id: string, completed_at = '2026-12-23T08:00:00Z'): JourneyProgressRow => ({
  user_id,
  chapter_id,
  completed_at,
});
// Join order: first joined first, even though the second member is further along.
const people = [
  { userId: 'first', name: 'First' },
  { userId: 'second', name: 'Second' },
  { userId: 'third', name: 'Third' },
];
const progress: JourneyProgressRow[] = [
  done('first', 'a', '2026-12-21T09:00:00Z'),
  done('second', 'a'),
  done('second', 'b'),
  done('second', 'c'),
  done('second', 'd', '2026-12-23T07:30:00Z'),
];

describe('memberProgress', () => {
  it('keeps join order even when a later member has a higher percent (no leaderboard)', () => {
    const rows = memberProgress(plan, progress, people, '2026-12-23');
    expect(rows.map((r) => r.userId)).toEqual(['first', 'second', 'third']);
    expect(rows[0].pct).toBeLessThan(rows[1].pct);
  });

  it('reports done/total/pct, today counts and last completion', () => {
    const rows = memberProgress(plan, progress, people, '2026-12-23');
    expect(rows[1]).toMatchObject({
      done: 4,
      total: 5,
      pct: 80,
      finishedToday: true,
      todayDone: 2,
      todayTotal: 2,
      chaptersToCatchUp: 0,
      lastCompletedAt: '2026-12-23T08:00:00Z',
    });
    expect(rows[0]).toMatchObject({ done: 1, pct: 20, finishedToday: false, todayDone: 0, todayTotal: 2 });
    expect(rows[2]).toMatchObject({ done: 0, pct: 0, finishedToday: false, lastCompletedAt: null });
  });

  it('counts only chapters scheduled before today as catch-up, never today itself', () => {
    const rows = memberProgress(plan, progress, people, '2026-12-23');
    // first missed b (12-21); c and d are today's, so they do not count yet.
    expect(rows[0].chaptersToCatchUp).toBe(1);
    expect(rows[2].chaptersToCatchUp).toBe(2);
  });

  it('treats a rest day as no reading due, not as finished or behind', () => {
    const rows = memberProgress(plan, progress, people, '2026-12-22');
    for (const row of rows) {
      expect(row).toMatchObject({ isRestDay: true, todayTotal: 0, todayDone: 0, finishedToday: false });
    }
    expect(rows[0].chaptersToCatchUp).toBe(1);
  });

  it('handles days outside the plan (before the journey starts)', () => {
    const rows = memberProgress(plan, progress, people, '2026-12-20');
    expect(rows[1]).toMatchObject({ isRestDay: false, todayTotal: 0, finishedToday: false, chaptersToCatchUp: 0 });
  });

  it('deduplicates progress rows and ignores chapters outside the plan', () => {
    const rows = memberProgress(
      plan,
      [done('first', 'a'), done('first', 'a'), done('first', 'not-in-plan')],
      people,
      '2026-12-23',
    );
    expect(rows[0]).toMatchObject({ done: 1, total: 5 });
  });

  it('handles an empty plan and no people', () => {
    expect(memberProgress([], [], [], '2026-12-23')).toEqual([]);
    expect(memberProgress([], [], people, '2026-12-23')[0]).toMatchObject({ done: 0, total: 0, pct: 0 });
  });
});

describe('journeyTotals', () => {
  it('sums member progress without ranking anyone', () => {
    expect(journeyTotals(plan, progress, people, '2026-12-23')).toEqual({
      totalChapters: 5,
      memberCount: 3,
      doneChapters: 5,
      possibleChapters: 15,
      pct: 33,
      finishedTodayCount: 1,
      todayTotal: 2,
      isRestDay: false,
    });
  });

  it('reports rest days and empty journeys', () => {
    expect(journeyTotals(plan, progress, people, '2026-12-22')).toMatchObject({
      isRestDay: true,
      todayTotal: 0,
      finishedTodayCount: 0,
    });
    expect(journeyTotals([], [], [], '2026-12-23')).toMatchObject({
      totalChapters: 0,
      memberCount: 0,
      doneChapters: 0,
      possibleChapters: 0,
      pct: 0,
    });
  });
});
