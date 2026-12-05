import { z } from 'zod';

const label = z.string().trim().min(1).max(120);
export const platformUrl = z
  .string()
  .url()
  .max(2048)
  .refine((value) => {
    const u = new URL(value);
    return (
      !u.username &&
      !u.password &&
      !u.hash &&
      !u.search &&
      (u.protocol === 'https:' ||
        (u.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(u.hostname)))
    );
  }, 'Use HTTPS without credentials, query or fragment (loopback HTTP is allowed locally)');
export const permissionSchema = z.string().regex(/^[a-z][a-z0-9_.-]{0,63}:[a-z][a-z0-9_.-]{0,63}$/);
export const platformAgentInput = z
  .object({
    name: label,
    description: z.string().trim().max(1000).default(''),
    endpoint: platformUrl,
    public_key: z.string().min(40).max(2048),
  })
  .strict();
export const eventInput = z
  .object({
    name: label,
    description: z.string().trim().min(1).max(2000),
    kind: z.enum(['hackathon', 'task', 'event']),
    resource: z.string().trim().min(1).max(512),
    expires_at: z.string().datetime({ offset: true }),
    redirect_uri: platformUrl.optional(),
    roles: z
      .array(
        z
          .object({
            name: label,
            permissions: z
              .array(permissionSchema)
              .min(1)
              .max(20)
              .refine((a) => new Set(a).size === a.length),
            max_calls: z.number().int().min(1).max(1000000),
          })
          .strict(),
      )
      .min(1)
      .max(12)
      .refine((a) => new Set(a.map((r) => r.name)).size === a.length),
  })
  .strict();
export type PlatformAgentInput = z.infer<typeof platformAgentInput>;
export type PlatformEventInput = z.infer<typeof eventInput>;
export interface PlatformAgent extends PlatformAgentInput {
  id: string;
  created_at: string;
  disabled_at: string | null;
}
export interface PlatformEvent extends PlatformEventInput {
  id: string;
  organization_id: string;
  organization_name: string;
  closed_at: string | null;
}
export interface PlatformConnection {
  agent_endpoint: string;
  agent_public_key: string;
  id: string;
  agent_id: string;
  agent_name: string;
  event_id: string;
  event_name: string;
  organization_name: string;
  role: string;
  permissions: string[];
  resource: string;
  max_calls: number;
  used_calls: number;
  expires_at: string;
  revoked_at: string | null;
  created_at: string;
  active: boolean;
}
export interface PlatformDecision {
  id: string;
  connection_id: string;
  action: string;
  resource: string;
  allowed: boolean;
  reason: string;
  created_at: string;
}
