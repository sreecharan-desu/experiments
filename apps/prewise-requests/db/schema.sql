-- Applied automatically on first use when DATABASE_URL is set.
CREATE TABLE IF NOT EXISTS requests (
  id          uuid PRIMARY KEY,
  title       text NOT NULL,
  description text NOT NULL,
  status      text NOT NULL CHECK (status IN ('Draft', 'Submitted', 'Approved', 'Rejected', 'Cancelled')),
  created_by  text NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS requests_created_by_idx ON requests (created_by);
CREATE INDEX IF NOT EXISTS requests_status_idx ON requests (status);

CREATE TABLE IF NOT EXISTS request_history (
  id          uuid PRIMARY KEY,
  request_id  uuid NOT NULL REFERENCES requests (id) ON DELETE CASCADE,
  from_status text,
  to_status   text NOT NULL,
  actor_id    text NOT NULL,
  at          timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS request_history_request_idx ON request_history (request_id, at);
