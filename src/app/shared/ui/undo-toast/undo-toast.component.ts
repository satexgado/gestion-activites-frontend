import { Component, inject } from '@angular/core';
import { UndoToastService } from './undo-toast.service';

/**
 * Single, app-wide "Undo" toast — mounted once in app.html, driven entirely
 * by UndoToastService's state signal so call sites never place
 * <app-undo-toast> in their own templates (see ConfirmDialogComponent for
 * the identical single-instance pattern).
 */
@Component({
  selector: 'app-undo-toast',
  imports: [],
  templateUrl: './undo-toast.component.html',
  styleUrl: './undo-toast.component.scss',
})
export class UndoToastComponent {
  protected readonly service = inject(UndoToastService);

  protected undo(): void {
    this.service.undo();
  }

  protected dismiss(): void {
    this.service.dismiss();
  }

  protected onMouseEnter(): void {
    this.service.pause();
  }

  protected onMouseLeave(): void {
    this.service.resume();
  }
}
