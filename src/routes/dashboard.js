import { Router } from 'express';
import { body, validationResult } from 'express-validator';
import { requireAuth, requireRole } from '../middleware/auth.js';
import * as contactRequests from '../models/contactRequests.js';
import * as projectComments from '../models/projectComments.js';
import * as projectModel from '../models/projects.js';
import * as userModel from '../models/users.js';

const router = Router();
router.use(requireAuth);

const projectValidation = [
  body('title').trim().isLength({ min: 2, max: 150 }),
  body('summary').trim().isLength({ min: 10, max: 500 }),
  body('description').trim().isLength({ min: 10 }),
  body('technology').trim().notEmpty()
];

function slugifyProjectTitle(title) {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

router.get('/', async (req, res, next) => {
  try {
    const canManage = req.session.user.role === 'admin' || req.session.user.role === 'moderator';
    const [comments, requests, users, projects] = await Promise.all([
      projectComments.listForUser(req.session.user.id),
      canManage
        ? contactRequests.listAll()
        : contactRequests.listForUser(req.session.user.id),
      req.session.user.role === 'admin' ? userModel.listUsers() : Promise.resolve([]),
      req.session.user.role === 'admin' ? projectModel.listProjects() : Promise.resolve([])
    ]);
    res.render('dashboard/index', { title: 'Dashboard', comments, requests, users, projects });
  } catch (error) { next(error); }
});

router.post('/projects', requireRole('admin'), projectValidation, async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(422).render('error', { title: 'Invalid project', message: 'Please provide all required project fields.' });
  try {
    await projectModel.createProject({
      title: req.body.title,
      slug: slugifyProjectTitle(req.body.title),
      summary: req.body.summary,
      description: req.body.description,
      technology: req.body.technology,
      projectUrl: req.body.projectUrl || null,
      featured: req.body.featured === 'on'
    });
    res.redirect('/dashboard');
  } catch (error) { next(error); }
});

router.post('/projects/:id/update', requireRole('admin'), projectValidation, async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(422).render('error', { title: 'Invalid project', message: 'Please provide all required project fields.' });
  try {
    await projectModel.updateProject(req.params.id, {
      title: req.body.title,
      slug: slugifyProjectTitle(req.body.title),
      summary: req.body.summary,
      description: req.body.description,
      technology: req.body.technology,
      projectUrl: req.body.projectUrl || null,
      featured: req.body.featured === 'on'
    });
    res.redirect('/dashboard');
  } catch (error) { next(error); }
});

router.post('/projects/:id/delete', requireRole('admin'), async (req, res, next) => {
  try {
    await projectModel.deleteProject(req.params.id);
    res.redirect('/dashboard');
  } catch (error) { next(error); }
});

router.post('/users/:id/role', requireRole('admin'), [
  body('role').isIn(['admin', 'moderator', 'user'])
], async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(422).render('error', { title: 'Invalid role', message: 'Choose a valid user role.' });
  try {
    await userModel.updateRole(req.body.role, req.params.id);
    res.redirect('/dashboard');
  } catch (error) { next(error); }
});

router.post('/requests/:id', requireRole('admin', 'moderator'), [
  body('status').isIn(['received', 'in_progress', 'replied', 'closed']),
  body('response').trim().isLength({ max: 5000 })
], async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(422).render('error', { title: 'Invalid request update', message: 'Choose a valid status and response.' });
  try {
    await contactRequests.updateRequest(req.params.id, req.body.status, req.body.response || null);
    res.redirect('/dashboard');
  } catch (error) { next(error); }
});

export default router;
