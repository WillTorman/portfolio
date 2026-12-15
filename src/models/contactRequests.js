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

export async function findById(id) {
  // Keep the ID as a query parameter rather than interpolating it into SQL.
  const { rows } = await query('SELECT * FROM contact_requests WHERE id = $1', [id]);
  return rows[0] ?? null;
}

export async function listHistory(requestId) {
  const { rows } = await query(
    `SELECT history.*,
            CASE
              WHEN users.id IS NULL AND history.event_type = 'created' THEN 'Requester'
              WHEN users.id IS NULL THEN 'Former user'
              ELSE COALESCE(NULLIF(BTRIM(CONCAT_WS(' ', users.first_name, users.last_name)), ''), users.email)
            END AS actor_name
     FROM contact_request_history AS history
     LEFT JOIN users ON users.id = history.actor_user_id
     WHERE history.request_id = $1
     ORDER BY history.created_at DESC, history.id DESC`,
    [requestId]
  );
  return rows;
}

// CTE here
export async function createRequest(userId, name, email, message) {
  await query(
    `WITH new_request AS (
       INSERT INTO contact_requests (user_id, name, email, message)
       VALUES ($1, $2, $3, $4)
       RETURNING id, user_id, status, response, created_at
     )
     INSERT INTO contact_request_history
       (request_id, actor_user_id, event_type, status, response, created_at)
     SELECT id, user_id, 'created', status, response, created_at
     FROM new_request`,
    [userId, name, email, message]
  );
}

// CTE here
export async function updateRequest(id, status, response, staffUserId) {
  await query(
    `WITH updated_request AS (
       UPDATE contact_requests
       SET status = $1, response = $2, updated_at = NOW()
       WHERE id = $3
       RETURNING id, status, response, updated_at
     )
     INSERT INTO contact_request_history
       (request_id, actor_user_id, event_type, status, response, created_at)
     SELECT id, $4, 'updated', status, response, updated_at
     FROM updated_request`,
    [status, response, id, staffUserId]
  );
}
