const assert = require('assert');
const { Pool } = require('pg');
const svc = require('../services/usersService');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://admin:password123@localhost:5432/pulse',
});

async function cleanup(email) {
  await pool.query('DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE email = $1)', [email]);
  await pool.query('DELETE FROM follows WHERE follower_id IN (SELECT id FROM users WHERE email = $1) OR following_id IN (SELECT id FROM users WHERE email = $1)', [email]);
  await pool.query('DELETE FROM users WHERE email = $1', [email]);
}

async function run() {
  const email = 'prod_basic_test@example.com';
  const username = 'prodbasictest';

  try {
    await cleanup(email);

    const created = await svc.createUser(email, 'password123', username);
    assert.strictEqual(created.email_verified, false);
    assert.strictEqual(created.is_active, true);
    assert.ok(created.updated_at);
    assert.ok(created.created_at);

    const beforeUpdate = await svc.getUserByEmail(email);
    assert.strictEqual(beforeUpdate.email_verified, false);

    await pool.query('UPDATE users SET bio = $1 WHERE id = $2', ['updated bio', created.id]);

    const afterUpdate = await svc.getUserById(created.id);
    assert.strictEqual(afterUpdate.bio, 'updated bio');
    assert.ok(new Date(afterUpdate.updated_at).getTime() >= new Date(beforeUpdate.updated_at).getTime());

    const sessionResult = await pool.query(
      `INSERT INTO sessions (user_id, refresh_token_hash, device_name, ip_address, user_agent, expires_at)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, user_id, refresh_token_hash, device_name, ip_address, user_agent, expires_at, revoked_at, created_at`,
      [created.id, 'hashed-refresh-token', 'local test laptop', '127.0.0.1', 'node-test', new Date(Date.now() + 3600000).toISOString()]
    );

    assert.strictEqual(sessionResult.rows[0].user_id, created.id);
    assert.strictEqual(sessionResult.rows[0].revoked_at, null);

    const sessionCount = await pool.query('SELECT count(*)::int AS count FROM sessions WHERE user_id = $1', [created.id]);
    assert.strictEqual(sessionCount.rows[0].count, 1);

    console.log('Production basics test passed');
    console.log({ user: afterUpdate, session: sessionResult.rows[0] });
  } finally {
    await cleanup(email);
    await pool.end();
  }
}

run().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});