import { query } from '../db/pool.js';

export async function listArticles() {
  const { rows } = await query(
    `SELECT blog_articles.*, COUNT(blog_comments.id)::int AS comment_count
     FROM blog_articles
     LEFT JOIN blog_comments ON blog_comments.article_id = blog_articles.id
     GROUP BY blog_articles.id ORDER BY blog_articles.published_at DESC`
  );
  return rows;
}

export async function findArticleBySlug(slug) {
  const { rows } = await query('SELECT * FROM blog_articles WHERE slug = $1', [slug]);
  return rows[0];
}

export async function listCommentsForArticle(articleId, userId) {
  const { rows } = await query(
    `SELECT blog_comments.*, concat_ws(' ', users.first_name, NULLIF(users.last_name, '')) AS display_name,
       COUNT(blog_comment_likes.user_id)::int AS like_count,
       COALESCE(BOOL_OR(blog_comment_likes.user_id = $2), FALSE) AS liked_by_user
     FROM blog_comments
     JOIN users ON users.id = blog_comments.user_id
     LEFT JOIN blog_comment_likes ON blog_comment_likes.comment_id = blog_comments.id
     WHERE blog_comments.article_id = $1
     GROUP BY blog_comments.id, users.first_name, users.last_name
     ORDER BY blog_comments.created_at DESC`,
    [articleId, userId]
  );
  return rows;
}

export async function createArticle(authorId, article) {
  await query(
    'INSERT INTO blog_articles (author_id, title, slug, summary, body) VALUES ($1, $2, $3, $4, $5)',
    [authorId, article.title, article.slug, article.summary, article.body]
  );
}

export async function createComment(articleId, userId, body) {
  await query(
    'INSERT INTO blog_comments (article_id, user_id, body) VALUES ($1, $2, $3)',
    [articleId, userId, body]
  );
}

export async function updateComment(slug, commentId, userId, body) {
  const { rows } = await query(
    `UPDATE blog_comments SET body = $1, updated_at = NOW()
     WHERE id = $2 AND user_id = $3
       AND article_id = (SELECT id FROM blog_articles WHERE slug = $4)
     RETURNING id`,
    [body, commentId, userId, slug]
  );
  return rows[0];
}

export async function deleteComment(slug, commentId, userId) {
  const { rows } = await query(
    `DELETE FROM blog_comments
     WHERE id = $1 AND user_id = $2
       AND article_id = (SELECT id FROM blog_articles WHERE slug = $3)
     RETURNING id`,
    [commentId, userId, slug]
  );
  return rows[0];
}

export async function deleteCommentAsStaff(slug, commentId) {
  const { rows } = await query(
    `DELETE FROM blog_comments
     WHERE id = $1
       AND article_id = (SELECT id FROM blog_articles WHERE slug = $2)
     RETURNING id`,
    [commentId, slug]
  );
  return rows[0];
}

export async function findCommentByIdAndSlug(commentId, slug) {
  const { rows } = await query(
    `SELECT blog_comments.id FROM blog_comments
     JOIN blog_articles ON blog_articles.id = blog_comments.article_id
     WHERE blog_comments.id = $1 AND blog_articles.slug = $2`,
    [commentId, slug]
  );
  return rows[0];
}

export async function likeComment(commentId, userId) {
  await query(
    'INSERT INTO blog_comment_likes (comment_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
    [commentId, userId]
  );
}

export async function unlikeComment(commentId, userId) {
  await query(
    'DELETE FROM blog_comment_likes WHERE comment_id = $1 AND user_id = $2',
    [commentId, userId]
  );
}
