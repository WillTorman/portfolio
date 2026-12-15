import { Router } from 'express';
import { body, param } from 'express-validator';
import { requireAuth, requireRole } from '../middleware/auth.js';
import * as dashboardController from '../controllers/dashboardController.js';

const router = Router();
// Protect every dashboard URL before its route-specific validation and handler.
router.use(requireAuth);

const projectValidation = [
  body('title').trim().isLength({ min: 2, max: 150 }),
  body('summary').trim().isLength({ min: 10, max: 500 }),
  body('description').trim().isLength({ min: 10 }),
  body('technology').trim().notEmpty(),
  body('projectUrl').trim().optional({ checkFalsy: true }).isURL()
];

router.get('/', dashboardController.index);
// GET /dashboard/requests/:id validates the ID, then delegates to the controller.
router.get('/requests/:id', param('id').isInt({ min: 1 }), dashboardController.showRequest);

router.post('/projects', requireRole('admin'), projectValidation, dashboardController.createProject);
router.post('/projects/:id/update', requireRole('admin'), projectValidation, dashboardController.updateProject);
router.post('/projects/:id/delete', requireRole('admin'), dashboardController.deleteProject);

router.post('/users/:id/role', requireRole('admin'), [
  body('role').isIn(['admin', 'moderator', 'user'])
], dashboardController.updateUserRole);
router.post('/users/:id/delete', requireRole('admin'), [
  param('id').isInt({ min: 1 }).toInt()
], dashboardController.deleteUser);

router.post('/requests/:id', requireRole('admin', 'moderator'), [
  body('status').isIn(['received', 'in_progress', 'replied', 'closed']),
  body('response').trim().isLength({ max: 5000 })
], dashboardController.updateRequest);

export default router;
