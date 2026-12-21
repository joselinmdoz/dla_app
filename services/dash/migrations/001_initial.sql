CREATE TABLE players (
 uid TEXT PRIMARY KEY, profile TEXT NOT NULL CHECK(jsonb_typeof(profile::jsonb)='object'),
 rev INTEGER NOT NULL DEFAULT 0 CHECK(rev>=0), created BIGINT NOT NULL, updated BIGINT NOT NULL,
 guest INTEGER NOT NULL DEFAULT 0 CHECK(guest IN (0,1)), alias_key TEXT UNIQUE,
 board_visible INTEGER NOT NULL DEFAULT 0 CHECK(board_visible IN (0,1)),
 CHECK ((profile::jsonb->>'coins')::bigint BETWEEN 0 AND 9007199254740991),
 CHECK ((profile::jsonb->>'tickets')::bigint BETWEEN 0 AND 9007199254740991)
);
CREATE TABLE identities (
 subject TEXT PRIMARY KEY, uid TEXT UNIQUE NOT NULL REFERENCES players(uid),
 account_uid TEXT NOT NULL UNIQUE, linked BIGINT NOT NULL, blocked BOOLEAN NOT NULL DEFAULT false
);
CREATE TABLE guests (
 digest TEXT PRIMARY KEY, uid TEXT UNIQUE NOT NULL REFERENCES players(uid), expires BIGINT NOT NULL, claimed BIGINT
);
CREATE TABLE sessions (
 digest TEXT PRIMARY KEY, subject TEXT NOT NULL, role TEXT NOT NULL CHECK(role IN ('player','guest')),
 csrf TEXT NOT NULL, expires BIGINT NOT NULL, created BIGINT NOT NULL
);
CREATE INDEX sessions_subject ON sessions(subject);
CREATE INDEX sessions_expiry ON sessions(expires);
CREATE TABLE login_attempts (
 state_hash TEXT PRIMARY KEY, verifier TEXT NOT NULL, expires BIGINT NOT NULL
);
CREATE TABLE archives (
 uid TEXT PRIMARY KEY REFERENCES players(uid), fingerprint TEXT UNIQUE NOT NULL,
 summary TEXT NOT NULL CHECK(jsonb_typeof(summary::jsonb)='object'), created BIGINT NOT NULL
);
CREATE TABLE runs (
 id TEXT PRIMARY KEY, uid TEXT NOT NULL REFERENCES players(uid),
 map INTEGER NOT NULL CHECK(map BETWEEN 0 AND 15), hero INTEGER NOT NULL CHECK(hero IN (0,1)),
 level INTEGER NOT NULL CHECK(level BETWEEN 1 AND 97), started BIGINT NOT NULL, finished BIGINT,
 status TEXT NOT NULL CHECK(status IN ('active','done','cancelled')),
 score BIGINT, skill BIGINT, alias TEXT, province INTEGER, boxes INTEGER,
 eligible INTEGER NOT NULL DEFAULT 1 CHECK(eligible IN (0,1)), seed BIGINT NOT NULL,
 version TEXT NOT NULL, snapshot TEXT NOT NULL, nonce_hash TEXT NOT NULL UNIQUE,
 inputs TEXT, digest TEXT, ticks INTEGER, coins BIGINT, meters BIGINT,
 abandoned INTEGER NOT NULL DEFAULT 0, attempts INTEGER NOT NULL DEFAULT 0
);
CREATE UNIQUE INDEX active_user ON runs(uid) WHERE status='active';
CREATE INDEX own_runs ON runs(uid,started);
CREATE INDEX rank_runs ON runs(finished,score) WHERE status='done';
CREATE TABLE commands (
 uid TEXT NOT NULL REFERENCES players(uid), op TEXT NOT NULL, kind TEXT NOT NULL,
 digest TEXT NOT NULL, result TEXT NOT NULL, created BIGINT NOT NULL, PRIMARY KEY(uid,op)
);
CREATE TABLE run_rules (
 id TEXT PRIMARY KEY REFERENCES runs(id), equalized INTEGER NOT NULL CHECK(equalized IN (0,1)),
 contract TEXT NOT NULL, reason TEXT, actions INTEGER, rows_passed INTEGER
);
CREATE TABLE start_ops (
 uid TEXT NOT NULL REFERENCES players(uid), op TEXT NOT NULL, digest TEXT NOT NULL,
 race TEXT NOT NULL UNIQUE REFERENCES runs(id), PRIMARY KEY(uid,op)
);
CREATE TABLE alias_history (
 id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY, uid TEXT NOT NULL REFERENCES players(uid),
 old_alias TEXT, new_alias TEXT NOT NULL, shape TEXT NOT NULL,
 kind TEXT NOT NULL CHECK(kind IN ('player','admin')), cost INTEGER NOT NULL CHECK(cost IN (0,50000)),
 rev INTEGER NOT NULL, at BIGINT NOT NULL, actor TEXT NOT NULL, reason TEXT, op TEXT, digest TEXT,
 UNIQUE(uid,rev)
);
CREATE INDEX alias_shapes ON alias_history(shape);
CREATE UNIQUE INDEX alias_admin_op ON alias_history(actor,op) WHERE kind='admin';
CREATE TABLE reward_runs (
 run_id TEXT PRIMARY KEY REFERENCES runs(id), owner TEXT NOT NULL REFERENCES players(uid), granted BIGINT NOT NULL
);
CREATE TABLE reward_boxes (
 id TEXT PRIMARY KEY, run_id TEXT NOT NULL REFERENCES reward_runs(run_id), ordinal INTEGER NOT NULL CHECK(ordinal>0),
 opened BIGINT, reward JSONB, UNIQUE(run_id,ordinal), CHECK((opened IS NULL)=(reward IS NULL))
);
CREATE TABLE audit (
 id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY, at BIGINT NOT NULL,
 actor TEXT NOT NULL, event TEXT NOT NULL, details JSONB NOT NULL
);
CREATE INDEX audit_time ON audit(at);
CREATE TABLE game_settings (
 id INTEGER PRIMARY KEY CHECK(id=1), revision INTEGER NOT NULL DEFAULT 0,
 ranking_enabled BOOLEAN NOT NULL DEFAULT false, maintenance BOOLEAN NOT NULL DEFAULT false,
 message TEXT NOT NULL DEFAULT '', updated_at BIGINT NOT NULL
);
INSERT INTO game_settings(id,updated_at) VALUES(1,0);
CREATE FUNCTION immutable_history() RETURNS trigger LANGUAGE plpgsql AS $$
 BEGIN RAISE EXCEPTION 'Immutable history'; END;
$$;
CREATE TRIGGER immutable_audit BEFORE UPDATE OR DELETE ON audit FOR EACH ROW EXECUTE FUNCTION immutable_history();
CREATE TRIGGER immutable_aliases BEFORE UPDATE OR DELETE ON alias_history FOR EACH ROW EXECUTE FUNCTION immutable_history();
CREATE TRIGGER immutable_rewards BEFORE UPDATE OR DELETE ON reward_runs FOR EACH ROW EXECUTE FUNCTION immutable_history();
