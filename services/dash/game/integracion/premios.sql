-- V10 • Libro independiente del progreso virtual. Requiere players y runs.
-- Las revisiones son inmutables. Todas las cantidades monetarias están en centavos.
CREATE TABLE IF NOT EXISTS prize_campaigns (
  seq INTEGER PRIMARY KEY,
  id TEXT NOT NULL,
  revision INTEGER NOT NULL CHECK(revision>0),
  at INTEGER NOT NULL,
  actor TEXT NOT NULL,
  config TEXT NOT NULL CHECK(json_valid(config) AND json_extract(config,'$.id')=id
    AND json_extract(config,'$.revision')=revision
    AND json_extract(config,'$.budget') BETWEEN 500 AND 100000
    AND json_extract(config,'$.maximum') BETWEEN 1 AND 200),
  UNIQUE(id,revision)
) STRICT;
CREATE VIEW IF NOT EXISTS prize_current AS
  SELECT c.* FROM prize_campaigns c WHERE NOT EXISTS
    (SELECT 1 FROM prize_campaigns newer WHERE newer.id=c.id AND newer.revision>c.revision);

CREATE TABLE IF NOT EXISTS prize_runs (
  runId TEXT PRIMARY KEY REFERENCES runs(id),
  owner TEXT NOT NULL REFERENCES players(uid),
  granted INTEGER NOT NULL,
  campaign TEXT,
  revision INTEGER,
  CHECK ((campaign IS NULL)=(revision IS NULL)),
  FOREIGN KEY(campaign,revision) REFERENCES prize_campaigns(id,revision)
) STRICT;
CREATE INDEX IF NOT EXISTS prize_runs_account ON prize_runs(owner,granted);
CREATE TRIGGER IF NOT EXISTS prize_check_run BEFORE INSERT ON prize_runs
WHEN NOT EXISTS (
 SELECT 1 FROM runs r WHERE r.id=NEW.runId AND r.uid=NEW.owner AND r.status='done'
 AND r.started<=r.finished AND r.finished<=NEW.granted AND r.boxes>=0
 AND (NEW.campaign IS NULL OR EXISTS (
   SELECT 1 FROM prize_current c WHERE c.id=NEW.campaign AND c.revision=NEW.revision
   AND r.eligible=1 AND (SELECT guest FROM players WHERE uid=r.uid)=0 AND c.at<=r.started AND json_extract(c.config,'$.active')=1
   AND json_extract(c.config,'$.start')<=r.started AND NEW.granted<json_extract(c.config,'$.end')
   AND json_extract(c.config,'$.minLevel')<=r.level
 ))
)
BEGIN SELECT RAISE(ABORT,'Partida no elegible'); END;

CREATE TABLE IF NOT EXISTS prize_boxes (
  id TEXT PRIMARY KEY,
  runId TEXT NOT NULL REFERENCES prize_runs(runId),
  ordinal INTEGER NOT NULL CHECK(ordinal>0),
  opened INTEGER,
  kind TEXT CHECK(kind IN ('coins','tickets','coupon')),
  amount INTEGER,
  weights TEXT,
  couponId TEXT REFERENCES prize_coupons(id) DEFERRABLE INITIALLY DEFERRED,
  version TEXT,
  draw INTEGER,
  hero INTEGER,
  skin INTEGER,
  converted INTEGER,
  snapshot TEXT,
  UNIQUE(runId,ordinal),
  UNIQUE(couponId),
  CHECK (
    (opened IS NULL AND kind IS NULL AND amount IS NULL AND weights IS NULL AND couponId IS NULL) OR
    (opened IS NOT NULL AND kind IS NOT NULL AND amount IS NOT NULL AND json_valid(weights)
     AND ((kind='coins' AND amount BETWEEN 10 AND 96 AND couponId IS NULL) OR
          (kind='tickets' AND amount BETWEEN 1 AND 100 AND couponId IS NULL) OR
          (kind='coupon' AND amount=0 AND couponId IS NOT NULL)))
  ),
  CHECK (
   (opened IS NULL AND version IS NULL AND draw IS NULL AND hero IS NULL AND skin IS NULL AND converted IS NULL AND snapshot IS NULL)
   OR (opened IS NOT NULL AND version IS NOT NULL AND
    (version='legacy' OR (
     draw IS NOT NULL AND draw BETWEEN 0 AND 99999 AND weights IS NOT NULL AND json_array_length(weights)=7
     AND ((kind='tickets' AND hero IS NOT NULL AND hero IN(0,1) AND skin IS NOT NULL AND skin BETWEEN 1 AND 5
           AND converted IS NOT NULL AND converted>=0)
       OR (kind<>'tickets' AND hero IS NULL AND skin IS NULL AND converted IS NULL))
     AND ((kind='coupon' AND snapshot IS NOT NULL AND json_valid(snapshot))
       OR (kind<>'coupon' AND snapshot IS NULL))
    )))
  )
) STRICT;
-- FIN_TABLA_CAJAS
CREATE INDEX IF NOT EXISTS prize_boxes_pending ON prize_boxes(runId,ordinal) WHERE opened IS NULL;
CREATE TRIGGER IF NOT EXISTS prize_check_box BEFORE INSERT ON prize_boxes
WHEN NEW.opened IS NOT NULL OR NOT EXISTS(
  SELECT 1 FROM runs r WHERE r.id=NEW.runId AND r.status='done' AND NEW.ordinal<=r.boxes
)
BEGIN SELECT RAISE(ABORT,'Caja no verificada'); END;
CREATE TRIGGER IF NOT EXISTS prize_single_open BEFORE UPDATE ON prize_boxes
WHEN OLD.opened IS NOT NULL OR NEW.id<>OLD.id OR NEW.ordinal<>OLD.ordinal OR NEW.runId<>OLD.runId
 OR NEW.opened IS NULL OR NEW.version='legacy' OR NEW.opened<(SELECT granted FROM prize_runs WHERE runId=NEW.runId)
