import { DayItem } from '../models/goal.model';

export function getDayItems(items: DayItem[], today: string): DayItem[] {
  return items.filter(item => item.date === today).sort(compareDayItems);
}

export function countPendingDayItems(items: DayItem[], today: string): number {
  return items.filter(item => item.date === today && !item.done).length;
}

function compareDayItems(a: DayItem, b: DayItem): number {
  if (a.done !== b.done) {
    return a.done ? 1 : -1;
  }
  if (a.time !== b.time) {
    if (!a.time) {
      return 1;
    }
    if (!b.time) {
      return -1;
    }
    return a.time.localeCompare(b.time);
  }
  return 0;
}
