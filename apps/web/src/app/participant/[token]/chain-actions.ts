'use server';
import { z } from 'zod';
import { participantCall } from '@/lib/participant/client';
import { previewSchema, purposeSchema, type Purpose } from '@/lib/participant/approval-schema';

export async function previewApproval(token: string, purpose: Purpose) {
  return participantCall(
    token,
    '/approvals/' + purposeSchema.parse(purpose) + '/preview',
    previewSchema,
    {},
  );
}

export async function acceptChainApproval(token: string, purpose: Purpose, signature: string) {
  return participantCall(
    token,
    '/approvals/' + purposeSchema.parse(purpose) + '/accept',
    z.object({ accepted: z.literal(true) }),
    {
      signature: z
        .string()
        .regex(/^0x[0-9a-fA-F]{130}$/)
        .parse(signature),
    },
  );
}

export async function withdrawConsent(token: string, statement: string, signature: string) {
  return participantCall(token, '/revoke', z.object({ revoked: z.literal(true) }), {
    statement: z.string().max(4096).parse(statement),
    signature: z
      .string()
      .regex(/^0x[0-9a-fA-F]{130}$/)
      .parse(signature),
  });
}
export async function withdrawalStatement(token: string) {
  return participantCall(
    token,
    '/revoke',
    z.object({ revocation_statement: z.string().max(4096) }),
  );
}
