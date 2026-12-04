export const INVALID_CREDENTIALS_MESSAGE = 'Invalid credentials';
export const PASSWORD_REQUIRED_MESSAGE = 'Password is required';

export const invalidCredentials = [
  { case: 'wrong password', email: 'demo@example.com', password: 'wrong-password' },
  { case: 'unknown email', email: 'nobody@rolnopol.test', password: 'demo123' },
] as const;
