import type { UserCredentials } from '@config';
import { BaseClient } from '../base.client';

export interface NewUser extends UserCredentials {
  displayedName: string;
}

export interface LoginSession {
  token: string;
  user: { id: number; email: string; displayedName?: string };
}

export class AuthClient extends BaseClient {
  async register(user: NewUser): Promise<void> {
    await this.post('/v1/register', user);
  }

  async login(credentials: UserCredentials): Promise<string> {
    const session = await this.startSession(credentials);
    return session.token;
  }

  async startSession(credentials: UserCredentials): Promise<LoginSession> {
    return this.post<LoginSession>('/v1/login', credentials);
  }
}
