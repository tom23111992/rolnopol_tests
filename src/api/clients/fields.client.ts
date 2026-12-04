import { BaseClient } from '../base.client';

export interface NewField {
  name: string;
  area: number;
}

export class FieldsClient extends BaseClient {
  async create(field: NewField, token: string): Promise<{ id: number }> {
    return this.post('/v1/fields', field, token);
  }
}
