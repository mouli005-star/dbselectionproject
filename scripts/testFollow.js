const svc = require('../services/usersService');
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://admin:password123@localhost:5432/pulse',
});

async function cleanup(emails) {
  await pool.query('DELETE FROM follows WHERE follower_id IN (SELECT id FROM users WHERE email = ANY($1)) OR following_id IN (SELECT id FROM users WHERE email = ANY($1))', [emails]);
  await pool.query('DELETE FROM users WHERE email = ANY($1)', [emails]);
}

async function run() {
  const email1 = 'test_user1@example.com';
  const email2 = 'test_user2@example.com';
  const username1 = 'testuser1';
  const username2 = 'testuser2';

  try {
    // Ensure no leftover data
    await cleanup([email1, email2]);

    console.log('1) Creating test user 1');
    const u1 = await svc.createUser(email1, 'password1', username1);
    console.log(' -> user1 id:', u1.id);

    console.log('2) Creating test user 2');
    const u2 = await svc.createUser(email2, 'password2', username2);
    console.log(' -> user2 id:', u2.id);

    console.log('3) Making user1 follow user2');
    const follow = await svc.followUser(u1.id, u2.id);
    console.log(' -> follow record:', follow);

    console.log('4) Fetching user2 followers');
    const followers = await svc.getFollowers(u2.id);
    console.log('5) Followers list:', followers);

    console.log('6) Trying to make user1 follow user2 again (should not create duplicate)');
    const followAgain = await svc.followUser(u1.id, u2.id);
    if (!followAgain) {
      console.log(' -> Duplicate prevented (as expected)');
    } else {
      console.error(' -> Unexpected: duplicate follow was created', followAgain);
    }

    console.log('7) Trying to make user1 follow themselves (should fail)');
    try {
      await svc.followUser(u1.id, u1.id);
      console.error(' -> Unexpected: allowed self-follow');
    } catch (err) {
      console.log(' -> Self-follow prevented (as expected):', err.message);
    }

  } catch (err) {
    console.error('Test failed with error:', err);
    process.exitCode = 1;
  } finally {
    // cleanup
    await cleanup([email1, email2]);
    await pool.end();
  }
}

run();
