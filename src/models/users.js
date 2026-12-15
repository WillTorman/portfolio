import { pool, query } from '../db/pool.js';

export async function findByEmail(email) {
  const { rows } = await query(
    'SELECT id, email, password_hash, first_name, last_name, role FROM users WHERE email = $1',
    [email]
  );
  return rows[0];
}

export async function createUser(email, passwordHash, firstName, lastName) {
  const { rows } = await query(
    'INSERT INTO users (email, password_hash, first_name, last_name) VALUES ($1, $2, $3, $4) RETURNING id, email, first_name, last_name, role',
    [email, passwordHash, firstName, lastName]
  );
  return rows[0];
}

export async function listUsers() {
  const { rows } = await query('SELECT id, email, first_name, last_name, role, created_at FROM users ORDER BY created_at DESC');
  return rows;
}

export async function updateRole(role, id) {
  await query('UPDATE users SET role = $1 WHERE id = $2', [role, id]);
}

export async function deleteUser(id) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(
      `DELETE FROM "session"
       WHERE sess->'user'->>'id' = $1`,
      [String(id)]
    );
    const { rows } = await client.query(
      'DELETE FROM users WHERE id = $1 RETURNING id',
      [id]
    );
    await client.query('COMMIT');
    return rows[0];
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
