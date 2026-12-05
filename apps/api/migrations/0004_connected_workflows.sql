-- Additive ownership and execution records. Existing grants and quotas are unchanged.
CREATE TABLE platform_organization_owners (
  owner text PRIMARY KEY,
  organization_id uuid NOT NULL UNIQUE REFERENCES organizations(id),
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE platform_agents ADD COLUMN managed boolean NOT NULL DEFAULT false;
CREATE TABLE platform_agent_operations (
  owner text NOT NULL,
  idempotency_key text NOT NULL,
  input_hash text NOT NULL,
  agent_id uuid NOT NULL REFERENCES platform_agents(id),
  PRIMARY KEY (owner, idempotency_key)
);
CREATE TABLE platform_jobs (
  id uuid PRIMARY KEY,
  organization_id uuid NOT NULL REFERENCES organizations(id),
  connection_id uuid NOT NULL REFERENCES platform_connections(id),
  agent_id uuid NOT NULL REFERENCES platform_agents(id),
  decision_id uuid NOT NULL UNIQUE REFERENCES platform_decisions(id),
  token_hash text NOT NULL,
  idempotency_key text NOT NULL,
  repo text NOT NULL,
  state text NOT NULL CHECK (state IN ('queued','running','succeeded','failed','cancelled')),
  attempts integer NOT NULL DEFAULT 0 CHECK (attempts BETWEEN 0 AND 3),
  lease_token uuid,
  lease_until timestamptz,
  available_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  result jsonb,
  error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (connection_id, idempotency_key)
);
CREATE INDEX platform_job_queue ON platform_jobs(available_at, created_at) WHERE state IN ('queued','running');
CREATE INDEX platform_job_org ON platform_jobs(organization_id, created_at);
CREATE INDEX platform_job_agent ON platform_jobs(agent_id, created_at);
