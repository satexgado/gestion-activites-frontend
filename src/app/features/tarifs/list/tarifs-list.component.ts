import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TarifBaseService } from '../data/tarif-base.service';
import { TarifSpecifiqueService } from '../data/tarif-specifique.service';
import { ProcessTemplateService } from '../../process-templates/data/process-template.service';
import { TarifBase } from '../../../core/models/tarif/tarif-base.model';
import { TarifSpecifique } from '../../../core/models/tarif/tarif-specifique.model';
import { ProcessTemplate } from '../../../core/models/process-template/process-template.model';
import { formatFcfa } from '../../../core/utils/currency.util';
import { DsCardComponent } from '../../../design-system/ui/ds-card/ds-card.component';
import { DsBadgeComponent } from '../../../design-system/ui/ds-badge/ds-badge.component';
import { HelpTooltipComponent } from '../../../shared';

interface TarifBaseGroup {
  processTemplate: ProcessTemplate;
  tarifs: TarifBase[];
}

@Component({
  selector: 'app-tarifs-list',
  imports: [RouterLink, DatePipe, DsCardComponent, DsBadgeComponent, HelpTooltipComponent],
  templateUrl: './tarifs-list.component.html',
  styleUrl: './tarifs-list.component.scss',
})
export class TarifsListComponent implements OnInit {
  private readonly tarifBaseService = inject(TarifBaseService);
  private readonly tarifSpecifiqueService = inject(TarifSpecifiqueService);
  private readonly processTemplateService = inject(ProcessTemplateService);

  protected readonly processTemplates = signal<ProcessTemplate[]>([]);
  protected readonly tarifsBase = signal<TarifBase[]>([]);
  protected readonly tarifsBaseLoading = signal(false);

  protected readonly tarifsSpecifiques = signal<TarifSpecifique[]>([]);
  protected readonly tarifsSpecifiquesLoading = signal(false);
  protected readonly search = signal('');
  protected readonly processTemplateFilter = signal<number | null>(null);

  protected readonly baseGroups = computed<TarifBaseGroup[]>(() => {
    const byTemplate = new Map<number, TarifBase[]>();
    for (const tarif of this.tarifsBase()) {
      const list = byTemplate.get(tarif.processTemplateId) ?? [];
      list.push(tarif);
      byTemplate.set(tarif.processTemplateId, list);
    }
    return this.processTemplates()
      .filter((template) => template.actif)
      .map((template) => ({ processTemplate: template, tarifs: byTemplate.get(template.id) ?? [] }));
  });

  private readonly currentBaseByTemplate = computed(() => {
    const map = new Map<number, TarifBase>();
    for (const tarif of this.tarifsBase()) {
      if (tarif.isCurrent) {
        map.set(tarif.processTemplateId, tarif);
      }
    }
    return map;
  });

  /** Specific rates left unrevised since the base rate moved on: the base rate they were set
   * against has since been superseded, so their flat montant may no longer make sense — a purely
   * informational nudge, the specific rate stays valid and in force either way. */
  protected readonly staleSpecifiques = computed(() => {
    const baseByTemplate = this.currentBaseByTemplate();
    const result = new Map<number, TarifBase>();
    for (const tarif of this.tarifsSpecifiques()) {
      if (!tarif.isCurrent) {
        continue;
      }
      const base = baseByTemplate.get(tarif.processTemplateId);
      if (base && base.dateEffet > tarif.dateEffet) {
        result.set(tarif.id, base);
      }
    }
    return result;
  });

  protected readonly formatFcfa = formatFcfa;

  /** Anchoring reference point — flags only the single top entry actually rendered in
   * baseGroups() (active templates only, already sorted by usage), and only when it has
   * genuinely been used at least once. */
  protected isMostUsedTemplate(template: ProcessTemplate): boolean {
    const top = this.baseGroups()[0]?.processTemplate;
    return !!top && top.id === template.id && (top.dossiersCount ?? 0) > 0;
  }

  ngOnInit(): void {
    this.processTemplateService.listSortedByUsage({ per_page: 100 }).subscribe((templates) => this.processTemplates.set(templates));
    this.loadTarifsBase();
    this.loadTarifsSpecifiques();
  }

  protected onSearch(value: string): void {
    this.search.set(value);
    this.loadTarifsSpecifiques();
  }

  protected onProcessTemplateFilterChange(value: string): void {
    this.processTemplateFilter.set(value ? Number(value) : null);
    this.loadTarifsSpecifiques();
  }

  private loadTarifsBase(): void {
    this.tarifsBaseLoading.set(true);
    this.tarifBaseService.list({ per_page: 200 }).subscribe({
      next: (response) => {
        this.tarifsBase.set(response.data);
        this.tarifsBaseLoading.set(false);
      },
      error: () => this.tarifsBaseLoading.set(false),
    });
  }

  private loadTarifsSpecifiques(): void {
    this.tarifsSpecifiquesLoading.set(true);
    this.tarifSpecifiqueService
      .list({
        per_page: 100,
        search: this.search() || undefined,
        process_template_id: this.processTemplateFilter() ?? undefined,
      })
      .subscribe({
        next: (response) => {
          this.tarifsSpecifiques.set(response.data);
          this.tarifsSpecifiquesLoading.set(false);
        },
        error: () => this.tarifsSpecifiquesLoading.set(false),
      });
  }
}
