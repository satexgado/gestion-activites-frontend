import { Component, HostListener, inject, signal } from '@angular/core';
import { CdkTrapFocus } from '@angular/cdk/a11y';
import { ThemeService } from '../../../core/services/theme.service';
import { WorkspaceProfileService } from '../../../core/services/workspace-profile.service';

interface PriorityModule {
  key: string;
  label: string;
}

/**
 * IKEA effect — a one-time, lightweight personalization step shown before the guided
 * tour (see BackofficeShellComponent, gated on `!workspaceProfileService.configured()`).
 * Every choice here is cosmetic/local: naming the workspace, picking a theme (delegates
 * straight to the already-persistent ThemeService), and flagging 1-2 priority modules —
 * small enough to complete in seconds, but enough to make the space feel "yours" before
 * the real app starts.
 */
@Component({
  selector: 'app-welcome-setup',
  imports: [CdkTrapFocus],
  templateUrl: './welcome-setup.component.html',
  styleUrl: './welcome-setup.component.scss',
})
export class WelcomeSetupComponent {
  protected readonly themeService = inject(ThemeService);
  private readonly workspaceProfile = inject(WorkspaceProfileService);

  protected readonly agencyName = signal('');
  protected readonly selectedPriorities = signal<string[]>([]);

  protected readonly priorityModules: PriorityModule[] = [
    { key: 'dossiers', label: 'Dossiers' },
    { key: 'statistiques', label: 'Statistiques' },
    { key: 'vehicules', label: 'Véhicules' },
    { key: 'tarifs', label: 'Tarifs' },
  ];

  protected onAgencyNameInput(value: string): void {
    this.agencyName.set(value);
  }

  protected isSelected(key: string): boolean {
    return this.selectedPriorities().includes(key);
  }

  protected togglePriority(key: string): void {
    this.selectedPriorities.update((current) => {
      if (current.includes(key)) {
        return current.filter((k) => k !== key);
      }
      // Cap at 2 picks — a short, meaningful choice, not another form to fill out.
      return [...current, key].slice(-2);
    });
  }

  protected skip(): void {
    this.workspaceProfile.complete('', []).subscribe();
  }

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    this.skip();
  }

  protected complete(): void {
    this.workspaceProfile.complete(this.agencyName().trim(), this.selectedPriorities()).subscribe();
  }
}
