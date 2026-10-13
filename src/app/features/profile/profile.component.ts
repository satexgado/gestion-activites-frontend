import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { AuthService } from '../../core/services/auth.service';
import { DsCardComponent } from '../../design-system/ui/ds-card/ds-card.component';
import { ProfileInfoFormComponent } from './info-form/profile-info-form.component';
import { ProfileNotificationsListComponent } from './notifications-list/profile-notifications-list.component';

@Component({
  selector: 'app-profile',
  imports: [DsCardComponent, ProfileInfoFormComponent, ProfileNotificationsListComponent],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.scss',
})
export class ProfileComponent {
  private readonly user = toSignal(inject(AuthService).currentUser$, { initialValue: null });
  protected readonly mustChangePassword = computed(() => this.user()?.mustChangePassword === true);
}
