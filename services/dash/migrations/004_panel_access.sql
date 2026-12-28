ALTER TABLE login_attempts ADD COLUMN purpose TEXT NOT NULL DEFAULT 'player'
  CHECK(purpose IN ('player','admin'));
CREATE TABLE panel_sessions (
 digest TEXT PRIMARY KEY,
 subject TEXT NOT NULL,
 csrf TEXT NOT NULL,
 expires BIGINT NOT NULL,
 created BIGINT NOT NULL
);
CREATE INDEX panel_sessions_subject ON panel_sessions(subject);
CREATE INDEX panel_sessions_expiry ON panel_sessions(expires);
