import { query } from '../db/pool.js';

export async function listForProject(projectId) {
  const { rows } = await query(
    `SELECT project_comments.*, users.display_name FROM project_comments
     JOIN users ON users.id = project_comments.user_id
     WHERE project_id = $1 ORDER BY project_comments.created_at DESC`,
    [projectId]
  );
  return rows;
}

export async function listForUser(userId) {
  const { rows } = await query(
    'SELECT project_comments.*, projects.title, projects.slug FROM project_comments JOIN projects ON projects.id = project_comments.project_id WHERE user_id = $1 ORDER BY project_comments.created_at DESC',
    [userId]
  );
  return rows;
}

export async function createComment(projectId, userId, body) {
  await query(
    'INSERT INTO project_comments (project_id, user_id, body) VALUES ($1, $2, $3)',
    [projectId, userId, body]
  );
}
