CREATE TABLE app_user (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email      text,
  name       text,
  created_at timestamptz NOT NULL DEFAULT now()
);
