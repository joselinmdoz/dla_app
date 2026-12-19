-- La línea V7 comparte el formato de perfil local v6. La autoridad del libro
-- authenticated está en este archivo privado, nunca en el JSON que suba el cliente.
CREATE TABLE IF NOT EXISTS players(
 uid TEXT PRIMARY KEY,profile TEXT NOT NULL CHECK(json_valid(profile)),rev INTEGER NOT NULL CHECK(rev>=0),
 created INTEGER NOT NULL,updated INTEGER NOT NULL,
 guest INTEGER NOT NULL DEFAULT 0 CHECK (guest IN (0,1)),
 alias_key TEXT UNIQUE
) STRICT;
CREATE TABLE IF NOT EXISTS identities(
 subject TEXT PRIMARY KEY,uid TEXT NOT NULL UNIQUE REFERENCES players(uid),linked INTEGER NOT NULL
) STRICT;
CREATE TABLE IF NOT EXISTS guests(
 digest TEXT PRIMARY KEY,uid TEXT NOT NULL UNIQUE REFERENCES players(uid),expires INTEGER NOT NULL,claimed INTEGER
) STRICT;
CREATE TABLE IF NOT EXISTS archives(
 uid TEXT PRIMARY KEY REFERENCES players(uid),fingerprint TEXT UNIQUE NOT NULL,summary TEXT NOT NULL,created INTEGER NOT NULL
) STRICT;
CREATE TABLE IF NOT EXISTS runs(
 id TEXT PRIMARY KEY, uid TEXT NOT NULL REFERENCES players(uid),
 map INTEGER NOT NULL CHECK(map BETWEEN 0 AND 15),hero INTEGER NOT NULL CHECK(hero IN(0,1)),
 level INTEGER NOT NULL CHECK(level BETWEEN 1 AND 97),started INTEGER NOT NULL,finished INTEGER,
 status TEXT NOT NULL CHECK(status IN ('active','done','cancelled')),
 score INTEGER,skill INTEGER,alias TEXT,province INTEGER,boxes INTEGER,
 eligible INTEGER NOT NULL DEFAULT 1 CHECK(eligible IN(0,1)),
 seed INTEGER NOT NULL,version TEXT NOT NULL,snapshot TEXT NOT NULL,nonce_hash TEXT NOT NULL UNIQUE,
 inputs TEXT,digest TEXT,ticks INTEGER,coins INTEGER,meters INTEGER,
 abandoned INTEGER NOT NULL DEFAULT 0,attempts INTEGER NOT NULL DEFAULT 0
) STRICT;
CREATE UNIQUE INDEX IF NOT EXISTS active_user ON runs(uid) WHERE status='active';
CREATE INDEX IF NOT EXISTS score_by_map ON runs(map,finished,score) WHERE status='done';
CREATE INDEX IF NOT EXISTS score_by_region ON runs(province,finished,score) WHERE status='done';
CREATE INDEX IF NOT EXISTS own_runs ON runs(uid,started);
CREATE TABLE IF NOT EXISTS commands(
 uid TEXT NOT NULL REFERENCES players(uid),op TEXT NOT NULL,kind TEXT NOT NULL,digest TEXT NOT NULL,
 result TEXT NOT NULL,created INTEGER NOT NULL,PRIMARY KEY(uid,op)
) STRICT;
PRAGMA user_version=1;
