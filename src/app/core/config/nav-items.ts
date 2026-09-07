import { UserRole } from '../models/auth/user-role.enum';
import { Permission } from '../models/auth/permission.enum';
import type { DsBadgeVariant } from '../../design-system/ui/ds-badge/ds-badge.component';

/** Sidebar / portal navigation item definition. */
export interface NavItem {
  label: string;
  route: string;
  icon: string;
  roles?: UserRole[];
  permissions?: Permission[];
  /** Admin module's sole gate — see AuthService.isFullAccess / permissionGuard. */
  requiresFullAccess?: boolean;
  children?: NavItem[];
  /** Optional badge shown next to a sub-link's label (accordion sublist and rail flyout). Not set on any current entry — pure plumbing for future use. */
  badge?: { label: string; variant?: DsBadgeVariant };
}

export const BACKOFFICE_NAV_ITEMS: NavItem[] = [
  {
    label: 'Tableau de bord',
    route: '/dashboard',
    icon: 'fas fa-tachometer-alt',
    permissions: [Permission.DashboardRead],
  },
  {
    label: 'Clients',
    route: '/clients',
    icon: 'fas fa-users',
    permissions: [Permission.ClientsRead],
  },
  {
    label: 'Véhicules',
    route: '/vehicles',
    icon: 'fas fa-car',
    permissions: [Permission.VehiclesRead],
  },
  {
    label: 'Titulaires',
    route: '/titulaires',
    icon: 'fas fa-id-card',
    permissions: [Permission.VehiclesRead],
  },
  {
    label: 'Dossiers actifs',
    route: '/dossiers',
    icon: 'fas fa-folder-open',
    permissions: [Permission.DossiersRead],
  },
  {
    label: 'Finalisés',
    route: '/dossiers/finalises',
    icon: 'fas fa-check-circle',
    permissions: [Permission.DossiersRead],
  },
  {
    label: 'Poste de travail',
    route: '/poste-de-travail',
    icon: 'fas fa-inbox',
    permissions: [Permission.DossiersRead],
  },
  {
    label: 'Statistiques et Analyse',
    route: '/statistiques',
    icon: 'fas fa-chart-pie',
    permissions: [Permission.ClientsRead, Permission.VehiclesRead, Permission.DossiersRead],
  },
  {
    label: 'Finances',
    route: '/finances',
    icon: 'fas fa-coins',
    // No gate here — same "at least one visible child" fallthrough as 'Administration' below.
    children: [
      {
        label: 'Frais de dossier',
        route: '/finances/frais-dossier',
        icon: 'fas fa-file-invoice-dollar',
        permissions: [Permission.FinancesRead],
      },
      {
        label: 'Dépenses',
        route: '/finances/depenses',
        icon: 'fas fa-receipt',
        permissions: [Permission.FinancesRead],
      },
      {
        label: 'Tarifs',
        route: '/admin/tarifs',
        icon: 'fas fa-tags',
        permissions: [Permission.TarifsManage, Permission.FinancesRead],
      },
    ],
  },
  {
    label: 'Scanner de documents',
    route: '/scanner',
    icon: 'fas fa-camera',
    // Outil transverse, pas rattaché à une ressource précise — aucune permission gate,
    // volontairement visible par tout agent authentifié (voir canSeeNavItem).
  },
  {
    label: 'Administration',
    route: '/admin',
    icon: 'fas fa-cog',
    // No roles/permissions gate here on purpose — visibility falls through to
    // canSeeNavItem's "at least one visible child" rule below, so a custom role
    // granted e.g. just tarifs:manage still sees this section (each child already
    // carries its own correct permission/requiresFullAccess gate).
    children: [
      {
        label: 'Bibliothèque de fichiers',
        route: '/admin/fichiers',
        icon: 'fas fa-folder-open',
        permissions: [Permission.FichiersGlobalAccess],
      },
      {
        label: 'Types de documents',
        route: '/admin/document-types',
        icon: 'fas fa-file-alt',
        permissions: [Permission.DocumentTypesManage],
      },
      {
        label: 'Marques',
        route: '/admin/marques',
        icon: 'fas fa-car',
        permissions: [Permission.VehicleReferenceManage],
      },
      {
        label: 'Modèles (véhicule)',
        route: '/admin/modeles',
        icon: 'fas fa-car-side',
        permissions: [Permission.VehicleReferenceManage],
      },
      {
        label: 'Modèles de processus',
        route: '/admin/process-templates',
        icon: 'fas fa-project-diagram',
        permissions: [Permission.ProcessTemplatesManage],
      },
      {
        label: 'Utilisateurs',
        route: '/admin/users',
        icon: 'fas fa-user-shield',
        requiresFullAccess: true,
      },
      {
        label: 'Rôles & permissions',
        route: '/admin/roles',
        icon: 'fas fa-shield-alt',
        requiresFullAccess: true,
      },
      {
        label: 'Attribution des dossiers',
        route: '/admin/dossier-assignments',
        icon: 'fas fa-exchange-alt',
        permissions: [Permission.DossierAssign],
      },
      {
        label: "Journal d'activité",
        route: '/admin/activity-log',
        icon: 'fas fa-clipboard-list',
        requiresFullAccess: true,
      },
      {
        label: 'Import / Export',
        route: '/admin/import-export',
        icon: 'fas fa-file-excel',
        requiresFullAccess: true,
      },
    ],
  },
];

export const PORTAL_NAV_ITEMS: NavItem[] = [
  {
    label: "Vue d'ensemble",
    route: '/portal',
    icon: 'fas fa-th-large',
    permissions: [Permission.PortalRead],
  },
  {
    label: 'Mes dossiers',
    route: '/portal/dossiers',
    icon: 'fas fa-folder-open',
    permissions: [Permission.PortalRead],
  },
  {
    label: 'Mes véhicules',
    route: '/portal/vehicules',
    icon: 'fas fa-car',
    permissions: [Permission.PortalRead],
  },
  {
    label: 'Mes titulaires',
    route: '/portal/titulaires',
    icon: 'fas fa-id-card',
    permissions: [Permission.PortalRead],
  },
  {
    label: 'Documents',
    route: '/portal/documents',
    icon: 'fas fa-folder',
    permissions: [Permission.PortalRead],
  },
  {
    label: 'Nouvelle demande',
    route: '/portal/demande',
    icon: 'fas fa-plus-circle',
    permissions: [Permission.PortalRequest],
  },
  {
    label: 'Mon profil',
    route: '/portal/profil',
    icon: 'fas fa-user',
    permissions: [Permission.PortalRead],
  },
];
