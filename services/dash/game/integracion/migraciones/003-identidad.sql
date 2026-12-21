-- La visibilidad no forma parte del perfil que reproduce el motor.
ALTER TABLE players ADD COLUMN board_visible INTEGER NOT NULL DEFAULT 0 CHECK(board_visible IN (0,1));

-- Los apodos ya elegidos por cuentas siguen siendo suyos. Un antiguo
-- invitado puede conservar su etiqueta local, pero no reservar un nombre.
UPDATE players SET alias_key=NULL WHERE guest=1 AND alias_key IS NOT NULL;
UPDATE players SET board_visible=1 WHERE guest=0 AND alias_key IS NOT NULL;

CREATE TABLE alias_history(
 id INTEGER PRIMARY KEY,
 uid TEXT NOT NULL REFERENCES players(uid),
 old_alias TEXT,
 new_alias TEXT NOT NULL,
 kind TEXT NOT NULL CHECK(kind IN ('legacy','player','admin')),
 cost INTEGER NOT NULL CHECK(cost IN (0,50000)),
 rev INTEGER NOT NULL,
 at INTEGER NOT NULL,
 actor TEXT NOT NULL,
 reason TEXT,
 op TEXT,
 digest TEXT,
 CHECK(kind='player' OR cost=0),
 CHECK(kind<>'admin' OR (reason IS NOT NULL AND op IS NOT NULL AND digest IS NOT NULL AND old_alias IS NOT NULL)),
 UNIQUE(uid,rev)
) STRICT;
CREATE UNIQUE INDEX alias_admin_op ON alias_history(actor,op) WHERE kind='admin';
INSERT INTO alias_history(uid,new_alias,kind,cost,rev,at,actor)
 SELECT uid,json_extract(profile,'$.alias'),'legacy',0,rev,updated,uid FROM players WHERE alias_key IS NOT NULL;

CREATE TRIGGER alias_history_frozen_update BEFORE UPDATE ON alias_history
 BEGIN SELECT RAISE(ABORT,'Historial de apodos inmutable'); END;
CREATE TRIGGER alias_history_frozen_delete BEFORE DELETE ON alias_history
 BEGIN SELECT RAISE(ABORT,'Historial de apodos inmutable'); END;
PRAGMA user_version=3;
