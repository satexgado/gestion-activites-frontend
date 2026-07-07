import { UserRole } from './user-role.enum';

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  /** Set when role is Client — links portal user to a client record. */
  clientId?: number;
}
