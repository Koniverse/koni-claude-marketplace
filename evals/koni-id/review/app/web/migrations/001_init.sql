CREATE TABLE app_user (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  koni_sub   text NOT NULL,
  email      text NOT NULL UNIQUE,
  name       text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE product_session (
  id               text PRIMARY KEY,
  user_id          uuid NOT NULL REFERENCES app_user (id) ON DELETE CASCADE,
  koni_id_tokens   jsonb,
  unanswered_since timestamptz,
  expires_at       timestamptz NOT NULL
);
CREATE INDEX product_session_expires_at ON product_session (expires_at);
