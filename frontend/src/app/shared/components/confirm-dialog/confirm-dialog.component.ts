import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ModalComponent } from '../modal/modal.component';

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [CommonModule, ModalComponent],
  template: `
    <app-modal [open]="open" [title]="title" size="sm" (closed)="cancelled.emit()">
      <p class="confirm-text">{{ message }}</p>
      <div *ngIf="errorMessage" class="form-banner-error confirm-error">{{ errorMessage }}</div>
      <div modal-footer>
        <button type="button" class="btn-ghost" [disabled]="busy" (click)="cancelled.emit()">Cancel</button>
        <button type="button" class="btn-danger" [disabled]="busy" (click)="confirmed.emit()">
          {{ busy ? 'Deleting...' : confirmLabel }}
        </button>
      </div>
    </app-modal>
  `,
  styles: [`
    .confirm-text {
      font-size: 0.9rem;
      color: var(--text-secondary);
      line-height: 1.55;
    }

    .confirm-error {
      margin-top: 1rem;
      margin-bottom: 0;
    }
  `]
})
export class ConfirmDialogComponent {
  @Input() open = false;
  @Input() title = 'Confirm deletion';
  @Input() message = 'This action cannot be undone.';
  @Input() confirmLabel = 'Delete';
  @Input() busy = false;
  @Input() errorMessage = '';
  @Output() confirmed = new EventEmitter<void>();
  @Output() cancelled = new EventEmitter<void>();
}
