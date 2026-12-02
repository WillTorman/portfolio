import { query } from '../db/pool.js';

export async function listFeaturedProjects() {
  const { rows } = await query('SELECT * FROM projects WHERE featured = TRUE ORDER BY created_at DESC');
  return rows;
}

export async function listProjects() {
  const { rows } = await query('SELECT * FROM projects ORDER BY created_at DESC');
  return rows;
}

export async function findBySlug(slug) {
  const { rows } = await query('SELECT * FROM projects WHERE slug = $1', [slug]);
  return rows[0];
}

export async function createProject(project) {
  await query(
    'INSERT INTO projects (title, slug, summary, description, technology, project_url, featured) VALUES ($1, $2, $3, $4, $5, $6, $7)',
    [project.title, project.slug, project.summary, project.description, project.technology, project.projectUrl, project.featured]
  );
}

export async function updateProject(id, project) {
  await query(
    'UPDATE projects SET title = $1, slug = $2, summary = $3, description = $4, technology = $5, project_url = $6, featured = $7, updated_at = NOW() WHERE id = $8',
    [project.title, project.slug, project.summary, project.description, project.technology, project.projectUrl, project.featured, id]
  );
}

export async function deleteProject(id) {
  await query('DELETE FROM projects WHERE id = $1', [id]);
}
