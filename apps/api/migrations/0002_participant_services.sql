-- Part 1 participant services: request-bound operator consent and GitHub installation binding.
CREATE TABLE consent_records (
  request_id uuid PRIMARY KEY REFERENCES agent_requests(id),
  organization_id uuid NOT NULL REFERENCES organizations(id),
  operator text NOT NULL CHECK (operator ~ '^0x[0-9a-fA-F]{40}$'),
  statement_sha256 text NOT NULL CHECK (statement_sha256 ~ '^[0-9a-f]{64}$'),
  signature text NOT NULL CHECK (length(signature) BETWEEN 1 AND 4096),
  verified_at timestamptz NOT NULL,
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz,
  CHECK (expires_at > verified_at)
);
CREATE TABLE github_install_nonces (
  nonce text PRIMARY KEY CHECK (length(nonce) BETWEEN 16 AND 128),
  request_id uuid NOT NULL REFERENCES agent_requests(id),
  used_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX github_install_nonce_request ON github_install_nonces(request_id);
CREATE TABLE github_installations (
  request_id uuid PRIMARY KEY REFERENCES agent_requests(id),
  installation_id bigint NOT NULL CHECK (installation_id > 0),
  github_user_id bigint NOT NULL CHECK (github_user_id > 0),
  github_login text NOT NULL CHECK (length(github_login) BETWEEN 1 AND 100),
  repo text NOT NULL,
  permissions jsonb NOT NULL,
  repository_selection text NOT NULL CHECK (repository_selection IN ('all', 'selected')),
  verified_at timestamptz NOT NULL
);
