import { verifyEnvelope } from '@leash/identity';
import { z } from 'zod';
import { evaluateAdmission, verifyReport, type Verified } from './admission.js';
import type { PortalStore } from './store.js';
import { envelopeSchema, trustedKeys } from './trust.js';

const deliverySchema = z
  .object({
    version: z.literal('1'),
    delivery_id: z.string().uuid(),
    request_id: z.string().uuid(),
    organization_id: z.string().uuid(),
    created_at: z.string().datetime(),
    result: envelopeSchema,
  })
  .strict();

export const maxWebhookBytes = 600_000;
export type WebhookReply = { status: number; body: Record<string, unknown> };
const reply = (status: number, body: Record<string, unknown>): WebhookReply => ({ status, body });

/**
 * Leash retries 408/425/429/5xx and treats every other status as final. Reply 503 only when a
 * retry could succeed (keys, store or chain evidence unavailable); a bad signature, a foreign
 * organization or an ineligible report are final and acknowledged.
 */
export async function receiveWebhook(
  raw: string,
  headerDeliveryId: string | null,
  store: PortalStore | null,
  organizationId: string | undefined,
): Promise<WebhookReply> {
  if (!store || !organizationId || !z.string().uuid().safeParse(organizationId).success)
    return reply(503, { error: 'receiver_not_configured' });
  if (raw.length > maxWebhookBytes) return reply(413, { error: 'too_large' });
  let outer;
  try {
    outer = envelopeSchema.parse(JSON.parse(raw));
  } catch {
    return reply(400, { error: 'malformed' });
  }
  let jwks;
  try {
    jwks = await trustedKeys();
  } catch {
    return reply(503, { error: 'keys_unavailable' });
  }
  let delivery;
  try {
    delivery = deliverySchema.parse(verifyEnvelope(outer, jwks));
  } catch {
    return reply(401, { error: 'invalid_signature' });
  }
  // The signed delivery ID is authoritative; a different header means the request was altered.
  if (headerDeliveryId && headerDeliveryId !== delivery.delivery_id)
    return reply(400, { error: 'delivery_id_mismatch' });
  if (delivery.organization_id !== organizationId)
    return reply(403, { error: 'wrong_organization' });
  try {
    if (await store.seen(delivery.delivery_id))
      return reply(200, { received: true, duplicate: true });
  } catch {
    return reply(503, { error: 'store_unavailable' });
  }
  const verify = () => verifyReport(delivery.result, jwks, organizationId, delivery.request_id);
  let v: Verified;
  try {
    v = verify();
  } catch {
    // Retries carry identical bytes, so a stale or incomplete report will not improve.
    return reply(200, { received: true, unlocked: false, reason: 'report_not_accepted' });
  }
  const admission = await evaluateAdmission(delivery.result, v, verify);
  if (admission.status === 'error') return reply(503, { error: 'evidence_unavailable' });
  const unlocked = admission.status === 'eligible';
  try {
    await store.record(delivery.delivery_id, {
      request_id: v.request_id,
      run_id: v.run_id,
      unlocked,
      status: admission.status,
      message: admission.message,
      reference: v.reference,
      ens: v.agent?.ens ?? null,
      issued_at: new Date(v.issued_at),
    });
  } catch {
    return reply(503, { error: 'store_unavailable' });
  }
  return reply(200, { received: true, unlocked });
}
