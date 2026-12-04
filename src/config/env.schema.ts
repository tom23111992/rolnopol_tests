import { z } from 'zod';

export const userCredentialsSchema = z.object({
  email: z.email(),
  password: z.string().min(1),
});

export const adminCredentialsSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
});

export const envSchema = z.object({
  baseUrl: z.url(),
  apiUrl: z.url(),
  apiResponseBudgetMs: z.number().int().positive(),
  syntheticToken: z.string().min(1).optional(),
  users: z.object({
    withData: userCredentialsSchema,
    empty: userCredentialsSchema,
    pool: z.array(userCredentialsSchema).min(1),
  }),
  admin: adminCredentialsSchema,
});

export type UserCredentials = z.infer<typeof userCredentialsSchema>;
export type AdminCredentials = z.infer<typeof adminCredentialsSchema>;
export type EnvConfig = z.infer<typeof envSchema> & { name: string };
