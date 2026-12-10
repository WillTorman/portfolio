import { Router } from 'express';
import { body, validationResult } from 'express-validator';
import { query } from '../db/pool.js';
import { requireRole } from '../middleware/auth.js';

const router = Router();
const commentValidation = [
  body('body')
    .trim()
    .notEmpty().withMessage('Comment cannot be empty.')
    .bail()
    .isLength({ max: 2000 }).withMessage('Comment must be 2,000 characters or fewer.')
    .bail()
    .custom(value => !/<\s*\/?\s*[a-z][^>]*>?/i.test(value))
    .withMessage('HTML and script-like content are not allowed.')
];
const articleValidation = [
  body('title')
    .trim()
    .isLength({ min: 3, max: 150 }).withMessage('Title must be between 3 and 150 characters.')
    .bail()
    .custom(value => slugify(value).length > 0).withMessage('Title must contain letters or numbers.'),
  body('summary').trim().isLength({ min: 10, max: 500 }).withMessage('Summary must be between 10 and 500 characters.'),
  body('body')
    .trim()
    .isLength({ min: 20, max: 20000 }).withMessage('Article must be between 20 and 20,000 characters.')
    .bail()
    .custom(value => !/<\s*\/?\s*[a-z][^>]*>?/i.test(value))
    .withMessage('HTML and script-like content are not allowed.')
];

function slugify(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

async function renderBlogIndex(res, options = {}) {
  const { rows: articles } = await query(
    `SELECT blog_articles.*, COUNT(blog_comments.id)::int AS comment_count
     FROM blog_articles
     LEFT JOIN blog_comments ON blog_comments.article_id = blog_articles.id
     GROUP BY blog_articles.id ORDER BY blog_articles.published_at DESC`
  );
  res.status(options.status || 200).render('blog/index', {
    title: 'Blog',
    articles,
    errors: options.errors || [],
    values: options.values || {}
  });
}

async function renderArticle(res, slug, userId, options = {}) {
  const articleResult = await query('SELECT * FROM blog_articles WHERE slug = $1', [slug]);
  const article = articleResult.rows[0];
  if (!article) {
    res.status(404).render('error', { title: 'Article not found', message: 'That article does not exist.' });
    return;
  }

  const { rows: comments } = await query(
    `SELECT blog_comments.*, concat_ws(' ', users.first_name, NULLIF(users.last_name, '')) AS display_name,
       COUNT(blog_comment_likes.user_id)::int AS like_count,
       COALESCE(BOOL_OR(blog_comment_likes.user_id = $2), FALSE) AS liked_by_user
     FROM blog_comments
     JOIN users ON users.id = blog_comments.user_id
     LEFT JOIN blog_comment_likes ON blog_comment_likes.comment_id = blog_comments.id
     WHERE blog_comments.article_id = $1
     GROUP BY blog_comments.id, users.first_name, users.last_name
     ORDER BY blog_comments.created_at DESC`,
     [article.id, userId]
  );
  res.status(options.status || 200).render('blog/article', {
    title: article.title,
    article,
    comments,
    errors: options.errors || [],
    editingCommentId: options.editingCommentId || null,
    commentDraft: options.commentDraft || ''
  });
}

router.get('/', async (req, res, next) => {
  try {
    await renderBlogIndex(res);
  } catch (error) {
    next(error);
  }
});

router.post('/articles', requireRole('admin'), articleValidation, async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    try {
      await renderBlogIndex(res, { status: 422, errors: errors.array(), values: req.body });
    } catch (error) {
      next(error);
    }
    return;
  }

  try {
    await query(
      'INSERT INTO blog_articles (author_id, title, slug, summary, body) VALUES ($1, $2, $3, $4, $5)',
      [req.session.user.id, req.body.title, slugify(req.body.title), req.body.summary, req.body.body]
    );
    res.redirect('/blog');
  } catch (error) {
    if (error.code === '23505') {
      try {
        await renderBlogIndex(res, {
          status: 409,
          errors: [{ msg: 'An article with a similar title already exists.' }],
          values: req.body
        });
      } catch (renderError) {
        next(renderError);
      }
      return;
    }
    next(error);
  }
});

router.get('/:slug', async (req, res, next) => {
  try {
    await renderArticle(res, req.params.slug, req.session.user?.id ?? null);
  } catch (error) {
    next(error);
  }
});

