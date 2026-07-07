import { Component, OnInit, inject, signal } from '@angular/core';
import { PortalProfileService } from '../data/portal-profile.service';
import { Client } from '../../../core/models/client/client.model';

@Component({
  selector: 'app-portal-profile',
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
}
