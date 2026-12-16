-- One synthetic account; row locking serializes atomic state transitions.
-- Production should normalize entities and enforce per-account authorization.
CREATE TABLE IF NOT EXISTS account_brief_state (
 id text PRIMARY KEY CHECK (id = 'demo'),
 payload jsonb NOT NULL,
 updated_at timestamptz NOT NULL DEFAULT now()
);
