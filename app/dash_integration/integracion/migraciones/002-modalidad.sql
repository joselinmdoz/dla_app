-- Ampliación aditiva. La ausencia de fila identifica una carrera anterior a V8.
CREATE TABLE IF NOT EXISTS run_rules(
 id TEXT PRIMARY KEY REFERENCES runs(id),
 equalized INTEGER NOT NULL CHECK(equalized IN (0,1)),
 contract TEXT NOT NULL,
 reason TEXT, actions INTEGER CHECK(actions>=0), rows_passed INTEGER CHECK(rows_passed>=0)
) STRICT;
CREATE INDEX IF NOT EXISTS rank_by_player ON runs(uid,finished,skill) WHERE status='done';
CREATE INDEX IF NOT EXISTS run_mode ON run_rules(equalized,id);
PRAGMA user_version=2;
