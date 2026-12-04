import { BaseClient } from '../base.client';

export class UsersClient extends BaseClient {
  async deleteProfile(token: string): Promise<void> {
    await this.delete('/v1/users/profile', token);
  }
}
