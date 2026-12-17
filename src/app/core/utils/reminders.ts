import { Reminder } from '../models/goal.model';
import { todayIso } from './goal-progress';

export function localDateTimeIso(now: Date = new Date()): string {
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  return `${todayIso(now)}T${hours}:${minutes}`;
}

export function isReminderOverdue(reminder: Reminder, now: string): boolean {
  return !reminder.done && reminder.remindAt !== null && reminder.remindAt < now;
}

export function sortReminders(reminders: Reminder[]): Reminder[] {
  return [...reminders].sort((a, b) => {
    if (a.done !== b.done) {
      return a.done ? 1 : -1;
    }
    if (a.remindAt === b.remindAt) {
      return 0;
    }
    if (a.remindAt === null) {
      return 1;
    }
    if (b.remindAt === null) {
      return -1;
    }
    return a.remindAt.localeCompare(b.remindAt);
  });
}

export function countPendingReminders(reminders: Reminder[]): number {
  return reminders.filter(reminder => !reminder.done).length;
}

export function getMyDayReminders(reminders: Reminder[], today: string): Reminder[] {
  return sortReminders(reminders.filter(reminder => reminder.myDayDate === today));
}

export function countPendingMyDayReminders(reminders: Reminder[], today: string): number {
  return countPendingReminders(getMyDayReminders(reminders, today));
}

export function formatRemindAt(remindAt: string | null): string {
  if (!remindAt) {
    return 'Sin fecha';
  }
  const [date, time] = remindAt.split('T');
  const [year, month, day] = date.split('-').map(Number);
  const formattedDate = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short', year: 'numeric' }).format(
    new Date(year, month - 1, day)
  );
  return `${formattedDate}, ${time}`;
}
