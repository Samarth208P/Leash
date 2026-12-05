'use server';
import { randomUUID } from 'node:crypto';
import { cookies } from 'next/headers';
import { z } from 'zod';
import { connectionConfig, connectionCookie, cookieOptions, platformFetch } from './config';
export async function useEventResource() {
  const config = connectionConfig();
  if (!config) return { ok: false, error: 'The event integration is not configured.' };
  try {
    const credential = z
      .object({
        connection_id: z.string().uuid(),
        access_token: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
      })
      .parse(JSON.parse((await cookies()).get(connectionCookie)?.value ?? 'null'));
    const response = await platformFetch(
      config,
      '/authorize',
      { ...credential, action: config.action, resource: config.resource },
      randomUUID(),
    );
    if (!response.ok)
      return {
        ok: false,
        error: 'Access could not be verified. Reconnect or contact the organizer.',
      };
    const decision = z
      .object({
        allowed: z.boolean(),
        reason: z.string(),
        replay: z.boolean(),
        decision_id: z.string().uuid(),
      })
      .parse(await response.json());
    if (!decision.allowed || decision.replay)
      return { ok: false, error: `Access denied: ${decision.reason.replaceAll('_', ' ')}.` };
    // This is the resource boundary: protected content is returned only after a fresh allow.
    return {
      ok: true,
      content: `Event resource ${config.resource}: your agent is authorized for ${config.action}. This is a local integration demonstration, not a qualification result.`,
      decision_id: decision.decision_id,
    };
  } catch {
    return { ok: false, error: 'Access is unavailable. No protected content was returned.' };
  }
}
export async function disconnectEvent() {
  const jar = await cookies(),
    config = connectionConfig();
  // Revoke the token in Leash too, so a copied cookie stops working. The connection itself stays;
  // the owner or organizer revokes that in Leash. Clear the cookie even if this fails.
  try {
    const { access_token } = z
      .object({ access_token: z.string().regex(/^[A-Za-z0-9_-]{43}$/) })
      .parse(JSON.parse(jar.get(connectionCookie)?.value ?? 'null'));
    if (config) await platformFetch(config, '/tokens/revoke', { access_token });
  } catch {
    // Malformed cookie or unreachable API: the token still expires within the hour.
  }
  jar.set(connectionCookie, '', { ...cookieOptions, maxAge: 0 });
}
