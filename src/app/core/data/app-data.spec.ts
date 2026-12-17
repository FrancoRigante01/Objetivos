import { APP_DATA_VERSION, AppData, parseAppData, serializeAppData } from './app-data';

const INVALID = 'El archivo no es una copia válida de Objetivos.';

const DATA: AppData = {
  version: APP_DATA_VERSION,
  lists: [{ id: 'l1', name: 'Personal', createdAt: '2026-01-01T00:00:00.000Z' }],
  goals: [
    {
      id: 'g1',
      listId: 'l1',
      title: 'Aumentar ingresos',
      description: 'Plan anual',
      dueDate: '2026-12-31',
      priority: 'high',
      completed: false,
      completedAt: null,
      myDayDate: null,
      subtasks: [
        {
          id: 's1',
          title: 'Aumento de sueldo',
          done: false,
          collapsed: true,
          subtasks: [
            {
              id: 's2',
              title: 'Preparar negociación',
              done: false,
              subtasks: [{ id: 's3', title: 'Reunir datos del mercado', done: true, subtasks: [] }]
            }
          ]
        }
      ],
      createdAt: '2026-01-01T00:00:00.000Z',
      kind: 'one-off',
      routine: null
    }
  ],
  reminders: [
    { id: 'r1', title: 'Renovar seguro', remindAt: '2026-06-01T09:30', done: false, createdAt: '2026-01-01T00:00:00.000Z' }
  ],
  dayItems: []
};

describe('app-data', () => {
  it('recupera exactamente los datos exportados, incluidas las subtareas anidadas y los recordatorios', () => {
    expect(parseAppData(serializeAppData(DATA))).toEqual(DATA);
  });

  it('recupera recordatorios con y sin fecha y hora', () => {
    const withReminders = {
      ...DATA,
      reminders: [
        ...DATA.reminders,
        { id: 'r2', title: 'Llamar al banco', remindAt: null, done: false, createdAt: '2026-01-01T00:00:00.000Z' }
      ]
    };

    expect(parseAppData(serializeAppData(withReminders))).toEqual(withReminders);
  });

  it('recupera los elementos de "Mi día" con y sin hora', () => {
    const withItems = {
      ...DATA,
      dayItems: [
        { id: 'd1', title: 'Reunión con Ana', date: '2026-06-01', time: '10:30', done: false, createdAt: '2026-06-01T08:00:00.000Z' },
        { id: 'd2', title: 'Llamar al banco', date: '2026-06-01', time: null, done: true, createdAt: '2026-06-01T08:05:00.000Z' }
      ]
    };

    expect(parseAppData(serializeAppData(withItems))).toEqual(withItems);
  });

  it('rechaza elementos de "Mi día" con campos inválidos', () => {
    const broken = {
      ...DATA,
      dayItems: [{ id: 'd1', title: 'Reunión', date: '2026-06-01', time: 1030, done: false, createdAt: '2026-06-01T08:00:00.000Z' }]
    };
    expect(() => parseAppData(JSON.stringify(broken))).toThrowError(INVALID);
  });

  it('migra copias de la versión 5 añadiendo elementos de "Mi día" vacíos', () => {
    const legacy = { version: 5, lists: DATA.lists, goals: DATA.goals, reminders: DATA.reminders };

    const data = parseAppData(JSON.stringify(legacy));

    expect(data).toEqual({ ...DATA, dayItems: [] });
  });

  it('rechaza recordatorios con campos inválidos', () => {
    const broken = structuredClone(DATA);
    (broken.reminders[0] as unknown as Record<string, unknown>)['done'] = 'no';
    expect(() => parseAppData(JSON.stringify(broken))).toThrowError(INVALID);
  });

  it('migra copias de la versión 3 añadiendo una lista de recordatorios vacía', () => {
    const legacy = { version: 3, lists: DATA.lists, goals: DATA.goals };

    const data = parseAppData(JSON.stringify(legacy));

    expect(data).toEqual({ version: APP_DATA_VERSION, lists: DATA.lists, goals: DATA.goals, reminders: [], dayItems: [] });
  });

  it('migra copias de la versión 4 marcando los objetivos existentes como puntuales', () => {
    const { kind, routine, ...goalWithoutRoutine } = DATA.goals[0];
    const legacy = { version: 4, lists: DATA.lists, goals: [goalWithoutRoutine], reminders: DATA.reminders };

    const data = parseAppData(JSON.stringify(legacy));

    expect(kind).toBe('one-off');
    expect(routine).toBeNull();
    expect(data).toEqual(DATA);
  });

  it('rechaza rutinas con una racha inválida', () => {
    const broken = structuredClone(DATA);
    const goal = broken.goals[0] as unknown as Record<string, unknown>;
    goal['kind'] = 'routine';
    goal['routine'] = { count: 'x', bestCount: 0, lastCountedAt: null };
    expect(() => parseAppData(JSON.stringify(broken))).toThrowError(INVALID);
  });

  it('rechaza texto que no es JSON', () => {
    expect(() => parseAppData('{no-es-json')).toThrowError(INVALID);
  });

  it('rechaza una estructura incorrecta', () => {
    const broken = JSON.stringify({ version: APP_DATA_VERSION, lists: 'no', goals: [] });
    expect(() => parseAppData(broken)).toThrowError(INVALID);
  });

  it('rechaza objetivos con campos inválidos', () => {
    const broken = structuredClone(DATA);
    (broken.goals[0] as unknown as Record<string, unknown>)['priority'] = 'urgent';
    expect(() => parseAppData(JSON.stringify(broken))).toThrowError(INVALID);
  });

  it('rechaza subtareas anidadas con campos inválidos', () => {
    const broken = structuredClone(DATA);
    (broken.goals[0].subtasks[0].subtasks[0].subtasks[0] as unknown as Record<string, unknown>)['done'] = 'sí';
    expect(() => parseAppData(JSON.stringify(broken))).toThrowError(INVALID);
  });

  it('migra copias de la versión 1 a la estructura actual', () => {
    const legacy = {
      version: 1,
      lists: DATA.lists,
      goals: [{ ...DATA.goals[0], subtasks: [{ id: 's1', title: 'Subtarea', done: false }] }]
    };

    const data = parseAppData(JSON.stringify(legacy));

    expect(data.version).toBe(APP_DATA_VERSION);
    expect(data.goals[0].subtasks).toEqual([{ id: 's1', title: 'Subtarea', done: false, subtasks: [] }]);
  });

  it('migra copias de la versión 2 convirtiendo las tareas en subtareas', () => {
    const legacy = {
      version: 2,
      lists: DATA.lists,
      goals: [
        {
          ...DATA.goals[0],
          subtasks: [
            {
              id: 's1',
              title: 'Aumento de sueldo',
              done: false,
              tasks: [{ id: 't1', title: 'Preparar negociación', done: true }]
            }
          ]
        }
      ]
    };

    const data = parseAppData(JSON.stringify(legacy));

    expect(data.goals[0].subtasks).toEqual([
      {
        id: 's1',
        title: 'Aumento de sueldo',
        done: false,
        subtasks: [{ id: 't1', title: 'Preparar negociación', done: true, subtasks: [] }]
      }
    ]);
  });
});
