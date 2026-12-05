import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const jar = vi.hoisted(() => ({ values: new Map<string, string>(), get: vi.fn(), set: vi.fn() }));
vi.mock('next/headers', () => ({ cookies: async () => jar }));
import { GET as callback } from '../src/app/connect/callback/route';

const connection = '00000000-0000-4000-8000-000000000001';
const job = '00000000-0000-4000-8000-000000000002';
const state = 'S'.repeat(43);
const request = () =>
  new Request(
    'https://portal.example.com/connect/callback?' +
      new URLSearchParams({
        state,
        code: 'C'.repeat(43),
        iss: 'https://api.example.com',
        run: '1',
      }),
  );
const pending = (run: boolean) =>
  jar.values.set(
    'leash-connect-pending',
    JSON.stringify({ verifier: 'V'.repeat(43), state, auto_run: run }),
  );

beforeEach(() => {
  jar.values.clear();
  jar.get.mockImplementation((name: string) => {
    const value = jar.values.get(name);
    return value ? { value } : undefined;
  });
  jar.set.mockImplementation((name: string, value: string) => jar.values.set(name, value));
  for (const [name, value] of Object.entries({
    LEASH_API_URL: 'https://api.example.com',
    LEASH_WEB_URL: 'https://web.example.com',
    LEASH_PORTAL_URL: 'https://portal.example.com',
    LEASH_ORGANIZATION_KEY: 'leash_' + 'K'.repeat(43),
    LEASH_EVENT_ID: '00000000-0000-4000-8000-000000000003',
    LEASH_EVENT_ROLE: 'Researcher',
    LEASH_EVENT_RESOURCE: 'github:owner/repo',
    LEASH_EVENT_ACTION: 'research:run',
  }))
    vi.stubEnv(name, value);
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: URL) =>
      Response.json(
        url.pathname.endsWith('/exchange')
          ? {
              connection_id: connection,
              access_token: 'T'.repeat(43),
              expires_at: '2026-12-05T23:00:00Z',
            }
          : { id: job, connection_id: connection },
      ),
    ),
  );
});
afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('explicit connect and run callback', () => {
  it('ordinary consent never starts a job, even if callback query asks to run', async () => {
    pending(false);
    const response = await callback(request());
    expect(response.headers.get('location')).toBe('https://portal.example.com/connect?connected=1');
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(jar.values.get('leash-portal-job')).toBe('');
  });
  it('queues one job only for the server-bound run intent and stores its id', async () => {
    pending(true);
    await callback(request());
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(fetch).toHaveBeenLastCalledWith(
      new URL('https://api.example.com/v1/platform/jobs'),
      expect.objectContaining({
        headers: expect.objectContaining({ 'idempotency-key': `connect:${state}` }),
        body: JSON.stringify({ connection_id: connection, access_token: 'T'.repeat(43) }),
      }),
    );
    expect(jar.values.get('leash-portal-job')).toBe(job);
    expect(jar.values.get('leash-portal-job-start')).toBe('');
  });
  it('keeps a successful connection and stable retry key when enqueue is unavailable', async () => {
    pending(true);
    vi.mocked(fetch).mockResolvedValueOnce(
      Response.json({
        connection_id: connection,
        access_token: 'T'.repeat(43),
        expires_at: '2026-12-05T23:00:00Z',
      }),
    );
    vi.mocked(fetch).mockResolvedValueOnce(new Response('{}', { status: 503 }));
    const response = await callback(request());
    expect(response.headers.get('location')).toBe('https://portal.example.com/connect?connected=1');
    expect(JSON.parse(jar.values.get('leash-portal-connection')!).connection_id).toBe(connection);
    expect(jar.values.get('leash-portal-job-start')).toBe(`connect:${state}`);
    expect(jar.values.get('leash-portal-job')).toBe('');
  });
  it('never starts research for a read-only event', async () => {
    pending(true);
    vi.stubEnv('LEASH_EVENT_ACTION', 'tasks:read');
    await callback(request());
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});
