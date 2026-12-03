import { Component, output } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';

import { notBlank } from '../../../core/forms/validators';
import { DayItemDraft } from '../../../core/models/goal.model';

const TITLE_MAX_LENGTH = 120;

@Component({
  selector: 'app-day-item-form',
  imports: [ReactiveFormsModule],
  templateUrl: './day-item-form.component.html'
})
export class DayItemFormComponent {
  readonly submitted = output<DayItemDraft>();
  readonly cancelled = output<void>();

  protected readonly form = new FormGroup({
    title: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, notBlank, Validators.maxLength(TITLE_MAX_LENGTH)]
    }),
    time: new FormControl('', { nonNullable: true })
  });

  protected titleError(): string {
    return this.form.controls.title.hasError('maxlength')
      ? `Máximo ${TITLE_MAX_LENGTH} caracteres.`
      : 'El título es obligatorio.';
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const value = this.form.getRawValue();
    this.submitted.emit({ title: value.title.trim(), time: value.time || null });
  }
}
