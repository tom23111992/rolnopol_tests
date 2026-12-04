export interface UserProfile {
  id: number;
  email: string;
  displayedName: string;
  isActive: boolean;
}

export interface Field {
  id: number;
  userId: number;
  name: string;
  area: number;
}

export interface Animal {
  id: number;
  userId: number;
  type: string;
  amount: number;
  fieldId?: number;
}

export interface Staff {
  id: number;
  userId: number;
  name: string;
  surname: string;
  age: number;
}

export interface FinancialTransaction {
  id: number;
  type: 'income' | 'expense';
  amount: number;
}

export interface FinancialAccount {
  account: {
    userId: number;
    balance: number;
    currency: string;
    transactions: FinancialTransaction[];
  };
}

export interface Offer {
  id: number;
  sellerId: number;
  itemType: string;
  itemId: number;
  price: number;
  status: string;
}

export interface Offers {
  offers: Offer[];
}

export interface AdminUsers {
  users: UserProfile[];
}

export interface AdminStats {
  users: { total: number; active: number; inactive: number };
}
