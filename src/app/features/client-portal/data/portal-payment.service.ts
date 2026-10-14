import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { PaginatedResponse } from '../../../core/models/common/pagination.model';

/** One line of the statement: a payment the agency recorded, or the fees of a dossier. */
export interface PortalOperation {
  kind: 'versement' | 'frais';
  /** Y-m-d. */
  date: string;
  montant: number;
  dossierId: number;
  dossierReference: string | null;
  demarche: string | null;
  plaque: string | null;
  /** Only on a payment: the receipt is fetched by this id. */
  paiementId: number | null;
}

export interface PortalPaymentTotals {
  /** Fees billed within the current selection (search + filters). */
  factures: number;
  /** Payments received within the current selection. */
  payes: number;
  /** As of today, whatever the selection — the same figure as the overview tile. */
  resteAPayer: number;
  resteDossiers: number;
}

export type PaymentGroupBy = 'vehicule' | 'titulaire' | 'dossier';
export type GroupSortField = 'nom' | 'facture' | 'paye' | 'reste' | 'activite';

/** One row of a grouped statement: a vehicle, a titulaire or a dossier with what was billed and paid in the selection. */
export interface PortalPaymentGroup {
  /** Vehicle, titulaire or dossier id, depending on the grouping. */
  id: number;
  label: string;
  /** "Toyota Corolla · 2017 · Mariam Kouassi", the plates, or "Mutation · CI-7734-CD". */
  sublabel: string;
  /** Titulaire grouping only: the row is the client themself ("Vous"). */
  isSelf: boolean;
  factures: number;
  payes: number;
  /** What the group's dossiers still owe today. */
  reste: number;
  dossiers: number;
  /** Y-m-d of the latest operation of the selection. */
  lastDate: string | null;
}

export interface PortalGroupTotals {
  factures: number;
  payes: number;
  reste: number;
  dossiers: number;
}

export interface PortalGroupPage extends PaginatedResponse<PortalPaymentGroup> {
  /** The "Total" row: every group of the selection, not just the ones loaded so far. */
  totals: PortalGroupTotals;
}

/** What the filter pickers offer — the client's own years, vehicles and démarches. */
export interface PaymentOptions {
  years: number[];
  vehicles: { id: number; label: string }[];
  demarches: { id: number; label: string }[];
}

export type PaymentSort = 'recent' | 'ancien' | 'montant_desc' | 'montant_asc' | 'dossier_asc' | 'dossier_desc';
export type PaymentType = 'versement' | 'frais';

/** The whole selection of the statement: what is searched, filtered and in which order. */
export interface PaymentQuery {
  search?: string;
  type?: PaymentType | null;
  vehicleId?: number | null;
  processTemplateId?: number | null;
  year?: number | null;
  month?: number | null;
  /** Y-m-d, inclusive. */
  from?: string | null;
  to?: string | null;
  min?: number | null;
  max?: number | null;
  /** Only the dossiers that still owe something. */
  withBalance?: boolean;
  dossierId?: number | null;
  titulaireId?: number | null;
  sort?: PaymentSort;
  /** Order of the groups (grouped statement only). */
  orderBy?: GroupSortField | null;
  direction?: 'asc' | 'desc' | null;
}

/** Client-portal statement of account — read-only, always scoped server-side to the authenticated client. */
@Injectable({ providedIn: 'root' })
export class PortalPaymentService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/portal/paiements`;

  operations(query: PaymentQuery, page: number, perPage = 30): Observable<PaginatedResponse<PortalOperation>> {
    return this.http.get<PaginatedResponse<PortalOperation>>(this.apiUrl, { params: this.params(query, { page, per_page: perPage }) });
  }

  /** Billed / paid of the selection (the order does not change them) and what is left to pay. */
  totals(query: PaymentQuery): Observable<{ totals: PortalPaymentTotals }> {
    return this.http.get<{ totals: PortalPaymentTotals }>(`${this.apiUrl}/summary`, { params: this.params({ ...query, sort: undefined, orderBy: null }) });
  }

  /** The statement grouped by vehicle, titulaire or dossier, with the total row — group order comes from `orderBy` / `direction`. */
  groups(by: PaymentGroupBy, query: PaymentQuery, page: number, perPage = 30): Observable<PortalGroupPage> {
    return this.http.get<PortalGroupPage>(`${this.apiUrl}/groups`, { params: this.params({ ...query, sort: undefined }, { page, per_page: perPage }, { by }) });
  }

  options(): Observable<PaymentOptions> {
    return this.http.get<PaymentOptions>(`${this.apiUrl}/options`);
  }

  /** The statement as a PDF — the same selection and order as the screen. */
  exportPdf(query: PaymentQuery): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/export-pdf`, { params: this.params(query), responseType: 'blob' });
  }

  /** The PDF receipt of one payment (generated on demand, nothing stored). */
  receipt(paiementId: number): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/${paiementId}/recu`, { responseType: 'blob' });
  }

  private params(query: PaymentQuery, extra: Record<string, number> = {}, text: Record<string, string> = {}): HttpParams {
    const wire: Record<string, string | number | boolean | null | undefined> = {
      search: query.search?.trim(),
      type: query.type,
      vehicle_id: query.vehicleId,
      process_template_id: query.processTemplateId,
      year: query.year,
      month: query.month,
      from: query.from,
      to: query.to,
      min: query.min,
      max: query.max,
      with_balance: query.withBalance ? 1 : undefined,
      dossier_id: query.dossierId,
      titulaire_id: query.titulaireId,
      order_by: query.orderBy,
      direction: query.orderBy ? query.direction : undefined,
      sort: query.sort && query.sort !== 'recent' ? query.sort : undefined,
      ...extra,
      ...text,
    };

    let params = new HttpParams();
    for (const [key, value] of Object.entries(wire)) {
      if (value !== null && value !== undefined && value !== '') {
        params = params.set(key, String(value));
      }
    }
    return params;
  }
}
