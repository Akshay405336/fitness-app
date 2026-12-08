import { type AdminRole } from '@/modules/auth/domain/enums/admin-auth.enums';

export interface AuthenticatedAdmin {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: AdminRole;
  sessionId: string;
  credentialVersion: number;
}
