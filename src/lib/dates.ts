import { StudySessionRecord } from '../types';

export function toLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseLocalDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function formatShortDate(key: string): string {
  const date = parseLocalDateKey(key);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function formatDuration(totalMinutes: number): string {
  if (totalMinutes < 60) {
    return `${Math.round(totalMinutes)}m`;
  }
  const hours = Math.floor(totalMinutes / 60);
  const mins = Math.round(totalMinutes % 60);
  return mins === 0 ? `${hours}h` : `${hours}h ${mins}m`;
}

export function getMinutesByDate(sessions: StudySessionRecord[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const session of sessions) {
    const prev = map.get(session.sessionDate) ?? 0;
    map.set(session.sessionDate, prev + session.durationMinutes);
  }
  return map;
}

export function calculateStreak(sessions: StudySessionRecord[]): number {
  if (sessions.length === 0) return 0;
  const activeDates = new Set(sessions.filter((s) => s.durationMinutes > 0).map((s) => s.sessionDate));
  if (activeDates.size === 0) return 0;

  const cursor = new Date();
  const todayKey = toLocalDateKey(cursor);
  if (!activeDates.has(todayKey)) {
    cursor.setDate(cursor.getDate() - 1);
    if (!activeDates.has(toLocalDateKey(cursor))) {
      return 0;
    }
  }

  let streak = 0;
  while (activeDates.has(toLocalDateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function buildDailySeries(
  sessions: StudySessionRecord[],
  days: number,
): { dateKey: string; label: string; minutes: number }[] {
  const byDate = getMinutesByDate(sessions);
  const series: { dateKey: string; label: string; minutes: number }[] = [];
  const today = new Date();

  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
    const key = toLocalDateKey(d);
    const label =
      days <= 7
        ? d.toLocaleDateString('en-US', { weekday: 'short' })
        : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    series.push({
      dateKey: key,
      label,
      minutes: Math.round(byDate.get(key) ?? 0),
    });
  }

  return series;
}

export function buildActivityWeeks(
  sessions: StudySessionRecord[],
  weekCount = 12,
): { dateKey: string; label: string; minutes: number; future: boolean }[][] {
  const byDate = getMinutesByDate(sessions);
  const today = new Date();
  const todayKey = toLocalDateKey(today);

  // Align to the Sunday of (weekCount - 1) weeks ago
  const endSunday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - today.getDay());
  const start = new Date(endSunday.getFullYear(), endSunday.getMonth(), endSunday.getDate() - (weekCount - 1) * 7);

  const weeks: { dateKey: string; label: string; minutes: number; future: boolean }[][] = [];
  for (let w = 0; w < weekCount; w += 1) {
    const week: { dateKey: string; label: string; minutes: number; future: boolean }[] = [];
    for (let d = 0; d < 7; d += 1) {
      const cell = new Date(start.getFullYear(), start.getMonth(), start.getDate() + w * 7 + d);
      const key = toLocalDateKey(cell);
      week.push({
        dateKey: key,
        label: cell.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        minutes: Math.round(byDate.get(key) ?? 0),
        future: key > todayKey,
      });
    }
    weeks.push(week);
  }

  return weeks;
}
