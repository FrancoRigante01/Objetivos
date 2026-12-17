import { Component, Injector, afterNextRender, computed, effect, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';

import { ClockService } from '../../../core/clock/clock.service';
import { DayReviewService } from '../../../core/data/day-review.service';
import { GoalStore } from '../../../core/data/goal.store';
import {
  DayItem,
  DayItemDraft,
  Goal,
  GoalDraft,
  GoalKind,
  KIND_LABELS,
  PRIORITY_LABELS,
  Priority,
  Reminder,
  Subtask
} from '../../../core/models/goal.model';
import {
  applyGoalFilters,
  DEFAULT_GOAL_FILTERS,
  GoalFilters,
  GoalSortKey,
  GoalStatusFilter,
  hasActiveGoalFilters
} from '../../../core/utils/goal-filters';
import { getGoalProgress } from '../../../core/utils/goal-progress';
import { countPendingDayItems, getDayItems } from '../../../core/utils/day-items';
import { DayReview, getDayReview, previousDayIso } from '../../../core/utils/day-review';
import {
  countPendingMyDayReminders,
  formatRemindAt,
  getMyDayReminders,
  isReminderOverdue
} from '../../../core/utils/reminders';
import {
  filterBySmartList,
  getMyDaySubtasks,
  MyDaySubtask,
  SMART_LISTS,
  SmartListKey
} from '../../../core/utils/smart-lists';
import { DayItemFormComponent } from '../../day-items/day-item-form/day-item-form.component';
import { GoalFormComponent } from '../../goals/goal-form/goal-form.component';
import { GoalRoutineComponent } from '../../goals/goal-routine/goal-routine.component';
import { GoalSubtasksComponent } from '../../goals/goal-subtasks/goal-subtasks.component';
import { ListNameFormComponent } from '../../lists/list-name-form/list-name-form.component';

@Component({
  selector: 'app-task-view',
  imports: [GoalFormComponent, GoalSubtasksComponent, GoalRoutineComponent, ListNameFormComponent, DayItemFormComponent],
  templateUrl: './task-view.component.html'
})
export class TaskViewComponent {
  protected readonly store = inject(GoalStore);
  private readonly router = inject(Router);
  private readonly dayReviewService = inject(DayReviewService);

  readonly smartList = input<SmartListKey>();
  readonly listId = input<string>();
  readonly highlightedGoalId = input<string>('', { alias: 'resaltar' });

  private readonly injector = inject(Injector);

  protected readonly today = inject(ClockService).today;
  protected readonly now = inject(ClockService).nowIso;
  protected readonly priorityLabels = PRIORITY_LABELS;
  protected readonly priorityClasses: Record<Priority, string> = {
    low: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300',
    medium: 'bg-amber-100 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300',
    high: 'bg-rose-100 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300'
  };

  protected readonly statusOptions: { value: GoalStatusFilter; label: string }[] = [
    { value: 'all', label: 'Todos' },
    { value: 'pending', label: 'Pendientes' },
    { value: 'completed', label: 'Completados' }
  ];
  protected readonly priorityOptions: { value: Priority | 'all'; label: string }[] = [
    { value: 'all', label: 'Todas' },
    { value: 'high', label: PRIORITY_LABELS.high },
    { value: 'medium', label: PRIORITY_LABELS.medium },
    { value: 'low', label: PRIORITY_LABELS.low }
  ];
  protected readonly kindOptions: { value: GoalKind | 'all'; label: string }[] = [
    { value: 'all', label: 'Todos' },
    { value: 'one-off', label: KIND_LABELS['one-off'] },
    { value: 'routine', label: 'Rutina' }
  ];
  protected readonly sortOptions: { value: GoalSortKey; label: string }[] = [
    { value: 'manual', label: 'Manual' },
    { value: 'title', label: 'Título (A-Z)' },
    { value: 'priority', label: 'Prioridad' },
    { value: 'dueDate', label: 'Fecha estimada' },
    { value: 'progress', label: 'Progreso' }
  ];

  protected readonly filters = signal<GoalFilters>(DEFAULT_GOAL_FILTERS);
  protected readonly filtersActive = computed(() => hasActiveGoalFilters(this.filters()));

  protected readonly creating = signal(false);
  protected readonly creatingDayItem = signal(false);
  protected readonly editingGoalId = signal<string | null>(null);
  protected readonly renaming = signal(false);

  protected readonly canReorder = computed(() => this.filters().sort === 'manual');
  protected readonly draggedGoalId = signal<string | null>(null);
  protected readonly dropTargetId = signal<string | null>(null);

  constructor() {
    effect(() => {
      const goalId = this.highlightedGoalId();
      if (goalId) {
        afterNextRender(() => document.getElementById(`goal-${goalId}`)?.scrollIntoView({ block: 'center' }), {
          injector: this.injector
        });
      }
    });
  }

  protected readonly currentList = computed(() => this.store.lists().find(list => list.id === this.listId()));
  protected readonly defaultListId = computed(() => this.currentList()?.id ?? this.store.lists()[0]?.id ?? '');

  protected readonly title = computed(() => {
    const key = this.smartList();
    if (key) {
      return SMART_LISTS.find(item => item.key === key)?.title ?? '';
    }
    return this.currentList()?.name ?? 'Lista no encontrada';
  });

  protected readonly viewGoals = computed<Goal[]>(() => {
    const key = this.smartList();
    if (key) {
      return filterBySmartList(this.store.goals(), key, this.today());
    }
    return this.store.goals().filter(goal => goal.listId === this.listId());
  });

  protected readonly goals = computed<Goal[]>(() => applyGoalFilters(this.viewGoals(), this.filters()));

  protected readonly mySubtasks = computed<MyDaySubtask[]>(() =>
    this.smartList() === 'myDay' ? getMyDaySubtasks(this.store.goals(), this.today()) : []
  );

  protected readonly dayItems = computed<DayItem[]>(() =>
    this.smartList() === 'myDay' ? getDayItems(this.store.dayItems(), this.today()) : []
  );

  protected readonly myDayReminders = computed<Reminder[]>(() =>
    this.smartList() === 'myDay' ? getMyDayReminders(this.store.reminders(), this.today()) : []
  );

  protected readonly previousDay = computed(() => previousDayIso(this.today()));

  protected readonly dayReview = computed<DayReview | null>(() =>
    this.smartList() === 'myDay'
      ? getDayReview(
          this.store.goals(),
          this.store.reminders(),
          this.store.dayItems(),
          this.previousDay()
        )
      : null
  );

  protected readonly showDayReview = computed(() => {
    const review = this.dayReview();
    return (
      review !== null &&
      review.pendingCount > 0 &&
      this.dayReviewService.dismissedDate() !== review.date
    );
  });

  protected readonly pendingCount = computed(
    () =>
      this.viewGoals().filter(goal => !goal.completed).length +
      this.mySubtasks().filter(entry => !this.isDoneToday(entry.subtask)).length +
      (this.smartList() === 'myDay'
        ? countPendingDayItems(this.store.dayItems(), this.today()) +
          countPendingMyDayReminders(this.store.reminders(), this.today())
        : 0)
  );

  protected progress(goal: Goal): number {
    return getGoalProgress(goal);
  }

  protected isDoneToday(subtask: Subtask): boolean {
    return subtask.myDayDoneDate === this.today();
  }

  protected isInMyDay(goal: Goal): boolean {
    return goal.myDayDate === this.today();
  }

  protected isOverdue(goal: Goal): boolean {
    return !goal.completed && goal.dueDate !== null && goal.dueDate < this.today();
  }

  protected isReminderOverdue(reminder: Reminder): boolean {
    return isReminderOverdue(reminder, this.now());
  }

  protected formatRemindAt(remindAt: string | null): string {
    return formatRemindAt(remindAt);
  }

  protected formatDate(isoDate: string): string {
    const [year, month, day] = isoDate.split('-').map(Number);
    return new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short', year: 'numeric' }).format(
      new Date(year, month - 1, day)
    );
  }

  protected dismissDayReview(): void {
    const review = this.dayReview();
    if (review) {
      this.dayReviewService.dismiss(review.date);
    }
  }

  protected setFilter<K extends keyof GoalFilters>(key: K, value: GoalFilters[K]): void {
    this.filters.update(filters => ({ ...filters, [key]: value }));
  }

  protected clearFilters(): void {
    this.filters.update(filters => ({ ...DEFAULT_GOAL_FILTERS, sort: filters.sort }));
  }

  protected startCreate(): void {
    this.editingGoalId.set(null);
    this.creating.set(true);
  }

  protected startCreateDayItem(): void {
    this.creatingDayItem.set(true);
  }

  protected cancelDayItemForm(): void {
    this.creatingDayItem.set(false);
  }

  protected createDayItem(draft: DayItemDraft): void {
    this.store.addDayItem(draft, this.today());
    this.creatingDayItem.set(false);
  }

  protected deleteDayItem(item: DayItem): void {
    if (window.confirm(`¿Eliminar "${item.title}"?`)) {
      this.store.removeDayItem(item.id);
    }
  }

  protected startEdit(goal: Goal): void {
    this.creating.set(false);
    this.editingGoalId.set(goal.id);
  }

  protected cancelForm(): void {
    this.creating.set(false);
    this.editingGoalId.set(null);
  }

  protected createGoal(draft: GoalDraft): void {
    this.store.addGoal(draft);
    this.creating.set(false);
  }

  protected updateGoal(goal: Goal, draft: GoalDraft): void {
    this.store.updateGoal(goal.id, draft);
    this.editingGoalId.set(null);
  }

  protected startDrag(event: DragEvent, goal: Goal): void {
    this.draggedGoalId.set(goal.id);
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', goal.title);
    }
  }

  protected dragOver(event: DragEvent, goal: Goal): void {
    const draggedId = this.draggedGoalId();
    if (!draggedId || draggedId === goal.id) {
      return;
    }
    event.preventDefault();
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = 'move';
    }
    this.dropTargetId.set(goal.id);
  }

  protected dragLeave(goal: Goal): void {
    if (this.dropTargetId() === goal.id) {
      this.dropTargetId.set(null);
    }
  }

  protected drop(event: DragEvent, goal: Goal): void {
    event.preventDefault();
    const draggedId = this.draggedGoalId();
    if (draggedId && draggedId !== goal.id) {
      this.store.moveGoal(draggedId, goal.id);
    }
    this.endDrag();
  }

  protected endDrag(): void {
    this.draggedGoalId.set(null);
    this.dropTargetId.set(null);
  }

  protected deleteGoal(goal: Goal): void {
    if (window.confirm(`¿Eliminar "${goal.title}"?`)) {
      this.store.removeGoal(goal.id);
    }
  }

  protected renameList(name: string): void {
    const list = this.currentList();
    if (list) {
      this.store.renameList(list.id, name);
    }
    this.renaming.set(false);
  }

  protected deleteList(): void {
    const list = this.currentList();
    if (list && window.confirm(`¿Eliminar la lista "${list.name}" y todos sus objetivos?`)) {
      this.store.removeList(list.id);
      this.router.navigate(['/mi-dia']);
    }
  }
}
