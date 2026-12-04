import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import {
  environmentSchema,
  type EnvironmentConfig,
  type UserCredentials,
} from './environment.schema';

const PROJECT_ROOT = path.resolve(__dirname, '../..');
const ENVIRONMENTS_DIR = path.join(PROJECT_ROOT, 'environments');
const DEFAULT_ENVIRONMENT = 'local';
const PLACEHOLDER = /\$\{([A-Z0-9_]+)\}/g;

const readEnv = (name: string): string | undefined => {
  const value = process.env[name]?.trim();
  return value === undefined || value === '' ? undefined : value;
};

const availableEnvironments = (): string[] =>
  readdirSync(ENVIRONMENTS_DIR)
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

const loadEnvironmentFile = (name: string): unknown => {
  const file = path.join(ENVIRONMENTS_DIR, `${name}.json`);
  if (!existsSync(file)) {
    throw new Error(
      `Unknown ENV "${name}". Available environments: ${availableEnvironments().join(', ')}.`,
    );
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

const resolveConfig = (): EnvironmentConfig => {
  dotenv.config({ path: path.join(PROJECT_ROOT, '.env'), quiet: true });
  const name = readEnv('ENV') ?? DEFAULT_ENVIRONMENT;
  dotenv.config({ path: path.join(PROJECT_ROOT, `.env.${name}`), quiet: true });

  const result = environmentSchema.safeParse(withOverrides(loadEnvironmentFile(name)));
  if (!result.success) {
    throw new Error(`Invalid configuration in environments/${name}.json:\n${result.error.message}`);
  }
  return { name, ...result.data };
};

export const config: Readonly<EnvironmentConfig> = Object.freeze(resolveConfig());

export const poolUserFor = (parallelIndex: number): UserCredentials => {
  const user = config.users.pool[parallelIndex % config.users.pool.length];
  if (user === undefined) {
    throw new Error(`No pool user available for parallel index ${String(parallelIndex)}.`);
  }
  return user;
};

export type { AdminCredentials, EnvironmentConfig, UserCredentials } from './environment.schema';
