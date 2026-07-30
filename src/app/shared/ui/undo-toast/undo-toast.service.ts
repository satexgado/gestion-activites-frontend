import { Injectable, signal } from '@angular/core';

interface UndoToastState {
  message: string;
  onUndo: () => void;
  durationMs: number;
  id: number;
}

/**
 * Global, single-instance "Undo" toast — architecture cloned from
 * ConfirmDialogService (signal-driven state, one <app-undo-toast> mounted in
 * app.html) but fire-and-forget: nothing blocks on the user's decision, the
 * destructive action has already happened server-side (soft-delete) by the
 * time this shows. Call showUndo() right after a successful delete; the
 * backing row is only hard-deleted later by the scheduled trash:purge
 * command, well past this toast's own on-screen duration.
 */
@Injectable({ providedIn: 'root' })
export class UndoToastService {
  readonly state = signal<UndoToastState | null>(null);
  readonly paused = signal(false);

  private nextId = 0;
  private timeoutHandle: ReturnType<typeof setTimeout> | null = null;
  private remainingMs = 0;
  private segmentStartedAt = 0;

  /** @param durationMs How long the toast stays visible — 5000 to 7000ms per spec, defaults to 6000. */
  showUndo(message: string, onUndo: () => void, durationMs = 6000): void {
    if (this.timeoutHandle) {
      clearTimeout(this.timeoutHandle);
    }

    const id = ++this.nextId;
    this.state.set({ message, onUndo, durationMs, id });
    this.paused.set(false);
    this.remainingMs = durationMs;
    this.armTimer();
  }

  /** Called on mouseenter — freezes the auto-dismiss so a toast being read never disappears mid-decision. */
  pause(): void {
    if (this.paused() || !this.state()) {
      return;
    }
    this.paused.set(true);
    if (this.timeoutHandle) {
      clearTimeout(this.timeoutHandle);
      this.timeoutHandle = null;
    }
    this.remainingMs = Math.max(0, this.remainingMs - (Date.now() - this.segmentStartedAt));
  }

  /** Called on mouseleave — resumes the countdown from exactly where pause() left it. */
  resume(): void {
    if (!this.paused()) {
      return;
    }
    this.paused.set(false);
    this.armTimer();
  }

  private armTimer(): void {
    this.segmentStartedAt = Date.now();
    const id = this.state()?.id;
    this.timeoutHandle = setTimeout(() => {
      if (this.state()?.id === id) {
        this.state.set(null);
      }
    }, this.remainingMs);
  }

  /** Called by UndoToastComponent's "Annuler" button. */
  undo(): void {
    const current = this.state();
    if (!current) {
      return;
    }
    this.clearTimer();
    this.state.set(null);
    current.onUndo();
  }

  /** Called by UndoToastComponent's dismiss button — lets the action stand. */
  dismiss(): void {
    this.clearTimer();
    this.state.set(null);
  }

  private clearTimer(): void {
    if (this.timeoutHandle) {
      clearTimeout(this.timeoutHandle);
      this.timeoutHandle = null;
    }
  }
}
