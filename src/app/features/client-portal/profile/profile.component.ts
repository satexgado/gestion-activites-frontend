import { Component, OnInit, inject, signal } from '@angular/core';
import { PortalProfileService } from '../data/portal-profile.service';
import { Client } from '../../../core/models/client/client.model';
import { clientDisplayName } from '../../../core/utils/client-display-name.util';
import { DsCardComponent } from '../../../design-system/ui/ds-card/ds-card.component';
import { DsAvatarComponent } from '../../../design-system/ui/ds-avatar/ds-avatar.component';

@Component({
  selector: 'app-portal-profile',
  imports: [DsCardComponent, DsAvatarComponent],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.scss',
})
export class ProfileComponent implements OnInit {
  private readonly portalProfileService = inject(PortalProfileService);

  protected readonly client = signal<Client | null>(null);
  protected readonly loading = signal(true);

  ngOnInit(): void {
    this.portalProfileService.getProfile().subscribe((client) => {
      this.client.set(client);
      this.loading.set(false);
    });
  }

  protected readonly displayName = clientDisplayName;
}
