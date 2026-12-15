import { Router } from 'express';
import { body } from 'express-validator';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { slugify } from '../utils/slugify.js';
import * as blogController from '../controllers/blogController.js';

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

router.get('/', blogController.index);
router.post('/articles', requireRole('admin'), articleValidation, blogController.createArticle);
router.get('/:slug', blogController.showArticle);
router.post('/:slug/comments', requireAuth, commentValidation, blogController.createComment);
router.post('/:slug/comments/:commentId/update', requireAuth, commentValidation, blogController.updateComment);
router.post('/:slug/comments/:commentId/delete', requireAuth, blogController.deleteComment);
router.post('/:slug/comments/:commentId/moderate-delete', requireRole('admin', 'moderator'), blogController.moderateDeleteComment);
router.post('/:slug/comments/:commentId/like', requireAuth, blogController.likeComment);
router.post('/:slug/comments/:commentId/unlike', requireAuth, blogController.unlikeComment);

export default router;
