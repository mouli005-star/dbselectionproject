const { Pool } = require('pg');
const bcrypt = require('bcryptjs');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://admin:password123@localhost:5432/pulse',
});

async function createUser(email, password, username) {
  const password_hash = await bcrypt.hash(password, 10);
  const { rows } = await pool.query(
    `INSERT INTO users (email, password_hash, username) VALUES ($1, $2, $3) RETURNING id, email, username, bio, profile_pic_url, email_verified, is_active, updated_at, created_at`,
    [email, password_hash, username]
  );
  return rows[0];
}

async function getUserByEmail(email) {
  const { rows } = await pool.query(
    `SELECT id, email, username, bio, profile_pic_url, email_verified, is_active, updated_at, created_at FROM users WHERE email = $1`,
    [email]
  );
  return rows[0] || null;
}

async function getUserById(id) {
  const { rows } = await pool.query(
    `SELECT id, email, username, bio, profile_pic_url, email_verified, is_active, updated_at, created_at FROM users WHERE id = $1`,
    [id]
  );
  return rows[0] || null;
}

async function followUser(followerId, followingId) {
  if (followerId === followingId) throw new Error('Users cannot follow themselves');
  const { rows } = await pool.query(
    `INSERT INTO follows (follower_id, following_id) VALUES ($1, $2) ON CONFLICT DO NOTHING RETURNING follower_id, following_id, created_at`,
    [followerId, followingId]
  );
  return rows[0] || null;
}

async function getFollowers(userId) {
  const { rows } = await pool.query(
    `SELECT u.id, u.email, u.username, u.bio, u.profile_pic_url, u.email_verified, u.is_active, u.updated_at, u.created_at, f.created_at AS followed_at
     FROM follows f
     JOIN users u ON f.follower_id = u.id
     WHERE f.following_id = $1
     ORDER BY f.created_at DESC`,
    [userId]
  );
  return rows;
}

async function getFollowing(userId) {
  const { rows } = await pool.query(
    `SELECT u.id, u.email, u.username, u.bio, u.profile_pic_url, u.email_verified, u.is_active, u.updated_at, u.created_at, f.created_at AS followed_at
     FROM follows f
     JOIN users u ON f.following_id = u.id
     WHERE f.follower_id = $1
     ORDER BY f.created_at DESC`,
    [userId]
  );
  return rows;
}

module.exports = {
  createUser,
  getUserByEmail,
  getUserById,
  followUser,
  getFollowers,
  getFollowing,
};
