-- Se conserva el identificador del cliente al vincular el libro del invitado.
ALTER TABLE identities ADD COLUMN account_uid TEXT;
UPDATE identities SET account_uid=uid WHERE account_uid IS NULL;
CREATE UNIQUE INDEX identity_per_account ON identities(account_uid);
CREATE TRIGGER stable_account BEFORE UPDATE OF account_uid ON identities
WHEN OLD.account_uid IS NOT NEW.account_uid BEGIN SELECT RAISE(ABORT,'Identificador estable'); END;
-- El nonce de la carrera sigue almacenándose sólo como huella en runs.
CREATE TABLE start_ops(
 uid TEXT NOT NULL REFERENCES players(uid),
 op TEXT NOT NULL,
 digest TEXT NOT NULL,
 race TEXT NOT NULL UNIQUE REFERENCES runs(id),
 PRIMARY KEY(uid,op)
) STRICT;
PRAGMA user_version=4;
