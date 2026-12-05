CREATE TABLE platform_challenges (
  id uuid PRIMARY KEY,
  subject text NOT NULL,
  purpose text NOT NULL CHECK (purpose IN ('login', 'agent')),
  message text NOT NULL,
  data jsonb NOT NULL DEFAULT '{}',
  expires_at timestamptz NOT NULL,
  consumed_at timestamptz
);
CREATE INDEX platform_challenge_expiry ON platform_challenges(expires_at);
CREATE TABLE platform_sessions (
  token_hash text PRIMARY KEY,
  owner text NOT NULL,
  expires_at timestamptz NOT NULL
);
CREATE TABLE platform_agents (
  id uuid PRIMARY KEY,
  owner text NOT NULL,
  name text NOT NULL,
  description text NOT NULL,
  endpoint text NOT NULL,
  public_key text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  disabled_at timestamptz
);
CREATE INDEX platform_agent_owner ON platform_agents(owner);
CREATE TABLE platform_events (
  id uuid PRIMARY KEY,
  organization_id uuid NOT NULL REFERENCES organizations(id),
  input jsonb NOT NULL,
  expires_at timestamptz NOT NULL,
  closed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX platform_event_org ON platform_events(organization_id);
CREATE TABLE platform_connections (
  id uuid PRIMARY KEY,
  agent_id uuid NOT NULL REFERENCES platform_agents(id),
  event_id uuid NOT NULL REFERENCES platform_events(id),
  role text NOT NULL,
  permissions jsonb NOT NULL,
  resource text NOT NULL,
  max_calls integer NOT NULL CHECK (max_calls > 0),
  used_calls integer NOT NULL DEFAULT 0 CHECK (used_calls >= 0),
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  revoked_at timestamptz,
  UNIQUE (event_id, agent_id)
);
CREATE INDEX platform_connection_agent ON platform_connections(agent_id);
CREATE INDEX platform_connection_event ON platform_connections(event_id);
CREATE TABLE platform_connect_sessions (
  id uuid PRIMARY KEY,
  event_id uuid NOT NULL REFERENCES platform_events(id),
  role text NOT NULL,
  redirect_uri text NOT NULL,
  state text NOT NULL,
  code_challenge text NOT NULL,
  expires_at timestamptz NOT NULL,
  consumed_at timestamptz
);
CREATE TABLE platform_codes (
  code_hash text PRIMARY KEY,
  session_id uuid NOT NULL UNIQUE REFERENCES platform_connect_sessions(id),
  connection_id uuid NOT NULL REFERENCES platform_connections(id),
  expires_at timestamptz NOT NULL,
  consumed_at timestamptz
);
CREATE TABLE platform_tokens (
  token_hash text PRIMARY KEY,
  connection_id uuid NOT NULL REFERENCES platform_connections(id),
  expires_at timestamptz NOT NULL
);
CREATE TABLE platform_decisions (
  id uuid PRIMARY KEY,
  connection_id uuid NOT NULL REFERENCES platform_connections(id),
  idempotency_key text NOT NULL,
  input_hash text NOT NULL,
  action text NOT NULL,
  resource text NOT NULL,
  allowed boolean NOT NULL,
  reason text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (connection_id, idempotency_key)
);
