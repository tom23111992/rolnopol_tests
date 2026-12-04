import { test, type APIRequestContext } from '@playwright/test';
import { attachment } from 'allure-js-commons';

export interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  error?: string;
}

export interface ApiResult<T> {
  status: number;
  ok: boolean;
  data: T | undefined;
  error: string | undefined;
  durationMs: number;
}

export interface ApiCall {
  method: HttpMethod;
  path: string;
  status: number;
  durationMs: number;
}

export type ApiCallListener = (call: ApiCall) => void;

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE';

interface SendOptions {
  data?: unknown;
  token?: string | undefined;
}

export abstract class BaseClient {
  constructor(
    protected readonly request: APIRequestContext,
    protected readonly apiUrl: string,
    private readonly onCall?: ApiCallListener,
  ) {}

  protected async send<T>(
    method: HttpMethod,
    path: string,
    { data, token }: SendOptions = {},
  ): Promise<ApiResult<T>> {
    return test.step(`${method} ${path}`, async () => {
      const url = `${this.apiUrl}${path}`;
      const headers = token === undefined ? {} : { Authorization: `Bearer ${token}` };
      const started = performance.now();
      const response = await this.request.fetch(url, {
        method,
        headers,
        ...(data !== undefined && { data }),
      });
      const durationMs = Math.round(performance.now() - started);
      const text = await response.text();
      const body = parseJson(text) as ApiEnvelope<T> | undefined;
      const status = response.status();
      this.onCall?.({ method, path, status, durationMs });
      await attachJson('request', { method, url, headers: masked(headers), body: masked(data) });
      await attachJson('response', { status, durationMs, body: masked(body ?? text) });
      return {
        status,
        ok: response.ok() && body?.success === true,
        data: body?.data,
        error: body?.error,
        durationMs,
      };
    });
  }

  protected async post<T>(path: string, data: unknown, token?: string): Promise<T> {
    return this.dataOf(await this.send<T>('POST', path, { data, token }), `POST ${path}`);
  }

  protected async delete<T>(path: string, token: string): Promise<T> {
    return this.dataOf(await this.send<T>('DELETE', path, { token }), `DELETE ${path}`);
  }

  private dataOf<T>(result: ApiResult<T>, operation: string): T {
    if (!result.ok || result.data === undefined) {
      throw new Error(
        `${operation} failed with ${String(result.status)}: ${result.error ?? 'unknown error'}`,
      );
    }
    return result.data;
  }
}

const SECRET_KEY = /password|token|authorization|cookie|cvv|cardnumber/i;

export const masked = (value: unknown): unknown => {
  if (Array.isArray(value)) {
    return value.map(masked);
  }
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [
        key,
        SECRET_KEY.test(key) && typeof item === 'string' ? '***' : masked(item),
      ]),
    );
  }
  return value;
};

export const parseJson = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
};

const attachJson = async (name: string, value: unknown): Promise<void> => {
  await attachment(name, JSON.stringify(value, null, 2), 'application/json');
};
