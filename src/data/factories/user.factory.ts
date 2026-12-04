import type { NewUser } from '@api';
import { uniqueSuffix } from './unique';

export const buildUser = (role = 'user'): NewUser => {
  const suffix = uniqueSuffix();
  return {
    email: `e2e.${role}.${suffix}@rolnopol.test`,
    displayedName: `E2E ${role} ${suffix}`,
    password: `Pass-${suffix}1`,
  };
};