BEGIN SELECT RAISE(ABORT,'Caja cerrada a cambios'); END;

CREATE TABLE IF NOT EXISTS prize_coupons (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE CHECK (length(code)=32 AND substr(code,1,6)='PRUEBA'
    AND substr(code,7) NOT GLOB '*[^A-HJ-NP-Z2-9]*'),
  test INTEGER NOT NULL DEFAULT 1 CHECK(test=1),
  owner TEXT NOT NULL REFERENCES players(uid),
  runId TEXT NOT NULL REFERENCES prize_runs(runId),
  boxId TEXT NOT NULL UNIQUE REFERENCES prize_boxes(id),
  campaign TEXT NOT NULL,
  revision INTEGER NOT NULL,
  sku INTEGER NOT NULL CHECK(sku BETWEEN 0 AND 4),
  cents INTEGER NOT NULL CHECK(cents=CASE WHEN sku=4 THEN 1000 ELSE 500 END),
  created INTEGER NOT NULL,
  expires INTEGER NOT NULL CHECK(expires>created),
  used INTEGER,
  employee TEXT,
  reference TEXT,
  revoked INTEGER,
  revokedBy TEXT,
  reason TEXT,
  FOREIGN KEY(campaign,revision) REFERENCES prize_campaigns(id,revision),
  CHECK ((used IS NULL AND employee IS NULL AND reference IS NULL)
     OR (used IS NOT NULL AND employee IS NOT NULL AND created<=used AND used<expires AND revoked IS NULL)),
  CHECK ((revoked IS NULL AND revokedBy IS NULL AND reason IS NULL)
     OR (revoked IS NOT NULL AND revokedBy IS NOT NULL AND reason IS NOT NULL AND created<=revoked AND revoked<expires AND used IS NULL))
) STRICT;
CREATE INDEX IF NOT EXISTS prize_owner ON prize_coupons(owner,created);
CREATE INDEX IF NOT EXISTS prize_usage ON prize_coupons(campaign,sku);
CREATE INDEX IF NOT EXISTS prize_per_player ON prize_coupons(campaign,owner);
CREATE UNIQUE INDEX IF NOT EXISTS prize_unique_reference ON prize_coupons(reference)
  WHERE reference IS NOT NULL;
