/** Application roles for back-office and client portal. */
export enum AppUserRole {
  Admin = 'admin',
  Agent = 'agent',
  Viewer = 'viewer',
  Client = 'client',
}

export type UserRole = AppUserRole;
