import { randomUUID } from 'node:crypto';

export const uniqueSuffix = (): string => randomUUID().slice(0, 8);
