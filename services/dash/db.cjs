'use strict';
const { Pool, types } = require('pg');
const { AsyncLocalStorage } = require('node:async_hooks');

// Game amounts and timestamps must remain exact JavaScript integers.
types.setTypeParser(20, value => {
  const n = Number(value);
  if (!Number.isSafeInteger(n)) throw Error('Integer outside the supported range');
  return n;
});

function database(connectionString) {
  const pool = new Pool({ connectionString, max: 10, connectionTimeoutMillis: 5000,
    statement_timeout: 10000, idle_in_transaction_session_timeout: 15000 });
  pool.on('error', error => console.error('PostgreSQL connection:', error.code));
  const scope = new AsyncLocalStorage();
  const query = (sql, args = []) => (scope.getStore() || pool).query(sql, args);
  return {
    query,
    get isTransaction() { return !!scope.getStore(); },
    // Compatibility surface for the ported rules. All operations are asynchronous.
    prepare(sql) {
      let i = 0;
      const text = sql.replace(/'([^']|'')*'|\?/g, match => match === '?' ? '$' + (++i) : match);
      return {
        async get(...args) { return (await query(text, args)).rows[0]; },
        async all(...args) { return (await query(text, args)).rows; },
        async run(...args) { return { changes: (await query(text, args)).rowCount }; },
      };
    },
    async tx(fn) {
      if (scope.getStore()) throw Error('Nested transaction');
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        // Serialize short economy transactions across replicas; replay runs outside the lock.
        await client.query("SELECT pg_advisory_xact_lock(73281041)");
        const result = await scope.run(client, fn);
        await client.query('COMMIT');
        return result;
      } catch (error) {
        await client.query('ROLLBACK').catch(() => {});
        throw error;
      } finally { client.release(); }
    },
    close: () => pool.end(),
  };
}
module.exports = { database };
