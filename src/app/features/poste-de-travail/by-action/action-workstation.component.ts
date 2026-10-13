import { Component, HostListener, computed, inject, input, signal, viewChild } from '@angular/core';
import { ActionQueueService } from '../data/action-queue.service';
import { ActionFocusComponent } from './action-focus.component';
import { PRIMARY_ACTION_LABELS } from './action-labels';
import { EmptyStateComponent } from '../../../shared/ui/empty-state/empty-state.component';
import { ModalShellComponent } from '../../../shared/ui/modal-shell/modal-shell.component';
import { NotificationService } from '../../../core/services/notification.service';
import {
  ActionQueueId,
  ActionQueueItem,
  ActionQueueMissingDocument,
  ActionQueueSummary,
  ActionQueueValidateDocument,
} from '../../../core/models/dossier/action-queue.model';
import { adjacentPendingKey, nextPendingKey, queueProgress } from '../../../core/utils/action-queue-state.util';
import { LATE_AFTER_DAYS, daysSince } from '../../../core/utils/dossier-row-view.util';
import { formatFcfa } from '../../../core/utils/currency.util';

interface QueueStyle {
  icon: string;
  tone: 'accent' | 'warning';
}

const QUEUE_STYLES: Record<ActionQueueId, QueueStyle> = {
  valider_pieces: { icon: 'fas fa-check-double', tone: 'accent' },
  ajouter_pieces: { icon: 'fas fa-file-upload', tone: 'warning' },
  confirmer_prix: { icon: 'fas fa-tag', tone: 'warning' },
  enregistrer_paiement: { icon: 'fas fa-hand-holding-usd', tone: 'warning' },
  etape_suivante: { icon: 'fas fa-arrow-right', tone: 'accent' },
};

/**
 * "Poste de travail — Par action": work the dossiers queue by queue instead of dossier by dossier.
 * Wide: queues | items | "Enchaîner" panel. Compact: queue chips + item list, the "Enchaîner"
 * panel opens as a bottom sheet. State is local to this screen — the server (DossierActionQueueController)
 * decides which queue a dossier belongs to, and a dossier moves to its next queue by itself once
 * the current action is done.
 */
@Component({
  selector: 'app-action-workstation',
  imports: [ActionFocusComponent, EmptyStateComponent, ModalShellComponent],
  templateUrl: './action-workstation.component.html',
  styleUrl: './action-workstation.component.scss',
})
export class ActionWorkstationComponent {
  private readonly queueService = inject(ActionQueueService);
  private readonly notifications = inject(NotificationService);

  /** Driven by the host page's measured width (see PosteDeTravailPageComponent). */
  readonly compact = input(false);

  private readonly focus = viewChild(ActionFocusComponent);

  protected readonly formatFcfa = formatFcfa;
  protected readonly primaryLabels = PRIMARY_ACTION_LABELS;
  protected readonly lateAfterDays = LATE_AFTER_DAYS;

  protected readonly queues = signal<ActionQueueSummary[]>([]);
  protected readonly loadingQueues = signal(true);
  protected readonly queuesFailed = signal(false);

  protected readonly selectedId = signal<ActionQueueId | null>(null);
  protected readonly items = signal<ActionQueueItem[]>([]);
  protected readonly itemsTotal = signal(0);
  protected readonly itemsCapped = signal(false);
  protected readonly loadingItems = signal(false);

  protected readonly currentKey = signal<string | null>(null);
  protected readonly treated = signal<ReadonlySet<string>>(new Set());
  protected readonly skipped = signal<ReadonlySet<string>>(new Set());
  protected readonly sheetOpen = signal(false);

  protected readonly selectedQueue = computed(() => this.queues().find((q) => q.id === this.selectedId()) ?? null);
  protected readonly keys = computed(() => this.items().map((item) => item.key));
  protected readonly current = computed(() => this.items().find((item) => item.key === this.currentKey()) ?? null);
  protected readonly currentPosition = computed(() => this.keys().indexOf(this.currentKey() ?? '') + 1);
  protected readonly progress = computed(() => queueProgress(this.keys(), this.treated()));
  protected readonly allDone = computed(() => this.items().length > 0 && this.progress().done === this.items().length);

  constructor() {
    this.loadQueues(true);
  }

  protected styleOf(id: ActionQueueId): QueueStyle {
    return QUEUE_STYLES[id];
  }

  // ---- Loading ----

  private loadQueues(selectInitial: boolean): void {
    this.queueService.queues().subscribe({
      next: (queues) => {
        this.queues.set(queues);
        this.loadingQueues.set(false);
        this.queuesFailed.set(false);
        const stillThere = queues.some((q) => q.id === this.selectedId());
        if (selectInitial || !stillThere) {
          const first = queues.find((q) => q.count > 0) ?? queues[0];
          if (first) {
            this.selectQueue(first.id);
          } else {
            this.selectedId.set(null);
            this.items.set([]);
          }
        }
      },
      error: () => {
        this.loadingQueues.set(false);
        // A failed silent refresh keeps what is on screen; only the initial load shows the error state.
        if (this.queues().length === 0) {
          this.queuesFailed.set(true);
        }
      },
    });
  }

  protected retry(): void {
    this.loadingQueues.set(true);
    this.queuesFailed.set(false);
    this.loadQueues(true);
  }

  protected selectQueue(id: ActionQueueId): void {
    this.selectedId.set(id);
    this.treated.set(new Set());
    this.skipped.set(new Set());
    this.sheetOpen.set(false);
    this.loadItems(id);
  }

