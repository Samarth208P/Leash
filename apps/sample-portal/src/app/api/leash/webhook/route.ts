import { portalStore } from '../../../../server/store.js';
import { maxWebhookBytes, receiveWebhook } from '../../../../server/webhook.js';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const length = Number(request.headers.get('content-length') ?? 0);
  const result =
    length > maxWebhookBytes
      ? { status: 413, body: { error: 'too_large' } }
      : await receiveWebhook(
          await request.text(),
          request.headers.get('leash-delivery-id'),
          portalStore(),
          process.env.LEASH_ORGANIZATION_ID,
        );
  return Response.json(result.body, {
    status: result.status,
    headers: { 'Cache-Control': 'no-store' },
  });
}
