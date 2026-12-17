import { DayItem, Goal, Reminder } from '../models/goal.model';
import { getDayReview, previousDayIso } from './day-review';

const YESTERDAY = '2026-03-09';
const TODAY = '2026-03-10';

function buildGoal(overrides: Partial<Goal>): Goal {
  return {
    id: 'g',
    listId: 'l1',
    title: 'Objetivo',
    description: '',
    dueDate: null,
    priority: 'medium',
    completed: false,
    completedAt: null,
    kind: 'one-off',
    routine: null,
    myDayDate: null,
    subtasks: [],
    createdAt: '2026-01-01T00:00:00.000Z',
    ...overrides
  };
}

function buildReminder(overrides: Partial<Reminder>): Reminder {
  return {
    id: 'r',
    title: 'Recordatorio',
    remindAt: `${YESTERDAY}T18:00`,
    done: false,
    createdAt: '2026-01-01T00:00:00.000Z',
    myDayDate: YESTERDAY,
    ...overrides
  };
}

function buildDayItem(overrides: Partial<DayItem>): DayItem {
  return {
    id: 'd',
    title: 'Evento',
    date: YESTERDAY,
    time: null,
    done: false,
    createdAt: '2026-01-01T00:00:00.000Z',
    ...overrides
  };
}

describe('previousDayIso', () => {
  it('devuelve el día anterior', () => {
    expect(previousDayIso(TODAY)).toBe(YESTERDAY);
  });

  it('cruza el cambio de mes y de año', () => {
    expect(previousDayIso('2026-03-01')).toBe('2026-02-28');
    expect(previousDayIso('2026-01-01')).toBe('2025-12-31');
  });

  it('tiene en cuenta los años bisiestos', () => {
    expect(previousDayIso('2028-03-01')).toBe('2028-02-29');
  });
});

describe('getDayReview', () => {
  it('reúne solo lo que quedó pendiente en Mi día para la fecha indicada', () => {
    const goals = [
      buildGoal({ id: 'g1', title: 'Enviar informe', myDayDate: YESTERDAY }),
      buildGoal({ id: 'g2', title: 'Completado ayer', myDayDate: YESTERDAY, completed: true }),
      buildGoal({ id: 'g3', title: 'De hoy', myDayDate: TODAY }),
      buildGoal({
        id: 'g4',
        title: 'Preparar viaje',
        myDayDate: YESTERDAY,
        subtasks: [
          { id: 's1', title: 'Comprar pasajes', done: false, subtasks: [], myDayDate: YESTERDAY },
          {
            id: 's2',
            title: 'Hecha ayer en Mi día',
            done: false,
            subtasks: [],
            myDayDate: YESTERDAY,
            myDayDoneDate: YESTERDAY
          },
          { id: 's3', title: 'Terminada', done: true, subtasks: [], myDayDate: YESTERDAY },
          { id: 's4', title: 'Subtarea de hoy', done: false, subtasks: [], myDayDate: TODAY }
        ]
      })
    ];
    const reminders = [
      buildReminder({ id: 'r1', title: 'Llamar al banco' }),
      buildReminder({ id: 'r2', title: 'Recordatorio hecho', done: true }),
      buildReminder({ id: 'r3', title: 'Recordatorio de hoy', myDayDate: TODAY })
    ];
    const dayItems = [
      buildDayItem({ id: 'd1', title: 'Reunión', time: '10:30' }),
      buildDayItem({ id: 'd2', title: 'Evento hecho', done: true }),
      buildDayItem({ id: 'd3', title: 'Evento de hoy', date: TODAY })
    ];

    const review = getDayReview(goals, reminders, dayItems, YESTERDAY);

    expect(review.date).toBe(YESTERDAY);
    expect(review.goals.map(goal => goal.title)).toEqual(['Enviar informe', 'Preparar viaje']);
    expect(review.subtasks.map(entry => entry.subtask.title)).toEqual(['Comprar pasajes']);
    expect(review.subtasks[0].path).toEqual(['Preparar viaje']);
    expect(review.reminders.map(reminder => reminder.title)).toEqual(['Llamar al banco']);
    expect(review.dayItems.map(item => item.title)).toEqual(['Reunión']);
    expect(review.pendingCount).toBe(5);
  });

  it('devuelve un repaso vacío cuando no quedaron pendientes', () => {
    const review = getDayReview([], [], [], YESTERDAY);

    expect(review.pendingCount).toBe(0);
    expect(review.goals).toEqual([]);
    expect(review.subtasks).toEqual([]);
    expect(review.dayItems).toEqual([]);
    expect(review.reminders).toEqual([]);
  });
});
