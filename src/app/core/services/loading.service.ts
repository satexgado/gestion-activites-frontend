import { Injectable, signal, computed } from '@angular/core';

/**
 * Tracks in-flight HTTP requests by key.
 * Use `global` key for app-wide spinner, or per-feature keys for local loaders.
 */
@Injectable({ providedIn: 'root' })
export class LoadingService {
  private readonly activeKeys = signal<Set<string>>(new Set());

  readonly globalLoading = computed(() => this.activeKeys().has('global'));

  isLoading(key: string): boolean {
    return this.activeKeys().has(key);
  }

  start(key = 'global'): void {
    this.activeKeys.update((keys) => new Set(keys).add(key));
  }

  stop(key = 'global'): void {
    this.activeKeys.update((keys) => {
      const next = new Set(keys);
      next.delete(key);
      return next;
    });
  }

  reset(): void {
    this.activeKeys.set(new Set());
  }
}
