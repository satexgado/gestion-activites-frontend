import { AppUserRole, UserRole } from '../models/auth/user-role.enum';
import { Permission } from '../models/auth/permission.enum';

/** Help-center chapter definition — same visibility fields as NavItem (nav-items.ts) on purpose. */
export interface HelpChapter {
  id: string;
  title: string;
  icon: string;
  /** Filename under src/assets/help/. */
  mdFile: string;
  /** "Aller à cet écran" target — omitted for chapters with no single matching screen. */
  route?: string;
  roles?: UserRole[];
  permissions?: Permission[];
  requiresFullAccess?: boolean;
}

export const HELP_CHAPTERS: HelpChapter[] = [
  {
    id: 'tableau-de-bord',
    title: 'Tableau de bord',
    icon: 'fas fa-tachometer-alt',
    mdFile: 'tableau-de-bord.md',
    route: '/dashboard',
    permissions: [Permission.DashboardRead],
  },
  {
    id: 'clients',
    title: 'Clients',
    icon: 'fas fa-users',
    mdFile: 'clients.md',
    route: '/clients',
    permissions: [Permission.ClientsRead],
  },
  {
    id: 'vehicules',
    title: 'Véhicules',
    icon: 'fas fa-car',
    mdFile: 'vehicules.md',
    route: '/vehicles',
    permissions: [Permission.VehiclesRead],
  },
  {
    id: 'dossiers',
    title: "Détail d'un dossier",
    icon: 'fas fa-folder-open',
    mdFile: 'dossiers.md',
    route: '/dossiers',
    permissions: [Permission.DossiersRead],
  },
  {
    id: 'tarifs',
    title: 'Tarifs',
    icon: 'fas fa-tags',
    mdFile: 'tarifs.md',
    route: '/admin/tarifs',
    permissions: [Permission.TarifsManage],
  },
  {
    id: 'administration',
    title: 'Administration',
    icon: 'fas fa-cog',
    mdFile: 'administration.md',
    route: '/admin/document-types',
    roles: [AppUserRole.Admin],
  },
  {
    id: 'import-export',
    title: 'Import / Export Excel',
    icon: 'fas fa-file-excel',
    mdFile: 'import-export.md',
    route: '/admin/import-export',
    requiresFullAccess: true,
  },
  {
    id: 'statistiques',
    title: 'Statistiques et Analyse',
    icon: 'fas fa-chart-pie',
    mdFile: 'statistiques.md',
    route: '/statistiques',
    permissions: [Permission.ClientsRead, Permission.VehiclesRead, Permission.DossiersRead],
  },
  {
    id: 'portail-client',
    title: 'Portail client',
    icon: 'fas fa-address-card',
    mdFile: 'portail-client.md',
    // Shown to the client role it actually describes, and to full-access admins so
    // back-office support can see what a client sees — never to Agent/Viewer staff.
    roles: [AppUserRole.Client, AppUserRole.Admin],
  },
];
