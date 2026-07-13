import { Permission } from '../models/auth/permission.enum';

export type TooltipPlacement = 'top' | 'bottom' | 'left' | 'right';

export interface OnboardingStep {
  id: string;
  /** Navigated to before this step is shown, if the user isn't already there. */
  route: string;
  /** CSS selector for the element this step points at. */
  targetSelector: string;
  title: string;
  body: string;
  placement: TooltipPlacement;
  /** Step is skipped outright if the user lacks any of these — its target is likely hidden/absent for them anyway. */
  permissions?: Permission[];
}

export const BACKOFFICE_ONBOARDING_STEPS: OnboardingStep[] = [
  {
    id: 'sidebar',
    route: '/dashboard',
    targetSelector: '.sidebar__nav',
    title: 'Votre menu',
    body: 'Tous les modules accessibles selon votre rôle sont réunis ici : Clients, Véhicules, Dossiers, Statistiques…',
    placement: 'right',
  },
  {
    id: 'search',
    route: '/dashboard',
    targetSelector: 'app-global-search',
    title: 'Recherche globale',
    body: 'Retrouvez un dossier, un client ou un véhicule en tapant quelques lettres, depuis n\'importe quel écran.',
    placement: 'bottom',
  },
  {
    id: 'priority',
    route: '/dashboard',
    targetSelector: '[data-tour="priority-list"]',
    title: 'À traiter en priorité',
    body: 'Ce bloc met en avant les dossiers qui attendent une action depuis un moment — un bon point de départ chaque matin.',
    placement: 'top',
  },
  {
    id: 'new-dossier',
    route: '/dossiers',
    targetSelector: '[data-tour="new-dossier"]',
    title: 'Créer un dossier',
    body: 'Démarrez une nouvelle démarche pour un client et un véhicule déjà enregistrés.',
    placement: 'bottom',
    permissions: [Permission.DossiersWrite],
  },
  {
    id: 'help',
    route: '/dossiers',
    targetSelector: '[title="Centre d\'aide"]',
    title: "Besoin d'aide ?",
    body: "Le centre d'aide explique chaque écran en détail, avec les pièges les plus courants — accessible à tout moment ici.",
    placement: 'bottom',
  },
];

export const PORTAL_ONBOARDING_STEPS: OnboardingStep[] = [
  {
    id: 'my-dossiers',
    route: '/portal',
    targetSelector: '.sidebar__nav',
    title: 'Vos dossiers',
    body: "Suivez ici l'avancement de toutes vos démarches en cours.",
    placement: 'right',
  },
  {
    id: 'new-request',
    route: '/portal',
    targetSelector: '[data-tour="new-request"]',
    title: 'Nouvelle demande',
    body: 'Démarrez une nouvelle démarche (immatriculation, changement de titulaire…) directement depuis votre espace.',
    placement: 'bottom',
    permissions: [Permission.PortalRequest],
  },
  {
    id: 'help',
    route: '/portal',
    targetSelector: '[title="Centre d\'aide"]',
    title: "Besoin d'aide ?",
    body: "Le centre d'aide explique chaque écran en détail — accessible à tout moment ici.",
    placement: 'bottom',
  },
];
