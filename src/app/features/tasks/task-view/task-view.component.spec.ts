import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { DAY_REVIEW_STORAGE_KEY, DayReviewService } from '../../../core/data/day-review.service';
import { GoalRepository } from '../../../core/data/goal.repository';
import { GoalStore } from '../../../core/data/goal.store';
import { previousDayIso } from '../../../core/utils/day-review';
import { todayIso } from '../../../core/utils/goal-progress';
import { InMemoryGoalRepository } from '../../../testing/in-memory-goal.repository';
import { TaskViewComponent } from './task-view.component';

describe('TaskViewComponent', () => {
  let repository: InMemoryGoalRepository;
  let fixture: ComponentFixture<TaskViewComponent>;
  let element: HTMLElement;

  beforeEach(() => {
    localStorage.clear();
    repository = new InMemoryGoalRepository();
    repository.data.lists = [
      { id: 'l1', name: 'Personal', createdAt: '2026-01-01T00:00:00.000Z' },
      { id: 'l2', name: 'Trabajo', createdAt: '2026-01-01T00:00:00.000Z' }
    ];
    repository.data.goals = [
      {
        id: 'g1',
        listId: 'l1',
        title: 'Para hoy',
        description: '',
        dueDate: null,
        priority: 'medium',
        completed: false,
        completedAt: null,
        kind: 'one-off',
        routine: null,
        myDayDate: todayIso(),
        subtasks: [],
        createdAt: '2026-01-01T00:00:00.000Z'
      },
      {
        id: 'g2',
        listId: 'l2',
        title: 'Del trabajo',
        description: '',
        dueDate: null,
        priority: 'high',
        completed: false,
        completedAt: null,
        kind: 'one-off',
        routine: null,
        myDayDate: null,
        subtasks: [],
        createdAt: '2026-01-01T00:00:00.000Z'
      }
    ];

    TestBed.configureTestingModule({
      imports: [TaskViewComponent],
      providers: [provideRouter([]), { provide: GoalRepository, useValue: repository }]
    });
    fixture = TestBed.createComponent(TaskViewComponent);
    element = fixture.nativeElement as HTMLElement;
  });

  function renderedItems(): string[] {
    return Array.from(element.querySelectorAll('li')).map(item => item.textContent?.trim() ?? '');
  }

  function findButton(text: string): HTMLButtonElement | undefined {
    return Array.from(element.querySelectorAll('button')).find(button => button.textContent?.trim() === text);
  }

  function setInputValue(selector: string, value: string): void {
    const input = element.querySelector<HTMLInputElement>(selector);
    if (!input) {
      throw new Error(`No se encontró ${selector}`);
    }
    input.value = value;
    input.dispatchEvent(new Event('input'));
  }

  it('muestra solo los objetivos de "Mi día" en la vista inteligente', () => {
    fixture.componentRef.setInput('smartList', 'myDay');
    fixture.detectChanges();

    expect(fixture.componentInstance['title']()).toBe('Mi día');
    expect(renderedItems()).toHaveLength(1);
    expect(renderedItems()[0]).toContain('Para hoy');
  });

  it('muestra los objetivos de una lista concreta', () => {
    fixture.componentRef.setInput('listId', 'l2');
    fixture.detectChanges();

    expect(fixture.componentInstance['title']()).toBe('Trabajo');
    expect(renderedItems()).toHaveLength(1);
    expect(renderedItems()[0]).toContain('Del trabajo');
  });

  it('marca un objetivo como completado desde la lista', () => {
    fixture.componentRef.setInput('listId', 'l1');
    fixture.detectChanges();

    TestBed.inject(GoalStore).toggleCompleted('g1');
    fixture.detectChanges();

    expect(repository.data.goals.find(goal => goal.id === 'g1')?.completed).toBe(true);
  });

  it('muestra un mensaje cuando la vista está vacía', () => {
    fixture.componentRef.setInput('listId', 'inexistente');
    fixture.detectChanges();

    expect(element.textContent).toContain('No hay objetivos en esta vista.');
  });

  it('crea un objetivo desde el formulario', () => {
    fixture.componentRef.setInput('smartList', 'myDay');
    fixture.detectChanges();

    findButton('Nuevo objetivo')?.click();
    fixture.detectChanges();
    setInputValue('#goal-title', 'Nuevo objetivo');
    element.querySelector('form')?.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(repository.data.goals.map(goal => goal.title)).toContain('Nuevo objetivo');
    expect(element.querySelector('#goal-title')).toBeNull();
  });

  it('añade un evento a "Mi día" desde el formulario', () => {
    fixture.componentRef.setInput('smartList', 'myDay');
    fixture.detectChanges();

    findButton('Nuevo evento')?.click();
    fixture.detectChanges();
    setInputValue('#day-item-title', 'Reunión con Ana');
    setInputValue('#day-item-time', '10:30');
    element.querySelector('form')?.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(repository.data.dayItems.map(item => item.title)).toEqual(['Reunión con Ana']);
    expect(element.textContent).toContain('Reunión con Ana');
    expect(element.textContent).toContain('10:30');
    expect(element.querySelector('#day-item-title')).toBeNull();
    expect(fixture.componentInstance['pendingCount']()).toBe(2);
  });

  it('marca un evento de "Mi día" como hecho sin tocar los objetivos', () => {
    TestBed.inject(GoalStore).addDayItem({ title: 'Llamar al banco', time: null }, todayIso());
    fixture.componentRef.setInput('smartList', 'myDay');
    fixture.detectChanges();

    element.querySelector<HTMLInputElement>('input[aria-label="Hecho: Llamar al banco"]')?.click();
    fixture.detectChanges();

    expect(repository.data.dayItems[0].done).toBe(true);
    expect(repository.data.goals.find(goal => goal.id === 'g1')?.completed).toBe(false);
    expect(fixture.componentInstance['pendingCount']()).toBe(1);
  });

  it('elimina un objetivo tras confirmar', () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    fixture.componentRef.setInput('smartList', 'myDay');
    fixture.detectChanges();

    findButton('Eliminar')?.click();
    fixture.detectChanges();

    expect(repository.data.goals.map(goal => goal.id)).toEqual(['g2']);
  });

  it('no elimina un objetivo si el usuario cancela', () => {
    vi.spyOn(window, 'confirm').mockReturnValue(false);
    fixture.componentRef.setInput('smartList', 'myDay');
    fixture.detectChanges();

    findButton('Eliminar')?.click();
    fixture.detectChanges();

    expect(repository.data.goals).toHaveLength(2);
  });

  it('añade un objetivo a "Mi día" desde la lista', () => {
    fixture.componentRef.setInput('listId', 'l2');
    fixture.detectChanges();

    findButton('Añadir a Mi día')?.click();
    fixture.detectChanges();

    expect(repository.data.goals.find(goal => goal.id === 'g2')?.myDayDate).toBe(todayIso());
    expect(findButton('Quitar de Mi día')).toBeDefined();
  });

  it('muestra las subtareas añadidas a "Mi día" junto con el objetivo al que pertenecen', () => {
    const store = TestBed.inject(GoalStore);
    store.addSubtask('g2', 'Redactar propuesta');
    store.toggleSubtaskMyDay('g2', store.goals().find(goal => goal.id === 'g2')?.subtasks[0].id ?? '');

    fixture.componentRef.setInput('smartList', 'myDay');
    fixture.detectChanges();

    expect(element.textContent).toContain('Redactar propuesta');
    expect(element.textContent).toContain('Del trabajo');
    expect(fixture.componentInstance['pendingCount']()).toBe(2);
  });

  it('muestra el cierre del día con lo que quedó pendiente ayer en "Mi día"', () => {
    const yesterday = previousDayIso(todayIso());
    const store = TestBed.inject(GoalStore);
    store.addGoal({ listId: 'l1', title: 'Quedó pendiente ayer' });
    const pendingYesterday = store.goals().find(goal => goal.title === 'Quedó pendiente ayer');
    if (pendingYesterday) {
      store.toggleMyDay(pendingYesterday.id, yesterday);
    }
    store.addDayItem({ title: 'Evento de ayer', time: '09:00' }, yesterday);

    fixture.componentRef.setInput('smartList', 'myDay');
    fixture.detectChanges();

    expect(element.textContent).toContain('Cierre del día');
    expect(element.textContent).toContain('Quedaron 2 tareas pendientes');
    expect(element.textContent).toContain('Quedó pendiente ayer');
    expect(element.textContent).toContain('Evento de ayer');
  });

  it('oculta el cierre del día después de cerrarlo y recuerda el cierre por fecha', () => {
    const yesterday = previousDayIso(todayIso());
    const store = TestBed.inject(GoalStore);
    store.addGoal({ listId: 'l1', title: 'Pendiente de ayer' });
    const goal = store.goals().find(item => item.title === 'Pendiente de ayer');
    if (goal) {
      store.toggleMyDay(goal.id, yesterday);
    }

    fixture.componentRef.setInput('smartList', 'myDay');
    fixture.detectChanges();
    findButton('Entendido')?.click();
    fixture.detectChanges();

    expect(element.textContent).not.toContain('Cierre del día');
    expect(localStorage.getItem(DAY_REVIEW_STORAGE_KEY)).toBe(yesterday);
  });

  it('no muestra el cierre del día si no hubo pendientes ayer', () => {
    fixture.componentRef.setInput('smartList', 'myDay');
    fixture.detectChanges();

    expect(element.textContent).not.toContain('Cierre del día');
  });

  it('no muestra el cierre del día en listas que no son "Mi día"', () => {
    const yesterday = previousDayIso(todayIso());
    const store = TestBed.inject(GoalStore);
    store.addGoal({ listId: 'l1', title: 'Pendiente de ayer' });
    const goal = store.goals().find(item => item.title === 'Pendiente de ayer');
    if (goal) {
      store.toggleMyDay(goal.id, yesterday);
    }

    fixture.componentRef.setInput('listId', 'l1');
    fixture.detectChanges();

    expect(element.textContent).not.toContain('Cierre del día');
  });

  it('mantiene el cierre del día cerrado al recargar la vista', () => {
    const yesterday = previousDayIso(todayIso());
    const store = TestBed.inject(GoalStore);
    store.addGoal({ listId: 'l1', title: 'Pendiente de ayer' });
    const goal = store.goals().find(item => item.title === 'Pendiente de ayer');
    if (goal) {
      store.toggleMyDay(goal.id, yesterday);
    }

    TestBed.inject(DayReviewService).dismiss(yesterday);
    fixture.componentRef.setInput('smartList', 'myDay');
    fixture.detectChanges();

    expect(element.textContent).not.toContain('Cierre del día');
  });

  it('muestra la rama completa de una subtarea anidada en "Mi día"', () => {
    const store = TestBed.inject(GoalStore);
    store.addSubtask('g2', 'Aumento de sueldo');
    const parentId = store.goals().find(goal => goal.id === 'g2')?.subtasks[0].id ?? '';
    store.addSubtask('g2', 'Preparar negociación', parentId);
    const childId = store.goals().find(goal => goal.id === 'g2')?.subtasks[0].subtasks[0].id ?? '';
    store.toggleSubtaskMyDay('g2', childId);

    fixture.componentRef.setInput('smartList', 'myDay');
    fixture.detectChanges();

    expect(element.textContent).toContain('Del trabajo › Aumento de sueldo');
  });

  it('marcar una subtarea en "Mi día" no la completa en la lista del objetivo', () => {
    const store = TestBed.inject(GoalStore);
    store.addSubtask('g2', 'Hacer ejercicio');
    const subtaskId = store.goals().find(goal => goal.id === 'g2')?.subtasks[0].id ?? '';
    store.toggleSubtaskMyDay('g2', subtaskId);

    fixture.componentRef.setInput('smartList', 'myDay');
    fixture.detectChanges();
    element.querySelector<HTMLInputElement>('input[aria-label="Hecha hoy: Hacer ejercicio"]')?.click();
    fixture.detectChanges();

    const subtask = repository.data.goals.find(goal => goal.id === 'g2')?.subtasks[0];
    expect(subtask?.myDayDoneDate).toBe(todayIso());
    expect(subtask?.done).toBe(false);
    expect(fixture.componentInstance['pendingCount']()).toBe(1);
  });

  it('quita una subtarea de "Mi día" desde la vista', () => {
    const store = TestBed.inject(GoalStore);
    store.addSubtask('g2', 'Redactar propuesta');
    const subtaskId = store.goals().find(goal => goal.id === 'g2')?.subtasks[0].id ?? '';
    store.toggleSubtaskMyDay('g2', subtaskId);

    fixture.componentRef.setInput('smartList', 'myDay');
    fixture.detectChanges();
    element.querySelector<HTMLButtonElement>('button[aria-label="Quitar de Mi día Redactar propuesta"]')?.click();
    fixture.detectChanges();

    expect(repository.data.goals.find(goal => goal.id === 'g2')?.subtasks[0].myDayDate).toBeNull();
    expect(element.textContent).not.toContain('Redactar propuesta');
  });

  it('elimina la lista actual y sus objetivos', () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    fixture.componentRef.setInput('listId', 'l2');
    fixture.detectChanges();

    findButton('Eliminar lista')?.click();
    fixture.detectChanges();

    expect(repository.data.lists.map(list => list.id)).toEqual(['l1']);
    expect(repository.data.goals.map(goal => goal.id)).toEqual(['g1']);
  });

  it('renombra la lista actual', () => {
    fixture.componentRef.setInput('listId', 'l1');
    fixture.detectChanges();

    findButton('Renombrar')?.click();
    fixture.detectChanges();
    setInputValue('input[aria-label="Nombre de la lista"]', 'Casa');
    element.querySelector('input[aria-label="Nombre de la lista"]')?.closest('form')?.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(repository.data.lists.find(list => list.id === 'l1')?.name).toBe('Casa');
  });

  describe('filtros y orden', () => {
    function selectOption(selector: string, value: string): void {
      const select = element.querySelector<HTMLSelectElement>(selector);
      if (!select) {
        throw new Error(`No se encontró ${selector}`);
      }
      select.value = value;
      select.dispatchEvent(new Event('change'));
      fixture.detectChanges();
    }

    it('filtra los objetivos por estado', () => {
      const store = TestBed.inject(GoalStore);
      store.addGoal({ listId: 'l2', title: 'Zeta', priority: 'low' });
      store.toggleCompleted('g2');
      fixture.componentRef.setInput('listId', 'l2');
      fixture.detectChanges();

      selectOption('#filter-status', 'pending');

      expect(renderedItems()).toHaveLength(1);
      expect(renderedItems()[0]).toContain('Zeta');
    });

    it('ordena los objetivos por título', () => {
      const store = TestBed.inject(GoalStore);
      store.addGoal({ listId: 'l2', title: 'Zeta', priority: 'low' });
      store.addGoal({ listId: 'l2', title: 'Alfa', priority: 'low' });
      fixture.componentRef.setInput('listId', 'l2');
      fixture.detectChanges();

      selectOption('#sort-goals', 'title');

      expect(renderedItems().map(item => item.match(/Alfa|Del trabajo|Zeta/)?.[0])).toEqual([
        'Alfa',
        'Del trabajo',
        'Zeta'
      ]);
    });

    it('muestra un mensaje cuando ningún objetivo coincide con los filtros', () => {
      TestBed.inject(GoalStore).toggleCompleted('g2');
      fixture.componentRef.setInput('listId', 'l2');
      fixture.detectChanges();

      selectOption('#filter-status', 'pending');

      expect(element.textContent).toContain('Ningún objetivo coincide con los filtros.');
    });

    it('limpia los filtros sin cambiar el orden', () => {
      const store = TestBed.inject(GoalStore);
      store.addGoal({ listId: 'l2', title: 'Zeta', priority: 'low' });
      store.toggleCompleted('g2');
      fixture.componentRef.setInput('listId', 'l2');
      fixture.detectChanges();

      selectOption('#sort-goals', 'title');
      selectOption('#filter-status', 'completed');
      expect(renderedItems()).toHaveLength(1);

      findButton('Limpiar filtros')?.click();
      fixture.detectChanges();

      expect(element.querySelector<HTMLSelectElement>('#filter-status')?.value).toBe('all');
      expect(element.querySelector<HTMLSelectElement>('#sort-goals')?.value).toBe('title');
      expect(renderedItems()).toHaveLength(2);
      expect(findButton('Limpiar filtros')).toBeUndefined();
    });

    it('no muestra la barra de filtros si la vista no tiene objetivos', () => {
      fixture.componentRef.setInput('listId', 'inexistente');
      fixture.detectChanges();

      expect(element.querySelector('#filter-status')).toBeNull();
    });
  });
});
