import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import { envSchema, type EnvConfig, type UserCredentials } from './env.schema';

const PROJECT_ROOT = path.resolve(__dirname, '../..');
const ENVS_DIR = path.join(__dirname, 'envs');
const DEFAULT_ENV = 'local';
const PLACEHOLDER = /\$\{([A-Z0-9_]+)\}/g;

const readEnv = (name: string): string | undefined => {
  const value = process.env[name]?.trim();
  return value === undefined || value === '' ? undefined : value;
};

const availableEnvs = (): string[] =>
  readdirSync(ENVS_DIR)
    .filter((file) => file.endsWith('.json'))
    .map((file) => path.basename(file, '.json'));

const resolvePlaceholders = (raw: string, file: string): string =>
  raw.replace(PLACEHOLDER, (_, name: string) => {
    const value = readEnv(name);
    if (value === undefined) {
      throw new Error(`Missing environment variable "${name}" required by ${file}.`);
    }
    return JSON.stringify(value).slice(1, -1);
  });

const loadEnvFile = (name: string): unknown => {
  const file = path.join(ENVS_DIR, `${name}.json`);
  if (!existsSync(file)) {
    throw new Error(`Unknown ENV "${name}". Available envs: ${availableEnvs().join(', ')}.`);
  }
  return JSON.parse(
    resolvePlaceholders(readFileSync(file, 'utf8'), path.relative(PROJECT_ROOT, file)),
  );
};

const withOverrides = (raw: unknown): unknown => {
  const baseUrl = readEnv('BASE_URL');
  const apiUrl = readEnv('API_URL');
  return {
    ...(raw as object),
    ...(baseUrl !== undefined && { baseUrl, apiUrl: `${baseUrl}/api` }),
    ...(apiUrl !== undefined && { apiUrl }),
  };
};

const resolveConfig = (): EnvConfig => {
  dotenv.config({ path: path.join(PROJECT_ROOT, '.env'), quiet: true });
  const name = readEnv('ENV') ?? DEFAULT_ENV;
  dotenv.config({ path: path.join(PROJECT_ROOT, `.env.${name}`), quiet: true });

  const result = envSchema.safeParse(withOverrides(loadEnvFile(name)));
  if (!result.success) {
    throw new Error(
      `Invalid configuration in ${path.relative(PROJECT_ROOT, path.join(ENVS_DIR, `${name}.json`))}:\n${result.error.message}`,
    );
  }
  return { name, ...result.data };
};

export const config: Readonly<EnvConfig> = Object.freeze(resolveConfig());

export type UserRole = 'withData' | 'empty' | 'worker';

export const poolUserFor = (parallelIndex: number): UserCredentials => {
  const user = config.users.pool[parallelIndex % config.users.pool.length];
  if (user === undefined) {
    throw new Error(`No pool user available for parallel index ${String(parallelIndex)}.`);
  }
  return user;
};

export type { AdminCredentials, EnvConfig, UserCredentials } from './env.schema';
