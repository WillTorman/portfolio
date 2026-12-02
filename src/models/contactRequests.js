import { query } from '../db/pool.js';

export async function listAll() {
  const { rows } = await query('SELECT * FROM contact_requests ORDER BY created_at DESC');
  return rows;
}

export async function listForUser(userId) {
  const { rows } = await query(
    'SELECT * FROM contact_requests WHERE user_id = $1 ORDER BY created_at DESC',
    [userId]
  );
  return rows;
}

export async function createRequest(userId, name, email, message) {
  await query(
    'INSERT INTO contact_requests (user_id, name, email, message) VALUES ($1, $2, $3, $4)',
    [userId, name, email, message]
  );
}

export async function updateRequest(id, status, response) {
  await query(
    'UPDATE contact_requests SET status = $1, response = $2, updated_at = NOW() WHERE id = $3',
    [status, response, id]
  );
}
