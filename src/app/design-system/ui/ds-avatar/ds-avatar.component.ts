import { Component, computed, input } from '@angular/core';

export type DsAvatarSize = 'sm' | 'md' | 'lg';
export type DsAvatarVariant = 'accent' | 'auto';

/** Fixed palette reusing existing semantic color pairs — avoids inventing new tokens. */
const AUTO_PALETTE_SIZE = 5;

/** Initials avatar circle — used by the shell (user menu) and any row/card showing a person or organization identity.
 * Default variant 'accent' keeps the original single-color look; 'auto' derives a color per name (e.g. to
 * distinguish people at a glance in a list), from a small fixed palette so it stays stable across reloads. */
@Component({
  selector: 'ds-avatar',
  standalone: true,
  template: `<span class="ds-avatar" [class]="['ds-avatar--' + size(), variant() === 'auto' ? 'ds-avatar--palette-' + paletteIndex() : '']">{{
    initial()
  }}</span>`,
  styleUrl: './ds-avatar.component.scss',
})
export class DsAvatarComponent {
  readonly name = input.required<string>();
  readonly size = input<DsAvatarSize>('md');
  readonly variant = input<DsAvatarVariant>('accent');

  protected readonly initial = computed(() => this.name().trim().charAt(0).toUpperCase() || '?');

  protected readonly paletteIndex = computed(() => {
    const value = this.name().trim();
    let hash = 0;
    for (let i = 0; i < value.length; i++) {
      hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
    }
    return hash % AUTO_PALETTE_SIZE;
  });
}