router.post('/:slug/comments', commentValidation, async (req, res, next) => {
  if (!req.session.user) return res.redirect('/login');
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    try {
      await renderArticle(res, req.params.slug, req.session.user.id, {
        status: 422,
        errors: errors.array(),
        commentDraft: req.body.body || ''
      });
    } catch (error) {
      next(error);
    }
    return;
  }

  try {
    const { rows } = await query('SELECT id FROM blog_articles WHERE slug = $1', [req.params.slug]);
    if (!rows[0]) {
      res.status(404).render('error', { title: 'Article not found', message: 'That article does not exist.' });
      return;
    }
    await query(
      'INSERT INTO blog_comments (article_id, user_id, body) VALUES ($1, $2, $3)',
      [rows[0].id, req.session.user.id, req.body.body]
    );
    res.redirect(`/blog/${req.params.slug}`);
  } catch (error) {
    next(error);
  }
});

router.post('/:slug/comments/:commentId/update', commentValidation, async (req, res, next) => {
  if (!req.session.user) return res.redirect('/login');
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    try {
      await renderArticle(res, req.params.slug, req.session.user.id, {
        status: 422,
        errors: errors.array(),
        editingCommentId: req.params.commentId,
        commentDraft: req.body.body || ''
      });
    } catch (error) {
      next(error);
    }
    return;
  }

  try {
    const { rows } = await query(
      `UPDATE blog_comments SET body = $1, updated_at = NOW()
       WHERE id = $2 AND user_id = $3
         AND article_id = (SELECT id FROM blog_articles WHERE slug = $4)
       RETURNING id`,
      [req.body.body, req.params.commentId, req.session.user.id, req.params.slug]
    );
    if (!rows[0]) {
      res.status(404).render('error', { title: 'Comment not found', message: 'That comment does not exist or cannot be edited.' });
      return;
    }
    res.redirect(`/blog/${req.params.slug}`);
  } catch (error) {
    next(error);
  }
});

router.post('/:slug/comments/:commentId/delete', async (req, res, next) => {
  if (!req.session.user) return res.redirect('/login');
  try {
    const { rows } = await query(
      `DELETE FROM blog_comments
       WHERE id = $1 AND user_id = $2
         AND article_id = (SELECT id FROM blog_articles WHERE slug = $3)
       RETURNING id`,
      [req.params.commentId, req.session.user.id, req.params.slug]
    );
    if (!rows[0]) {
      res.status(404).render('error', { title: 'Comment not found', message: 'That comment does not exist or cannot be deleted.' });
      return;
    }
    res.redirect(`/blog/${req.params.slug}`);
  } catch (error) {
    next(error);
  }
});

router.post('/:slug/comments/:commentId/like', async (req, res, next) => {
  if (!req.session.user) return res.redirect('/login');
  try {
    const commentResult = await query(
      `SELECT blog_comments.id FROM blog_comments
       JOIN blog_articles ON blog_articles.id = blog_comments.article_id
       WHERE blog_comments.id = $1 AND blog_articles.slug = $2`,
      [req.params.commentId, req.params.slug]
    );
    if (!commentResult.rows[0]) {
      res.status(404).render('error', { title: 'Comment not found', message: 'That comment does not exist.' });
      return;
    }
    await query(
      'INSERT INTO blog_comment_likes (comment_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
      [req.params.commentId, req.session.user.id]
    );
    res.redirect(`/blog/${req.params.slug}`);
  } catch (error) {
    next(error);
  }
});

router.post('/:slug/comments/:commentId/unlike', async (req, res, next) => {
  if (!req.session.user) return res.redirect('/login');
  try {
    const commentResult = await query(
      `SELECT blog_comments.id FROM blog_comments
       JOIN blog_articles ON blog_articles.id = blog_comments.article_id
       WHERE blog_comments.id = $1 AND blog_articles.slug = $2`,
      [req.params.commentId, req.params.slug]
    );
    if (!commentResult.rows[0]) {
      res.status(404).render('error', { title: 'Comment not found', message: 'That comment does not exist.' });
      return;
    }
    await query(
      'DELETE FROM blog_comment_likes WHERE comment_id = $1 AND user_id = $2',
      [req.params.commentId, req.session.user.id]
    );
    res.redirect(`/blog/${req.params.slug}`);
  } catch (error) {
    next(error);
  }
});

export default router;
