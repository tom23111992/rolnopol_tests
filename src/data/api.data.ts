import type { UserSessionClient } from '@api';
import type { UserRole } from '@config';

export const USER_ROLES: UserRole[] = ['withData', 'empty', 'worker'];

export const ACCESS_TOKEN_REQUIRED = 'Access token required';
export const INVALID_TOKEN = 'Invalid or expired token';
export const INVALID_ADMIN_TOKEN = 'Invalid or expired admin token';
export const INSUFFICIENT_FUNDS = 'Insufficient funds to complete purchase';

export const PROTECTED_ENDPOINTS: {
  name: string;
  call: (api: UserSessionClient) => Promise<{ status: number; error: string | undefined }>;
}[] = [
  { name: 'GET /users/profile', call: (api) => api.profile() },
  { name: 'GET /fields', call: (api) => api.fields() },
  { name: 'GET /animals', call: (api) => api.animals() },
  { name: 'GET /staff', call: (api) => api.staff() },
  { name: 'GET /financial/account', call: (api) => api.account() },
  { name: 'GET /marketplace/my-offers', call: (api) => api.myOffers() },
  { name: 'POST /marketplace/buy', call: (api) => api.buy(1) },
];
