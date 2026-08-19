import { Injectable, inject } from '@angular/core';
import { SwUpdate, VersionEvent } from '@angular/service-worker';
import { filter, interval } from 'rxjs';
import { NotificationService } from './notification.service';

const POLL_INTERVAL_MS = 6 * 60 * 60 * 1000; // 6h — registerWhenStable only registers once, and the SW's own update check is navigation-triggered, not useful for a tab left open for hours.

/**
 * Bloc "mise à jour" PWA — écoute le service worker pour proposer un rechargement quand une
 * nouvelle version est prête, et force un rechargement si le cache devient irrécupérable.
 * No-op automatiquement si `SwUpdate.isEnabled` est faux (dev/SSR — même garde que
 * `provideServiceWorker({ enabled: !isDevMode() })` dans app.config.ts), donc pas besoin d'une
 * seconde vérification `isPlatformBrowser` ici.
 */
@Injectable({ providedIn: 'root' })
export class AppUpdateService {
  private readonly swUpdate = inject(SwUpdate);
  private readonly notifications = inject(NotificationService);

  constructor() {
    if (!this.swUpdate.isEnabled) {
      return;
    }

    this.swUpdate.versionUpdates
      .pipe(filter((event: VersionEvent) => event.type === 'VERSION_READY'))
      .subscribe(() => {
        this.notifications.actionable(
          'Une nouvelle version est disponible — cliquez pour recharger.',
          'Mise à jour disponible',
          () => this.reload()
        );
      });

    this.swUpdate.unrecoverable.subscribe((event) => {
      this.notifications.error(
        `L'application doit être rechargée pour continuer (${event.reason}).`,
        'Rechargement nécessaire'
      );
      setTimeout(() => this.reload(), 3000);
    });

    interval(POLL_INTERVAL_MS).subscribe(() => this.swUpdate.checkForUpdate());
  }

  private reload(): void {
    this.swUpdate.activateUpdate().finally(() => document.location.reload());
  }
}
