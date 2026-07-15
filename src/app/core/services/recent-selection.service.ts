import { Injectable, inject } from '@angular/core';
import { StorageService } from './storage.service';

/**
 * Smart-defaults helper — remembers the last client picked when creating a dossier, purely
 * client-side (localStorage, SSR-safe via StorageService), same pattern as ThemeService.
 * Never sent to the backend: this is a per-browser convenience, not user tracking.
 */
@Injectable({ providedIn: 'root' })
export class RecentSelectionService {
  private readonly storageKey = 'autosuivi-recent-client-id';
  private readonly storage = inject(StorageService);

  getRecentClientId(): number | null {
    const raw = this.storage.getItem(this.storageKey);
    const id = raw ? Number(raw) : null;
    return id && Number.isFinite(id) ? id : null;
  }

  setRecentClientId(clientId: number): void {
    this.storage.setItem(this.storageKey, String(clientId));
  }
}
