import { validationResult } from 'express-validator';
import * as blog from '../models/blog.js';
import { slugify } from '../utils/slugify.js';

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

export async function index(req, res, next) {
  try {
    await renderBlogIndex(res);
  } catch (error) {
    next(error);
  }
}

export async function createArticle(req, res, next) {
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
}

export async function showArticle(req, res, next) {
  try {
    await renderArticle(res, req.params.slug, req.session.user?.id ?? null);
  } catch (error) {
    next(error);
  }
}

export async function createComment(req, res, next) {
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
}

export async function updateComment(req, res, next) {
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
      res.status(404).render('error', {
        title: 'Comment not found',
        message: 'That comment does not exist or cannot be edited.'
      });
      return;
    }
    res.redirect(`/blog/${req.params.slug}`);
  } catch (error) {
    next(error);
  }
}

export async function deleteComment(req, res, next) {
  try {
    const comment = await blog.deleteComment(req.params.slug, req.params.commentId, req.session.user.id);
    if (!comment) {
      res.status(404).render('error', {
        title: 'Comment not found',
        message: 'That comment does not exist or cannot be deleted.'
      });
      return;
    }
    res.redirect(`/blog/${req.params.slug}#comments`);
  } catch (error) {
    next(error);
  }
}

export async function moderateDeleteComment(req, res, next) {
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
}

export async function likeComment(req, res, next) {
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
}

export async function unlikeComment(req, res, next) {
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
}
