import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const TARGET = path.join(ROOT, 'environments/local.json');
const REPO = 'jaktestowac/rolnopol';
const SOURCE_FILE = 'data/database-base-state.json';

interface Credentials {
  email: string;
  password: string;
}

interface SeedUser extends Credentials {
  isActive?: boolean;
  protected?: boolean;
}

interface LocalEnvironment {
  users: { withData: Credentials; empty: Credentials; pool: Credentials[] };
  [key: string]: unknown;
}

async function pinnedRef(): Promise<string> {
  const fromEnv = process.env.ROLNOPOL_REF?.trim();
  if (fromEnv) return fromEnv;

  const compose = await readFile(path.join(ROOT, 'docker-compose.yml'), 'utf8');
  const match = /ROLNOPOL_REF:\s*\$\{ROLNOPOL_REF:-([0-9a-f]{7,40})\}/.exec(compose);
  if (!match?.[1]) throw new Error('Cannot find the default ROLNOPOL_REF in docker-compose.yml.');
  return match[1];
}

async function fetchSeedUsers(ref: string): Promise<Credentials[]> {
  const url = `https://raw.githubusercontent.com/${REPO}/${ref}/${SOURCE_FILE}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Download failed: ${String(response.status)} ${response.statusText} (${url})`);
  }
  const state = (await response.json()) as { databases: { users: SeedUser[] } };
  return state.databases.users
    .filter((user) => (user.isActive ?? true) && !(user.protected ?? false))
    .map(({ email, password }) => ({ email, password }));
}

async function main(): Promise<void> {
  const ref = await pinnedRef();
  const seedUsers = await fetchSeedUsers(ref);
  const local = JSON.parse(await readFile(TARGET, 'utf8')) as LocalEnvironment;

  const pick = (email: string): Credentials => {
    const user = seedUsers.find((candidate) => candidate.email === email);
    if (user === undefined) throw new Error(`Seeded user "${email}" not found or not usable.`);
    return user;
  };
  const roleEmails = [local.users.withData.email, local.users.empty.email];

  local.users = {
    withData: pick(local.users.withData.email),
    empty: pick(local.users.empty.email),
    pool: seedUsers.filter((user) => !roleEmails.includes(user.email)),
  };

  await writeFile(TARGET, `${JSON.stringify(local, null, 2)}\n`);
  process.stdout.write(
    `Synced ${String(seedUsers.length)} users from ${REPO}@${ref.slice(0, 7)} into environments/local.json\n`,
  );
}

main().catch((error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
});
