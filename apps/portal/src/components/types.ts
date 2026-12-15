import type { LandscapingClientConfig } from '@halden-studio/industries';
import type {
  ClientAdminMetadata,
  ClientAssetRecord,
} from '@halden-studio/shared-types';
import type { AdminAuthStatus } from '@/lib/auth';
import type { ClientValidationReport } from '@/lib/deployer';

export interface PortalClientDTO {
  clientId: string;
  config: LandscapingClientConfig;
  admin: ClientAdminMetadata;
  assets: ClientAssetRecord[];
  previewRoutes: string[];
}

export type PortalAuthState = AdminAuthStatus;
export type PortalValidationReport = ClientValidationReport;
