import { createServer, type IncomingMessage } from 'node:http';
import { timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
import {
  executorAccount,
  receiptJobSchema,
  receiptJobToken,
  receiptJson,
  signRuntimeReceipt,
  type ReceiptJob,
} from './receipt.js';
import {
  agentEndpoint,
  InsufficientReadme,
  attest,
  jobSchema,
  jobToken,
  publicKey,
  research,
  type Job,
  type Summary,
} from './index.js';

const requestSchema = z
  .object({
    jsonrpc: z.literal('2.0'),
    id: z.string().uuid(),
    method: z.literal('message/send'),
    params: z
      .object({
        message: z
          .object({
            kind: z.literal('message'),
            role: z.literal('user'),
            messageId: z.string().uuid(),
            parts: z.tuple([
              z
                .object({
                  kind: z.literal('data'),
                  data: z.union([
                    jobSchema,
                    receiptJobSchema.transform((job) => JSON.parse(receiptJson(job)) as ReceiptJob),
                  ]),
                })
                .strict(),
            ]),
          })
          .strict(),
      })
      .strict(),
  })
  .strict();
async function body(req: IncomingMessage) {
  const chunks: Buffer[] = [];
  let n = 0;
  for await (const chunk of req) {
    const b = Buffer.from(chunk);
    n += b.length;
    if (n > 8192) throw Error('Request too large');
    chunks.push(b);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8')) as unknown;
}
export function createRuntime(options: {
  origin: string;
  secret: string;
  seed: string;
  executorSeed?: string;
  receipt?: string;
  maxGasPrice?: bigint;
  run?: (repo: string, commit: string, signal: AbortSignal) => Promise<Summary>;
}) {
  if (options.secret.length < 32 || options.seed.length < 32 || options.seed === options.secret)
    throw Error('Independent runtime secrets of at least 32 characters required');
  if (options.executorSeed || options.receipt || options.maxGasPrice) {
    if (
      !options.executorSeed ||
      !options.receipt ||
      !options.maxGasPrice ||
      options.maxGasPrice <= 0n ||
      options.executorSeed.length < 32 ||
      [options.seed, options.secret].includes(options.executorSeed)
    )
      throw Error(
        'Receipt signing requires an independent executor seed, receipt and positive fee cap',
      );
  }
  // Validate startup configuration before serving requests. Invalid origins must not crash a listener.
  agentEndpoint(options.origin, '00000000-0000-4000-8000-000000000000');
  let active = 0;
  const used = new Map<string, number>();
  const server = createServer(async (req, res) => {
    const reply = (status: number, data: unknown) => {
      res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' });
      res.end(JSON.stringify(data));
    };
    const path = /^\/agents\/([\da-f-]{36})(\/\.well-known\/agent-card\.json)?$/i.exec(
      req.url ?? '',
    );
    if (!path || !z.string().uuid().safeParse(path[1]).success)
      return reply(404, { error: 'Unknown agent' });
    const requestId = path[1]!,
      url = agentEndpoint(options.origin, requestId);
    if (req.method === 'GET' && path[2])
      return reply(200, {
        name: 'Leash repository researcher',
        description: 'Reads one public repository README at a pinned commit.',
        url,
        protocolVersion: '0.3.0',
        version: '1.0',
        preferredTransport: 'JSONRPC',
        capabilities: {},
        defaultInputModes: ['application/json'],
        defaultOutputModes: ['application/json'],
        skills: [
          {
            id: 'repo-summary-v1',
            name: 'Repository summary',
            description:
              'Extracts the first heading and introductory prose from the approved README.',
            tags: ['github'],
          },
        ],
        securitySchemes: { job: { type: 'http', scheme: 'bearer' } },
        security: [{ job: [] }],
        leash_signing_key: publicKey(options.seed, requestId),
        ...(options.executorSeed
          ? { leash_executor_address: executorAccount(options.executorSeed, requestId).address }
          : {}),
      });
    if (req.method !== 'POST' || path[2]) return reply(405, { error: 'Unsupported method' });
    if (active >= 8) return reply(429, { error: 'Runtime busy' });
    active++;
    try {
      const rpc = requestSchema.safeParse(await body(req));
      if (!rpc.success)
        return reply(400, {
          jsonrpc: '2.0',
          id: null,
          error: { code: -32602, message: 'Invalid job' },
        });
      const job: Job | ReceiptJob = rpc.data.params.message.parts[0].data;
      const token = Buffer.from(req.headers.authorization ?? ''),
        expected = Buffer.from(
          'Bearer ' +
            (job.operation === 'sign-receipt'
              ? receiptJobToken(job, options.secret)
              : jobToken(job, options.secret)),
        );
      if (
        job.request_id !== requestId ||
        job.expires_at <= Date.now() ||
        job.expires_at > Date.now() + 60000 ||
        token.length !== expected.length ||
        !timingSafeEqual(token, expected)
      )
        return reply(403, { error: 'Invalid or expired job authorization' });
      for (const [nonce, expiry] of used) if (expiry <= Date.now()) used.delete(nonce);
      if (used.has(job.nonce)) return reply(409, { error: 'Job was already accepted' });
      if (used.size >= 2048) return reply(429, { error: 'Runtime busy' });
      used.set(job.nonce, job.expires_at);
      if (job.operation === 'sign-receipt') {
        if (!options.executorSeed || !options.receipt || !options.maxGasPrice)
          return reply(503, { error: 'Receipt signing is not configured' });
        try {
          const signature = await signRuntimeReceipt(job, {
            seed: options.seed,
            executorSeed: options.executorSeed,
            receipt: options.receipt,
            maxGasPrice: options.maxGasPrice,
          });
          return reply(200, { jsonrpc: '2.0', id: rpc.data.id, result: { signature } });
        } catch {
          return reply(403, { error: 'Receipt request refused by runtime policy' });
        }
      }
      const summary =
        job.operation === 'probe'
          ? null
          : await (options.run ?? research)(job.repo, job.commit!, AbortSignal.timeout(8000));
      return reply(200, {
        jsonrpc: '2.0',
        id: rpc.data.id,
        result: {
          kind: 'message',
          role: 'agent',
          messageId: rpc.data.id,
          parts: [{ kind: 'data', data: attest(options.seed, job, summary) }],
        },
      });
    } catch (error) {
      if (error instanceof InsufficientReadme)
        return reply(422, { error: 'README did not satisfy repo-summary-v1' });
      return reply(503, { error: 'Job could not complete within runtime limits' });
    } finally {
      active--;
    }
  });
  server.requestTimeout = 10000;
  server.headersTimeout = 8000;
  server.setTimeout(10000, (s) => s.destroy());
  return server;
}
