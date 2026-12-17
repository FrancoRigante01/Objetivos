import { DOCUMENT } from '@angular/common';
import { Injectable, inject, signal } from '@angular/core';

export const DAY_REVIEW_STORAGE_KEY = 'objetivos:day-review-dismissed';

@Injectable({ providedIn: 'root' })
export class DayReviewService {
  private readonly document = inject(DOCUMENT);
  private readonly window = this.document.defaultView;
  private readonly dismissed = signal<string | null>(this.readDismissedDate());

  readonly dismissedDate = this.dismissed.asReadonly();

  dismiss(date: string): void {
    this.dismissed.set(date);
    try {
      this.window?.localStorage.setItem(DAY_REVIEW_STORAGE_KEY, date);
    } catch {
      // Si el navegador bloquea el almacenamiento, el cierre sigue funcionando en esta sesión.
    }
  }

  private readDismissedDate(): string | null {
    try {
      return this.window?.localStorage.getItem(DAY_REVIEW_STORAGE_KEY) ?? null;
    } catch {
      return null;
    }
  }
}
