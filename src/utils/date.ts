/**
 * Local date helpers using the device's local timezone.
 * Never derive YYYY-MM-DD keys from Date.prototype.toISOString().slice(0, 10)
 * because that shifts dates across midnight in non-UTC timezones.
 */

export function toLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isoToLocalDateKey(isoString: string): string {
  return toLocalDateKey(new Date(isoString));
}

export function parseLocalDateKey(dateKey: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!match) {
    return new Date(NaN);
  }
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  return new Date(year, month, day, 0, 0, 0, 0);
}

export function isValidDateKey(dateKey: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return false;
  const parsed = parseLocalDateKey(dateKey);
  if (Number.isNaN(parsed.getTime())) return false;
  return toLocalDateKey(parsed) === dateKey;
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  next.setDate(next.getDate() + days);
  return next;
}

export function getStartOfWeekMonday(date: Date = new Date()): Date {
  const localDay = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  // JS getDay(): Sunday=0, Monday=1, ..., Saturday=6
  const dayOfWeek = localDay.getDay();
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  localDay.setDate(localDay.getDate() + diffToMonday);
  return localDay;
}

export function getStartOfWeekMondayKey(date: Date = new Date()): string {
  return toLocalDateKey(getStartOfWeekMonday(date));
}

export function getLastNDaysKeys(n: number, endDate: Date = new Date()): string[] {
  const end = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate());
  const keys: string[] = [];
  for (let i = n - 1; i >= 0; i -= 1) {
    keys.push(toLocalDateKey(addDays(end, -i)));
  }
  return keys;
}

export function getWeekdayShort(dateKey: string): string {
  const date = parseLocalDateKey(dateKey);
  return date.toLocaleDateString(undefined, { weekday: 'short' });
}

export function getShortMonthDay(dateKey: string): string {
  const date = parseLocalDateKey(dateKey);
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function getGreeting(date: Date = new Date()): string {
  const hour = date.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export function formatDeadlineLabel(
  dateKey: string,
  todayKey: string = toLocalDateKey()
): { label: string; status: 'overdue' | 'today' | 'tomorrow' | 'upcoming' } {
  const tomorrowKey = toLocalDateKey(addDays(parseLocalDateKey(todayKey), 1));
  if (dateKey < todayKey) {
    return { label: `Overdue · ${getShortMonthDay(dateKey)}`, status: 'overdue' };
  }
  if (dateKey === todayKey) {
    return { label: 'Due today', status: 'today' };
  }
  if (dateKey === tomorrowKey) {
    return { label: 'Tomorrow', status: 'tomorrow' };
  }
  return { label: getShortMonthDay(dateKey), status: 'upcoming' };
}

export function formatDurationCompact(totalMinutes: number): string {
  if (totalMinutes < 60) return `${totalMinutes}m`;
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return mins === 0 ? `${hours}h` : `${hours}h ${mins}m`;
}