  private loadItems(id: ActionQueueId): void {
    this.loadingItems.set(true);
    this.queueService.items(id).subscribe({
      next: (response) => {
        if (this.selectedId() !== id) return;
        this.items.set(response.data);
        this.itemsTotal.set(response.meta.total);
        this.itemsCapped.set(response.meta.capped);
        this.currentKey.set(nextPendingKey(this.keys(), null, this.treated(), this.skipped()));
        this.loadingItems.set(false);
      },
      error: () => {
        if (this.selectedId() !== id) return;
        this.items.set([]);
        this.currentKey.set(null);
        this.loadingItems.set(false);
        this.notifications.error('Impossible de charger cette file.');
      },
    });
  }

  /** Reload the current queue from scratch (after a conflict, or on demand). */
  protected refresh(): void {
    const id = this.selectedId();
    if (id === null) return;
    this.treated.set(new Set());
    this.skipped.set(new Set());
    this.loadQueues(false);
    this.loadItems(id);
  }

  // ---- Working through the queue ----

  protected openItem(item: ActionQueueItem): void {
    this.currentKey.set(item.key);
    if (this.compact()) {
      this.sheetOpen.set(true);
    }
  }

  protected startWorking(): void {
    const key = nextPendingKey(this.keys(), null, this.treated(), this.skipped());
    this.currentKey.set(key);
    if (key !== null) {
      this.sheetOpen.set(true);
    }
  }

  protected onCompleted(): void {
    const key = this.currentKey();
    if (key === null) return;
    const treated = new Set(this.treated()).add(key);
    this.treated.set(treated);
    this.moveOn(key, treated);
    // The dossier may now belong to another queue — refresh every count without disturbing the screen.
    this.loadQueues(false);
  }

  protected onSkipped(): void {
    const key = this.currentKey();
    if (key === null) return;
    const skipped = new Set(this.skipped()).add(key);
    this.skipped.set(skipped);
    this.moveOn(key, this.treated(), skipped);
  }

  private moveOn(fromKey: string, treated: ReadonlySet<string>, skipped: ReadonlySet<string> = this.skipped()): void {
    const next = nextPendingKey(this.keys(), fromKey, treated, skipped);
    this.currentKey.set(next);
    if (next === null) {
      this.sheetOpen.set(false);
    }
  }

  // ---- Keyboard: Ctrl+Enter = do the action and move on, ↑ / ↓ = previous / next item ----
  // Plain Enter deliberately does nothing: a stray key press must never validate a piece or record a payment.

  @HostListener('document:keydown', ['$event'])
  protected onKeydown(event: KeyboardEvent): void {
    if (this.compact() || event.defaultPrevented || event.altKey || event.shiftKey) {
      return;
    }
    const isRun = event.key === 'Enter' && (event.ctrlKey || event.metaKey);
    const isNavigation = (event.key === 'ArrowDown' || event.key === 'ArrowUp') && !event.ctrlKey && !event.metaKey;
    if (!isRun && !isNavigation) {
      return;
    }
    // Any open modal, drawer or lightbox owns the keyboard.
    if (document.querySelector('[aria-modal="true"]') || this.current() === null) {
      return;
    }
    // Arrows keep their native meaning inside text-entry controls (caret, select options, textarea lines).
    const target = event.target;
    if (isNavigation && target instanceof Element && target.closest('input, textarea, select, [contenteditable="true"]')) {
      return;
    }

    event.preventDefault();
    if (isRun) {
      this.focus()?.primary();
    } else {
      this.moveTo(event.key === 'ArrowDown' ? 'next' : 'previous');
    }
  }

  private moveTo(direction: 'previous' | 'next'): void {
    const key = adjacentPendingKey(this.keys(), this.currentKey(), this.treated(), direction);
    if (key === null || key === this.currentKey()) {
      return;
    }
    this.currentKey.set(key);
    // The row only gets its "current" class after change detection — scroll once it has.
    setTimeout(() => document.querySelector('.aw__row--current')?.scrollIntoView({ block: 'nearest' }));
  }

  // ---- Row display ----

  protected ageDays(item: ActionQueueItem): number {
    const doc = item.document as ActionQueueValidateDocument | undefined;
    return this.selectedId() === 'valider_pieces' ? daysSince(doc?.uploadedAt ?? item.dossier.createdAt) : daysSince(item.dossier.createdAt);
  }

  protected isLate(item: ActionQueueItem): boolean {
    return this.selectedId() !== 'valider_pieces' && this.ageDays(item) > LATE_AFTER_DAYS;
  }

  protected detailOf(item: ActionQueueItem): string {
    switch (this.selectedId()) {
      case 'valider_pieces':
      case 'ajouter_pieces':
        return (item.document as ActionQueueValidateDocument | ActionQueueMissingDocument | undefined)?.type ?? '—';
      case 'confirmer_prix': {
        const tarif = item.prix?.tarifIndicatif;
        return tarif ? `${item.dossier.demarche ?? '—'} · ${formatFcfa(tarif.montant)}` : (item.dossier.demarche ?? '—');
      }
      case 'enregistrer_paiement':
        return `${item.dossier.demarche ?? '—'} · ${formatFcfa(item.paiement?.resteDue ?? 0)}`;
      default:
        return `${item.dossier.etapeCourante?.label ?? '—'} → ${item.dossier.etapeSuivante?.label ?? 'Finalisation'}`;
    }
  }
}
