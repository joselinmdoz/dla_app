'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { database } = require('./db.cjs');
async function migrate(db) {
  await db.tx(async () => {
    await db.query('CREATE TABLE IF NOT EXISTS dash_migrations(name TEXT PRIMARY KEY, checksum TEXT NOT NULL, applied_at TIMESTAMPTZ NOT NULL DEFAULT now())');
    for (const name of fs.readdirSync(path.join(__dirname, 'migrations')).filter(n => n.endsWith('.sql')).sort()) {
      const sql = fs.readFileSync(path.join(__dirname, 'migrations', name), 'utf8');
      const checksum = createHash('sha256').update(sql).digest('hex');
      const old = (await db.query('SELECT checksum FROM dash_migrations WHERE name=$1', [name])).rows[0];
      if (old) {
        if (old.checksum !== checksum) throw Error('Migration modified after application: ' + name);
        continue;
      }
      await db.query(sql);
      await db.query('INSERT INTO dash_migrations(name,checksum) VALUES($1,$2)', [name, checksum]);
    }
  });
}
if (require.main === module) {
  const db = database(process.env.DATABASE_URL);
  migrate(db).then(() => console.log('Dash migrations applied')).catch(e => {
    console.error(e.message); process.exitCode = 1;
  }).finally(() => db.close());
}
module.exports = { migrate };
