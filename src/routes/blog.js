import { Router } from 'express';
import { body, validationResult } from 'express-validator';
import { requireAuth, requireRole } from '../middleware/auth.js';
import * as blog from '../models/blog.js';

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
  const articles = await blog.listArticles();
  res.status(options.status || 200).render('blog/index', {
    title: 'Blog',
    articles,
    errors: options.errors || [],
    values: options.values || {}
  });
}

async function renderArticle(res, slug, userId, options = {}) {
  const article = await blog.findArticleBySlug(slug);
  if (!article) {
    res.status(404).render('error', { title: 'Article not found', message: 'That article does not exist.' });
    return;
  }

  const comments = await blog.listCommentsForArticle(article.id, userId);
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
    await blog.createArticle(req.session.user.id, {
      title: req.body.title,
      slug: slugify(req.body.title),
      summary: req.body.summary,
      body: req.body.body
    });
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

router.post('/:slug/comments', requireAuth, commentValidation, async (req, res, next) => {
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
    const article = await blog.findArticleBySlug(req.params.slug);
    if (!article) {
      res.status(404).render('error', { title: 'Article not found', message: 'That article does not exist.' });
      return;
    }
    await blog.createComment(article.id, req.session.user.id, req.body.body);
    res.redirect(303, `/blog/${req.params.slug}#comments`);
  } catch (error) {
    next(error);
  }
});

router.post('/:slug/comments/:commentId/update', requireAuth, commentValidation, async (req, res, next) => {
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
    const comment = await blog.updateComment(
      req.params.slug,
      req.params.commentId,
      req.session.user.id,
      req.body.body
    );
    if (!comment) {
      res.status(404).render('error', { title: 'Comment not found', message: 'That comment does not exist or cannot be edited.' });
      return;
    }
    res.redirect(`/blog/${req.params.slug}`);
  } catch (error) {
    next(error);
  }
});

router.post('/:slug/comments/:commentId/delete', requireAuth, async (req, res, next) => {
  try {
    const comment = await blog.deleteComment(req.params.slug, req.params.commentId, req.session.user.id);
    if (!comment) {
      res.status(404).render('error', { title: 'Comment not found', message: 'That comment does not exist or cannot be deleted.' });
      return;
    }
    res.redirect(`/blog/${req.params.slug}#comments`);
  } catch (error) {
    next(error);
  }
});

router.post('/:slug/comments/:commentId/moderate-delete', requireRole('admin', 'moderator'), async (req, res, next) => {
  try {
    const comment = await blog.deleteCommentAsStaff(req.params.slug, req.params.commentId);
    if (!comment) {
      res.status(404).render('error', { title: 'Comment not found', message: 'That comment does not exist.' });
      return;
    }
    res.redirect(`/blog/${req.params.slug}#comments`);
  } catch (error) {
    next(error);
  }
});

router.post('/:slug/comments/:commentId/like', requireAuth, async (req, res, next) => {
  try {
    const comment = await blog.findCommentByIdAndSlug(req.params.commentId, req.params.slug);
    if (!comment) {
      res.status(404).render('error', { title: 'Comment not found', message: 'That comment does not exist.' });
      return;
    }
    await blog.likeComment(req.params.commentId, req.session.user.id);
    res.redirect(`/blog/${req.params.slug}#comments`);
  } catch (error) {
    next(error);
  }
});

router.post('/:slug/comments/:commentId/unlike', requireAuth, async (req, res, next) => {
  try {
    const comment = await blog.findCommentByIdAndSlug(req.params.commentId, req.params.slug);
    if (!comment) {
      res.status(404).render('error', { title: 'Comment not found', message: 'That comment does not exist.' });
      return;
    }
    await blog.unlikeComment(req.params.commentId, req.session.user.id);
    res.redirect(`/blog/${req.params.slug}#comments`);
  } catch (error) {
    next(error);
  }
});

export default router;
