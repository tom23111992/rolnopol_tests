import { BaseClient, type ApiResult } from '../base.client';
import type { Animal, Field, FinancialAccount, Offers, Staff, UserProfile } from '../models';

export class UserSessionClient extends BaseClient {
  private accessToken: string | undefined;

  get token(): string | undefined {
    return this.accessToken;
  }

  authorize(token: string | undefined): this {
    this.accessToken = token;
    return this;
  }

  profile(): Promise<ApiResult<UserProfile>> {
    return this.send('GET', '/v1/users/profile', { token: this.token });
  }

  fields(): Promise<ApiResult<Field[]>> {
    return this.send('GET', '/v1/fields', { token: this.token });
  }

  animals(): Promise<ApiResult<Animal[]>> {
    return this.send('GET', '/v1/animals', { token: this.token });
  }

  staff(): Promise<ApiResult<Staff[]>> {
    return this.send('GET', '/v1/staff', { token: this.token });
  }

  account(): Promise<ApiResult<FinancialAccount>> {
    return this.send('GET', '/v1/financial/account', { token: this.token });
  }

  offers(): Promise<ApiResult<Offers>> {
    return this.send('GET', '/v1/marketplace/offers', { token: this.token });
  }

  myOffers(): Promise<ApiResult<Offers>> {
    return this.send('GET', '/v1/marketplace/my-offers', { token: this.token });
  }

  buy(offerId: number): Promise<ApiResult<unknown>> {
    return this.send('POST', '/v1/marketplace/buy', { data: { offerId }, token: this.token });
  }
}
