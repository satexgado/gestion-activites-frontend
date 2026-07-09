/** A user managed via the admin module (AutoSuivi domain only — legacy JCI accounts never appear here). */
export interface AdminUser {
  id: number;
  name: string;
  email: string;
  role: string;
  roleLabel: string;
  isActive: boolean;
  clientId?: number;
  createdAt: string;
}

export interface AdminUserPayload {
  name: string;
  email: string;
  password?: string;
  role: string;
  clientId?: number | null;
  isActive?: boolean;
}
