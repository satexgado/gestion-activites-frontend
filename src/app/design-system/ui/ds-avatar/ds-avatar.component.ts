import { Component, computed, input } from '@angular/core';

export type DsAvatarSize = 'sm' | 'md' | 'lg';
export type DsAvatarVariant = 'accent' | 'auto' | 'danger';
export type DsAvatarInitials = 'single' | 'double';

/** Fixed palette reusing existing semantic color pairs — avoids inventing new tokens. */
const AUTO_PALETTE_SIZE = 5;

/** Initials avatar circle — used by the shell (user menu) and any row/card showing a person or organization identity.
 * Default variant 'accent' keeps the original single-color look; 'auto' derives a color per name (e.g. to
 * distinguish people at a glance in a list), from a small fixed palette so it stays stable across reloads.
 * 'danger' is an explicit opt-in (e.g. a deleted-item row) — not part of the 'auto' hash-based palette. */
@Component({
  selector: 'ds-avatar',
  standalone: true,
  template: `<span class="ds-avatar" [class]="['ds-avatar--' + size(), colorClass()]">{{ initial() }}</span>`,
  styleUrl: './ds-avatar.component.scss',
})
export class DsAvatarComponent {
  readonly name = input.required<string>();
  readonly size = input<DsAvatarSize>('md');
  readonly variant = input<DsAvatarVariant>('accent');
  /** Additive, opt-in — defaults to 'single' so all existing call sites render exactly as
   * before. 'double' derives first-name+last-name initials (e.g. "Aminata Koffi" → "AK"),
   * for contexts with more room and a stronger need to disambiguate people at a glance. */
  readonly initials = input<DsAvatarInitials>('single');

  protected readonly initial = computed(() => {
    const parts = this.name().trim().split(/\s+/).filter(Boolean);
    if (this.initials() === 'double' && parts.length > 1) {
      return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
    }
    return (parts[0]?.charAt(0) ?? '').toUpperCase() || '?';
  });

  protected readonly colorClass = computed(() => {
    if (this.variant() === 'auto') return 'ds-avatar--palette-' + this.paletteIndex();
    if (this.variant() === 'danger') return 'ds-avatar--danger';
    return '';
  });

  protected readonly paletteIndex = computed(() => {
    const value = this.name().trim();
    let hash = 0;
    for (let i = 0; i < value.length; i++) {
      hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
    }
    return hash % AUTO_PALETTE_SIZE;
  });
}
