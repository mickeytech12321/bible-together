// Pure helpers for the "Reading together" view of a journey.
//
// Vision guardrail: this is encouragement, never a leaderboard. Rows are
// returned in the exact order the people are passed in (join order), and
// nothing here sorts by percent, chapters done, or any other score.

export type JourneyPlanDay = {
  scheduled_date: string;
  journey_plan_chapters: { chapter_id: string }[];
};

export type JourneyProgressRow = {
  user_id: string;
  chapter_id: string;
  completed_at: string;
};

export type JourneyPerson = {
  userId: string;
  name: string;
};

export type MemberProgress = {
  userId: string;
  name: string;
  /** Unique plan chapters this member has marked complete. */
  done: number;
  /** Chapters in the whole plan. */
  total: number;
  /** 0-100, rounded. */
  pct: number;
  /** True when every chapter scheduled for `today` is marked complete. */
  finishedToday: boolean;
  todayDone: number;
  todayTotal: number;
  /** True when `today` is a scheduled rest day (a plan day with no chapters). */
  isRestDay: boolean;
  /**
   * Chapters scheduled before today that are not marked yet. Today's own
   * chapters are excluded on purpose: not having read yet today is not
   * something to "catch up" on.
   */
  chaptersToCatchUp: number;
  lastCompletedAt: string | null;
};

export type JourneyTotals = {
  totalChapters: number;
  memberCount: number;
  /** Sum of every member's completed chapters. */
  doneChapters: number;
  /** totalChapters * memberCount: the most doneChapters could reach. */
  possibleChapters: number;
  /** 0-100, rounded. Equivalent to the average member percent. */
  pct: number;
  finishedTodayCount: number;
  todayTotal: number;
  isRestDay: boolean;
};

function planChapters(plan: JourneyPlanDay[]): Set<string> {
  const chapters = new Set<string>();
  for (const day of plan) {
    for (const chapter of day.journey_plan_chapters) chapters.add(chapter.chapter_id);
  }
  return chapters;
}

function chaptersOn(plan: JourneyPlanDay[], date: string): string[] {
  const day = plan.find((d) => d.scheduled_date === date);
  return day ? day.journey_plan_chapters.map((c) => c.chapter_id) : [];
}

/**
 * Per-member progress in input (join) order. `today` is a YYYY-MM-DD key in
 * the viewer's local timezone, matching lib/data's dateKey().
 */
export function memberProgress(
  plan: JourneyPlanDay[],
  progress: JourneyProgressRow[],
  people: JourneyPerson[],
  today: string,
): MemberProgress[] {
  const all = planChapters(plan);
  const total = all.size;
  const todayChapters = chaptersOn(plan, today);
  const todaySet = new Set(todayChapters);
  const isRestDay = plan.some(
    (d) => d.scheduled_date === today && d.journey_plan_chapters.length === 0,
  );
  const beforeToday = new Set<string>();
  for (const day of plan) {
    if (day.scheduled_date < today) {
      for (const chapter of day.journey_plan_chapters) beforeToday.add(chapter.chapter_id);
    }
  }

  const byUser = new Map<string, { done: Set<string>; lastCompletedAt: string | null }>();
  for (const row of progress) {
    if (!all.has(row.chapter_id)) continue;
    let entry = byUser.get(row.user_id);
    if (!entry) {
      entry = { done: new Set<string>(), lastCompletedAt: null };
      byUser.set(row.user_id, entry);
    }
    entry.done.add(row.chapter_id);
    if (row.completed_at && (!entry.lastCompletedAt || row.completed_at > entry.lastCompletedAt)) {
      entry.lastCompletedAt = row.completed_at;
    }
  }

  // Input order is preserved exactly: join order, never ranked by progress.
  return people.map((person) => {
    const entry = byUser.get(person.userId);
    const doneSet = entry?.done ?? new Set<string>();
    const done = doneSet.size;
    let todayDone = 0;
    for (const chapterId of todaySet) if (doneSet.has(chapterId)) todayDone += 1;
    let chaptersToCatchUp = 0;
    for (const chapterId of beforeToday) if (!doneSet.has(chapterId)) chaptersToCatchUp += 1;
    return {
      userId: person.userId,
      name: person.name,
      done,
      total,
      pct: total ? Math.round((100 * done) / total) : 0,
      finishedToday: todaySet.size > 0 && todayDone === todaySet.size,
      todayDone,
      todayTotal: todaySet.size,
      isRestDay,
      chaptersToCatchUp,
      lastCompletedAt: entry?.lastCompletedAt ?? null,
    };
  });
}

export function journeyTotals(
  plan: JourneyPlanDay[],
  progress: JourneyProgressRow[],
  people: JourneyPerson[],
  today: string,
): JourneyTotals {
  const rows = memberProgress(plan, progress, people, today);
  const totalChapters = planChapters(plan).size;
  const doneChapters = rows.reduce((sum, row) => sum + row.done, 0);
  const possibleChapters = totalChapters * people.length;
  return {
    totalChapters,
    memberCount: people.length,
    doneChapters,
    possibleChapters,
    pct: possibleChapters ? Math.round((100 * doneChapters) / possibleChapters) : 0,
    finishedTodayCount: rows.filter((row) => row.finishedToday).length,
    todayTotal: chaptersOn(plan, today).length,
    isRestDay: plan.some(
      (d) => d.scheduled_date === today && d.journey_plan_chapters.length === 0,
    ),
  };
}
