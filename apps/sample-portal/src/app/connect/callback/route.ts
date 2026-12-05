import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  connectionConfig,
  cookieOptions,
  pendingCookie,
  connectionCookie,
  jobCookie,
  jobStartCookie,
  platformFetch,
} from '../config';
export async function GET(request: Request) {
  const config = connectionConfig();
  if (!config) return new Response('Connection integration unavailable.', { status: 503 });
  const jar = await cookies(),
    raw = jar.get(pendingCookie)?.value;
  jar.set(pendingCookie, '', { ...cookieOptions, maxAge: 0 });
  try {
    const pending = z
      .object({
        verifier: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
        state: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
        auto_run: z.boolean().optional().default(false),
      })
      .parse(JSON.parse(raw ?? 'null'));
    const params = new URL(request.url).searchParams;
    if (
      params.getAll('state').length !== 1 ||
      params.getAll('code').length !== 1 ||
      params.getAll('iss').length !== 1 ||
      params.get('state') !== pending.state ||
      params.get('iss') !== new URL(config.api).origin
    )
      throw Error();
    const code = z
      .string()
      .regex(/^[A-Za-z0-9_-]{43}$/)
      .parse(params.get('code'));
    const result = await platformFetch(config, '/exchange', {
      code,
      code_verifier: pending.verifier,
      redirect_uri: new URL('/connect/callback', config.portal).href,
    });
    if (!result.ok) throw Error();
    const credential = z
      .object({
        connection_id: z.string().uuid(),
        access_token: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
        expires_at: z.string().datetime(),
      })
      .parse(await result.json());
    jar.set(connectionCookie, JSON.stringify(credential), cookieOptions);
    jar.set(jobCookie, '', { ...cookieOptions, maxAge: 0 });
    jar.set(jobStartCookie, '', { ...cookieOptions, maxAge: 0 });
    // Only the user's explicit connect-and-run choice starts one read-only job.
    // Keep its operation key if the response is lost, so a retry cannot consume quota twice.
    if (
      pending.auto_run &&
      config.action === 'research:run' &&
      /^github:[\w.-]+\/[\w.-]+$/.test(config.resource)
    ) {
      const operation = `connect:${pending.state}`;
      jar.set(jobStartCookie, operation, cookieOptions);
      try {
        const queued = await platformFetch(
          config,
          '/jobs',
          {
            connection_id: credential.connection_id,
            access_token: credential.access_token,
          },
          operation,
        );
        if (!queued.ok) throw Error();
        const job = z
          .object({ id: z.string().uuid(), connection_id: z.literal(credential.connection_id) })
          .parse(await queued.json());
        jar.set(jobCookie, job.id, cookieOptions);
        jar.set(jobStartCookie, '', { ...cookieOptions, maxAge: 0 });
      } catch {
        // The connection succeeded; the receiving page exposes a safe retry of this same job.
      }
    }
    return NextResponse.redirect(new URL('/connect?connected=1', config.portal), {
      headers: { 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' },
    });
  } catch {
    return NextResponse.redirect(new URL('/connect?error=connection_failed', config.portal), {
      headers: { 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' },
    });
  }
}
