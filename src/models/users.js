import { query } from '../db/pool.js';

export async function findByEmail(email) {
  const { rows } = await query(
    'SELECT id, email, password_hash, display_name, role FROM users WHERE email = $1',
    [email]
  );
  return rows[0];
}

export async function createUser(email, passwordHash, displayName) {
  const { rows } = await query(
    'INSERT INTO users (email, password_hash, display_name) VALUES ($1, $2, $3) RETURNING id, email, display_name, role',
    [email, passwordHash, displayName]
  );
  return rows[0];
}

export async function listUsers() {
  const { rows } = await query('SELECT id, email, display_name, role, created_at FROM users ORDER BY created_at DESC');
  return rows;
}

export async function updateRole(role, id) {
  await query('UPDATE users SET role = $1 WHERE id = $2', [role, id]);
}
