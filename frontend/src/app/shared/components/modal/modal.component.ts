import { Component, EventEmitter, HostListener, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-modal',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div *ngIf="open" class="modal-backdrop" (click)="onBackdropClick($event)">
      <div class="modal-panel" [class.wide]="size === 'lg'" [class.narrow]="size === 'sm'" role="dialog" aria-modal="true" [attr.aria-label]="title">
        <div class="modal-header">
          <div>
            <h3>{{ title }}</h3>
            <p *ngIf="subtitle" class="modal-subtitle">{{ subtitle }}</p>
          </div>
          <button type="button" class="close-btn" (click)="closed.emit()" aria-label="Close modal">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
              <path d="M18 6L6 18M6 6l12 12"/>
            </svg>
          </button>
        </div>
        <div class="modal-body">
          <ng-content></ng-content>
        </div>
        <div class="modal-footer" *ngIf="showFooter">
          <ng-content select="[modal-footer]"></ng-content>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .modal-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(15, 23, 42, 0.48);
      backdrop-filter: blur(3px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 1.25rem;
      z-index: 100;
      animation: fadeIn 0.14s ease-out;
    }

    .modal-panel {
      width: 100%;
      max-width: 600px;
      max-height: 90vh;
      background: #ffffff;
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-lg);
      box-shadow: var(--shadow-lg);
      display: flex;
      flex-direction: column;
      overflow: hidden;
      animation: slideUp 0.16s ease-out;

      &.wide { max-width: 720px; }
      &.narrow { max-width: 440px; }
    }

    .modal-header {
      padding: 1.2rem 1.4rem;
      border-bottom: 1px solid var(--border-subtle);
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 1rem;

      h3 {
        font-size: 1.08rem;
        font-weight: 700;
        color: var(--text-main);
        letter-spacing: -0.015em;
      }

      .modal-subtitle {
        font-size: 0.82rem;
        color: var(--text-muted);
        margin-top: 0.2rem;
      }
    }

    .close-btn {
      background: transparent;
      border: none;
      color: var(--text-muted);
      width: 32px;
      height: 32px;
      border-radius: var(--radius-sm);
      display: grid;
      place-items: center;
      cursor: pointer;
      flex-shrink: 0;
      transition: background 0.15s ease, color 0.15s ease;

      &:hover {
        background: #f1f5f9;
        color: var(--text-main);
      }
    }

    .modal-body {
      padding: 1.35rem 1.4rem;
      overflow-y: auto;
    }

    .modal-footer {
      padding: 0.95rem 1.4rem;
      border-top: 1px solid var(--border-subtle);
      background: var(--bg-subtle);
      display: flex;
      justify-content: flex-end;
      align-items: center;
      gap: 0.65rem;
    }

    @keyframes fadeIn {
      from { opacity: 0; }
      to { opacity: 1; }
    }

    @keyframes slideUp {
      from { opacity: 0; transform: translateY(8px) scale(0.985); }
      to { opacity: 1; transform: translateY(0) scale(1); }
    }
  `]
})
export class ModalComponent {
  @Input() open = false;
  @Input() title = '';
  @Input() subtitle = '';
  @Input() size: 'sm' | 'md' | 'lg' = 'md';
  @Input() showFooter = true;
  @Output() closed = new EventEmitter<void>();

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.open) {
      this.closed.emit();
    }
  }

  onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.closed.emit();
    }
  }
}
