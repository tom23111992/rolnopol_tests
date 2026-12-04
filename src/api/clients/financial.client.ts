import { BaseClient } from '../base.client';

export interface PaymentCard {
  cardNumber: string;
  cvv: string;
}

export class FinancialClient extends BaseClient {
  async addIncome(amount: number, card: PaymentCard, token: string): Promise<void> {
    await this.post(
      '/v1/financial/transactions',
      { type: 'income', amount, description: 'Test top-up', category: 'General', ...card },
      token,
    );
  }
}
