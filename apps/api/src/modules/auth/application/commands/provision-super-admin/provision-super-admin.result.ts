export type ProvisionSuperAdminAction =
  | 'CREATED'
  | 'NO_CHANGES'
  | 'PROFILE_UPDATED'
  | 'PASSWORD_UPDATED'
  | 'EMAIL_ROTATED'
  | 'EMAIL_ROTATED_AND_REACTIVATED'
  | 'REACTIVATED';

export interface ProvisionSuperAdminResult {
  action: ProvisionSuperAdminAction;
  activeEnvSeededAdmins: number;
  revokedSessionCount: number;
}
