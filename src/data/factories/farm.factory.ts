import type { NewField } from '@api';
import { uniqueSuffix } from './unique';

export interface NewAnimal {
  type: string;
  label: string;
  amount: number;
}

export interface NewStaff {
  name: string;
  surname: string;
  age: number;
}

export const buildField = (area = 12): NewField => ({ name: `Field ${uniqueSuffix()}`, area });

export const buildAnimals = (): NewAnimal[] => [
  { type: 'cow', label: 'Cow', amount: 5 },
  { type: 'goat', label: 'Goat', amount: 3 },
  { type: 'sheep', label: 'Sheep', amount: 8 },
];

export const buildStaff = (): NewStaff[] => [
  { name: 'Jan', surname: `Kowalski${uniqueSuffix()}`, age: 35 },
  { name: 'Anna', surname: `Nowak${uniqueSuffix()}`, age: 28 },
];
