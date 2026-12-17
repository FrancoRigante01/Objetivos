import { DayItem, Goal, Reminder } from '../models/goal.model';
import { getDayItems } from './day-items';
import { todayIso } from './goal-progress';
import { getMyDayReminders } from './reminders';
import { filterBySmartList, getMyDaySubtasks, MyDaySubtask } from './smart-lists';

export interface DayReview {
  date: string;
  goals: Goal[];
  subtasks: MyDaySubtask[];
  dayItems: DayItem[];
  reminders: Reminder[];
  pendingCount: number;
}

export function previousDayIso(isoDate: string): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  return todayIso(new Date(year, month - 1, day - 1));
}

export function getDayReview(
  goals: Goal[],
  reminders: Reminder[],
  dayItems: DayItem[],
  date: string
): DayReview {
  const pendingGoals = filterBySmartList(goals, 'myDay', date);
  const pendingSubtasks = getMyDaySubtasks(goals, date).filter(
    entry => entry.subtask.myDayDoneDate !== date
  );
  const pendingDayItems = getDayItems(dayItems, date).filter(item => !item.done);
  const pendingReminders = getMyDayReminders(reminders, date).filter(reminder => !reminder.done);

  return {
    date,
    goals: pendingGoals,
    subtasks: pendingSubtasks,
    dayItems: pendingDayItems,
    reminders: pendingReminders,
    pendingCount:
      pendingGoals.length +
      pendingSubtasks.length +
      pendingDayItems.length +
      pendingReminders.length
  };
}