-- Reserva dentro de la misma transacción de apertura. Se cuentan también
-- revocados, expirados, canjeados y revisiones previas de la misma campaña.
CREATE TRIGGER IF NOT EXISTS prize_reserve BEFORE INSERT ON prize_coupons
WHEN NEW.used IS NOT NULL OR NEW.revoked IS NOT NULL OR NOT EXISTS(
 SELECT 1 FROM prize_boxes b
  JOIN prize_runs h ON h.runId=b.runId
  JOIN runs r ON h.runId=r.id
  JOIN prize_current c ON h.campaign=c.id AND h.revision=c.revision
 WHERE b.id=NEW.boxId AND b.couponId=NEW.id AND b.runId=NEW.runId AND b.kind='coupon'
  AND b.opened=NEW.created AND h.granted<=NEW.created AND r.status='done'
  AND r.eligible=1 AND (SELECT guest FROM players WHERE uid=r.uid)=0 AND r.uid=NEW.owner AND h.owner=NEW.owner AND h.campaign=NEW.campaign AND h.revision=NEW.revision
  AND json_extract(c.config,'$.active')=1 AND json_extract(c.config,'$.start')<=r.started
  AND json_extract(c.config,'$.minLevel')<=r.level AND NEW.created<json_extract(c.config,'$.end')
  AND NEW.expires=NEW.created+86400000*json_extract(c.config,'$.ttlDays')
  AND json_extract(c.config,'$.enabled['||NEW.sku||']')=1
  AND b.version=json_extract(c.config,'$.policy')
  AND json_extract(b.weights,'$['||(NEW.sku+2)||']')>0
  AND json_extract(b.snapshot,'$.sku')=NEW.sku AND json_extract(b.snapshot,'$.cents')=NEW.cents
  AND json_extract(b.snapshot,'$.product')=json_extract(c.config,'$.products['||NEW.sku||'].id')
  AND json_extract(c.config,'$.products['||NEW.sku||'].cents')=NEW.cents
  AND json_extract(b.snapshot,'$.terms')=json_extract(c.config,'$.terms')
  AND json_extract(b.snapshot,'$.rules')=json_extract(c.config,'$.rules')
  AND json_extract(b.snapshot,'$.eligibility')=json_extract(c.config,'$.eligibility')
  AND (SELECT COALESCE(sum(cents),0) FROM prize_coupons WHERE campaign=c.id)+NEW.cents<=json_extract(c.config,'$.budget')
  AND (SELECT count(*) FROM prize_coupons WHERE campaign=c.id)<json_extract(c.config,'$.maximum')
  AND (SELECT count(*) FROM prize_coupons WHERE campaign=c.id AND owner=NEW.owner)<json_extract(c.config,'$.perPlayer')
  AND (SELECT count(*) FROM prize_coupons WHERE campaign=c.id AND sku=NEW.sku)<json_extract(c.config,'$.limits['||NEW.sku||']')
)
BEGIN SELECT RAISE(ABORT,'Reserva de prueba no autorizada'); END;
CREATE TRIGGER IF NOT EXISTS prize_terminal BEFORE UPDATE ON prize_coupons
WHEN OLD.used IS NOT NULL OR OLD.revoked IS NOT NULL OR (NEW.used IS NULL AND NEW.revoked IS NULL)
 OR (NEW.used IS NOT NULL AND (NEW.reference IS NULL OR length(NEW.reference)<1 OR NEW.reference<>upper(NEW.reference)))
 OR NEW.id<>OLD.id OR NEW.code<>OLD.code OR NEW.owner<>OLD.owner OR NEW.runId<>OLD.runId
 OR NEW.boxId<>OLD.boxId OR NEW.campaign<>OLD.campaign OR NEW.revision<>OLD.revision
 OR NEW.sku<>OLD.sku OR NEW.cents<>OLD.cents OR NEW.created<>OLD.created OR NEW.expires<>OLD.expires
BEGIN SELECT RAISE(ABORT,'Cupón inmutable'); END;

-- El ticket confirma una consulta, no un canje. Solo se conserva su huella.
CREATE TABLE IF NOT EXISTS prize_confirmations (
  digest TEXT PRIMARY KEY,
  employee TEXT NOT NULL,
  session TEXT NOT NULL,
  coupon TEXT NOT NULL REFERENCES prize_coupons(id),
  until INTEGER NOT NULL,
  UNIQUE(session,coupon)
) STRICT;
CREATE TABLE IF NOT EXISTS prize_audit (
  id INTEGER PRIMARY KEY,
  at INTEGER NOT NULL,
  actor TEXT NOT NULL,
  event TEXT NOT NULL,
  details TEXT NOT NULL CHECK(json_valid(details))
) STRICT;
CREATE INDEX IF NOT EXISTS prize_audit_time ON prize_audit(at);

CREATE TRIGGER IF NOT EXISTS prize_history_change BEFORE UPDATE ON prize_campaigns
 BEGIN SELECT RAISE(ABORT,'Revisión inmutable'); END;
CREATE TRIGGER IF NOT EXISTS prize_history_remove BEFORE DELETE ON prize_campaigns
 BEGIN SELECT RAISE(ABORT,'Revisión inmutable'); END;
CREATE TRIGGER IF NOT EXISTS prize_course_change BEFORE UPDATE ON prize_runs
 BEGIN SELECT RAISE(ABORT,'Partida inmutable'); END;
CREATE TRIGGER IF NOT EXISTS prize_course_remove BEFORE DELETE ON prize_runs
 BEGIN SELECT RAISE(ABORT,'Partida inmutable'); END;
CREATE TRIGGER IF NOT EXISTS prize_box_remove BEFORE DELETE ON prize_boxes
 BEGIN SELECT RAISE(ABORT,'Caja inmutable'); END;
CREATE TRIGGER IF NOT EXISTS prize_coupon_remove BEFORE DELETE ON prize_coupons
 BEGIN SELECT RAISE(ABORT,'Cupón inmutable'); END;
CREATE TRIGGER IF NOT EXISTS prize_audit_change BEFORE UPDATE ON prize_audit
 BEGIN SELECT RAISE(ABORT,'Auditoría inmutable'); END;
CREATE TRIGGER IF NOT EXISTS prize_audit_remove BEFORE DELETE ON prize_audit
 BEGIN SELECT RAISE(ABORT,'Auditoría inmutable'); END;


