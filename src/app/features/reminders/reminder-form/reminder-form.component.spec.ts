import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ReminderFormComponent } from './reminder-form.component';

describe('ReminderFormComponent', () => {
  let fixture: ComponentFixture<ReminderFormComponent>;
  let element: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [ReminderFormComponent] });
    fixture = TestBed.createComponent(ReminderFormComponent);
    element = fixture.nativeElement as HTMLElement;
  });

  function setInputValue(selector: string, value: string): void {
    const input = element.querySelector<HTMLInputElement>(selector);
    if (!input) {
      throw new Error(`No se encontró ${selector}`);
    }
    input.value = value;
    input.dispatchEvent(new Event('input'));
  }

  function submit(): void {
    element.querySelector('form')?.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
  }

  it('emite el recordatorio sin fecha y hora cuando el campo está vacío', () => {
    const spy = vi.fn();
    fixture.componentInstance.submitted.subscribe(spy);
    fixture.detectChanges();

    setInputValue('#reminder-title', '  Llamar al banco  ');
    submit();

    expect(spy).toHaveBeenCalledWith({ title: 'Llamar al banco', remindAt: null });
  });

  it('emite la fecha y hora cuando se completan', () => {
    const spy = vi.fn();
    fixture.componentInstance.submitted.subscribe(spy);
    fixture.detectChanges();

    setInputValue('#reminder-title', 'Pagar factura');
    setInputValue('#reminder-remind-at', '2026-03-10T18:30');
    submit();

    expect(spy).toHaveBeenCalledWith({ title: 'Pagar factura', remindAt: '2026-03-10T18:30' });
  });

  it('no emite el recordatorio si el título está vacío', () => {
    const spy = vi.fn();
    fixture.componentInstance.submitted.subscribe(spy);
    fixture.detectChanges();

    submit();

    expect(spy).not.toHaveBeenCalled();
  });

  it('carga un recordatorio existente sin fecha y hora', () => {
    fixture.componentRef.setInput('reminder', {
      id: 'r1',
      title: 'Recordatorio sin fecha',
      remindAt: null,
      done: false,
      createdAt: '2026-01-01T00:00:00.000Z'
    });
    fixture.detectChanges();

    expect(element.querySelector<HTMLInputElement>('#reminder-title')?.value).toBe('Recordatorio sin fecha');
    expect(element.querySelector<HTMLInputElement>('#reminder-remind-at')?.value).toBe('');
  });
});
