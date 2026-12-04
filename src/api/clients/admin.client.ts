import type { AdminCredentials } from '@config';
import { BaseClient, type ApiResult } from '../base.client';
import type { AdminStats, AdminUsers } from '../models';

export class AdminClient extends BaseClient {
  private token: string | undefined;

  async login(credentials: AdminCredentials): Promise<string> {
    const { token } = await this.post<{ token: string }>('/v1/admin/auth/login', credentials);
    return token;
  }

  authorize(token: string | undefined): this {
    this.token = token;
    return this;
  }

  users(): Promise<ApiResult<AdminUsers>> {
    return this.send('GET', '/v1/admin/users', { token: this.token });
  }

  stats(): Promise<ApiResult<AdminStats>> {
    return this.send('GET', '/v1/admin/stats', { token: this.token });
  }
}
