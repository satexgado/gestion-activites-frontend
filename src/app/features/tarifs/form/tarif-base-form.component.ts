import { Component, OnInit, inject, signal } from '@angular/core';
import { ReactiveFormsModule, Validators, NonNullableFormBuilder } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TarifBaseService } from '../data/tarif-base.service';
import { ProcessTemplateService } from '../../process-templates/data/process-template.service';
import { NotificationService } from '../../../core/services/notification.service';
import { ProcessTemplate } from '../../../core/models/process-template/process-template.model';
import { DsCardComponent } from '../../../design-system/ui/ds-card/ds-card.component';

/** Create-only — tarifs_base is an append-only history, see TarifBaseController. */
@Component({
  selector: 'app-tarif-base-form',
  imports: [ReactiveFormsModule, RouterLink, DsCardComponent],
  templateUrl: './tarif-base-form.component.html',
  styleUrl: './tarif-form.component.scss',
})
export class TarifBaseFormComponent implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly tarifBaseService = inject(TarifBaseService);
  private readonly processTemplateService = inject(ProcessTemplateService);
  private readonly notifications = inject(NotificationService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly saving = signal(false);
  protected readonly processTemplates = signal<ProcessTemplate[]>([]);

  protected readonly form = this.fb.group({
    processTemplateId: this.fb.control<number | null>(null, Validators.required),
    montant: [0, [Validators.required, Validators.min(0)]],
    dateEffet: [new Date().toISOString().slice(0, 10), Validators.required],
  });

  ngOnInit(): void {
    const preselected = this.route.snapshot.queryParamMap.get('processTemplateId');

    this.processTemplateService.list({ per_page: 100 }).subscribe((response) => {
      this.processTemplates.set(response.data);

      if (preselected) {
        this.form.controls.processTemplateId.setValue(Number(preselected));
        return;
      }

      // Smart default: no explicit target passed in — most likely to be configuring
      // whichever type de démarche has no base tarif at all yet (same cross-reference
      // TarifsListComponent already does, just to pick a default here instead of a badge).
      this.tarifBaseService.list({ per_page: 200 }).subscribe((tarifResponse) => {
        const templatesWithTarif = new Set(tarifResponse.data.map((t) => t.processTemplateId));
        const missing = response.data.find((t) => t.actif && !templatesWithTarif.has(t.id));
        if (missing) {
          this.form.controls.processTemplateId.setValue(missing.id);
        }
      });
    });
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();
    this.saving.set(true);
    this.tarifBaseService
      .createOne({
        processTemplateId: raw.processTemplateId!,
        montant: raw.montant,
        dateEffet: raw.dateEffet,
      })
      .subscribe({
        next: () => {
          this.notifications.success('Tarif de base créé.');
          this.router.navigate(['/admin/tarifs']);
        },
        error: () => this.saving.set(false),
      });
  }
}
