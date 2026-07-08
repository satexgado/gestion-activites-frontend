import { Component, computed, input } from '@angular/core';

export type DsAvatarSize = 'sm' | 'md' | 'lg';

/** Initials avatar circle — used by the shell (user menu) and any row/card showing a person or organization identity. */
@Component({
  selector: 'ds-avatar',
  standalone: true,
  template: `<span class="ds-avatar" [class]="'ds-avatar--' + size()">{{ initial() }}</span>`,
  styleUrl: './ds-avatar.component.scss',
})
export class DsAvatarComponent {
  readonly name = input.required<string>();
  readonly size = input<DsAvatarSize>('md');

  protected readonly initial = computed(() => this.name().trim().charAt(0).toUpperCase() || '?');
}
