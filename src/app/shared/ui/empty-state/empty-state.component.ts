import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-empty-state',
  templateUrl: './empty-state.component.html',
  styleUrl: './empty-state.component.scss',
})
export class EmptyStateComponent {
  readonly icon = input('fas fa-inbox');
  readonly title = input('Aucun élément');
  readonly message = input('Il n’y a rien à afficher pour le moment.');
  readonly actionLabel = input<string>();

  readonly action = output<void>();

  onAction(): void {
    this.action.emit();
  }
}
