import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="toast-stack" aria-live="polite">
      <div *ngFor="let toast of toastService.toasts()" class="toast" [class]="toast.kind">
        <span class="toast-dot"></span>
        <span class="toast-msg">{{ toast.message }}</span>
        <button type="button" class="toast-close" (click)="toastService.dismiss(toast.id)" aria-label="Dismiss">×</button>
      </div>
    </div>
  `,
  styles: [`
    .toast-stack {
      position: fixed;
      bottom: 1.25rem;
      right: 1.25rem;
      display: flex;
      flex-direction: column;
      gap: 0.55rem;
      z-index: 200;
      max-width: 390px;
      width: calc(100vw - 2.5rem);
      pointer-events: none;
    }

    .toast {
      pointer-events: auto;
      display: flex;
      align-items: center;
      gap: 0.65rem;
      background: #0f172a;
      color: #f8fafc;
      padding: 0.78rem 0.95rem;
      border-radius: var(--radius-sm);
      box-shadow: var(--shadow-lg);
      font-size: 0.85rem;
      line-height: 1.35;
      border: 1px solid rgba(255, 255, 255, 0.08);
      animation: toastIn 0.18s ease-out;

      &.success .toast-dot { background: #34d399; }
      &.error {
        background: #7f1d1d;
        border-color: rgba(254, 202, 202, 0.25);
        .toast-dot { background: #fca5a5; }
      }
      &.info .toast-dot { background: #38bdf8; }
    }

    .toast-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      flex-shrink: 0;
    }

    .toast-msg {
      flex: 1;
    }

    .toast-close {
      background: transparent;
      border: none;
      color: rgba(248, 250, 252, 0.7);
      font-size: 1.1rem;
      line-height: 1;
      cursor: pointer;
      padding: 0 0.2rem;

      &:hover {
        color: #ffffff;
      }
    }

    @keyframes toastIn {
      from { opacity: 0; transform: translateY(10px); }
      to { opacity: 1; transform: translateY(0); }
    }
  `]
})
export class ToastContainerComponent {
  readonly toastService = inject(ToastService);
}
