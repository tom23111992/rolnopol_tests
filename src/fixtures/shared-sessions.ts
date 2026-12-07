import type { ApiEnvelope, LoginSession } from '@api';
import { config, type UserRole } from '@config';
import { request, type Cookie } from '@playwright/test';

export type SharedRole = Exclude<UserRole, 'worker'>;

export interface SharedSession extends LoginSession {
  cookies: Cookie[];
}

const SHARED_ROLES: readonly SharedRole[] = ['withData', 'empty'];
const SHARED_SESSIONS_ENV = 'ROLNOPOL_SHARED_SESSIONS';

export const isSharedRole = (role: UserRole): role is SharedRole => role !== 'worker';

type StoredSession = SharedSession | { error: string };

const startSession = async (role: SharedRole): Promise<[SharedRole, StoredSession]> => {
  const context = await request.newContext();
  try {
    const response = await context.post(`${config.apiUrl}/v1/login`, {
      data: config.users[role],
    });
    if (!response.ok()) {
      throw new Error(
        `Login of the shared account "${role}" failed with ${String(response.status())}`,
      );
    }
    const { data } = (await response.json()) as ApiEnvelope<LoginSession>;
    const { cookies } = await context.storageState();
    return [role, { ...data, cookies }];
  } catch (error) {
    return [
      role,
      {
        error:
          error instanceof Error ? (error.message.split('\n')[0] ?? error.message) : String(error),
      },
    ];
  } finally {
    await context.dispose();
  }
};

export default async function startSharedSessions(): Promise<void> {
  const sessions = Object.fromEntries(await Promise.all(SHARED_ROLES.map(startSession)));
  process.env[SHARED_SESSIONS_ENV] = JSON.stringify(sessions);
}

export const sharedSession = (role: SharedRole): SharedSession => {
  const sessions = JSON.parse(process.env[SHARED_SESSIONS_ENV] ?? '{}') as Partial<
    Record<SharedRole, StoredSession>
  >;
  const session = sessions[role];
  if (session === undefined) {
    throw new Error(`No shared session of "${role}": the global setup did not run`);
  }
  if ('error' in session) {
    throw new Error(`No shared session of "${role}": ${session.error}`);
  }
  return session;
};
