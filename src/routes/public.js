import { Router } from 'express';
import { body, validationResult } from 'express-validator';
import { emailValidator } from '../middleware/validation.js';
import * as contactRequests from '../models/contactRequests.js';
import * as projectComments from '../models/projectComments.js';
import * as projects from '../models/projects.js';

const router = Router();

router.get('/', async (req, res, next) => {
  try {
    const featuredProjects = await projects.listFeaturedProjects();
    res.render('home', { title: 'William Torman | Software Engineer', projects: featuredProjects });
  } catch (error) { next(error); }
});

router.get('/projects', async (req, res, next) => {
  try {
    const allProjects = await projects.listProjects();
    res.render('projects/index', { title: 'Projects', projects: allProjects });
  } catch (error) { next(error); }
});

router.get('/projects/:slug', async (req, res, next) => {
  try {
    const project = await projects.findBySlug(req.params.slug);
    if (!project) return res.status(404).render('error', { title: 'Project not found', message: 'That project does not exist.' });
    const comments = await projectComments.listForProject(project.id);
    res.render('projects/show', { title: project.title, project, comments, errors: [] });
  } catch (error) { next(error); }
});

router.post('/projects/:slug/comments', [
  body('body').trim().isLength({ min: 1, max: 2000 }).withMessage('Comment must be between 1 and 2,000 characters.')
], async (req, res, next) => {
  if (!req.session.user) return res.redirect('/login');
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(422).render('error', { title: 'Invalid comment', message: errors.array()[0].msg });
  try {
    const project = await projects.findBySlug(req.params.slug);
    if (!project) return res.status(404).render('error', { title: 'Project not found', message: 'That project does not exist.' });
    await projectComments.createComment(project.id, req.session.user.id, req.body.body);
    res.redirect(`/projects/${req.params.slug}`);
  } catch (error) { next(error); }
});

router.get('/contact', (req, res) => res.render('contact', { title: 'Contact', errors: [], values: {} }));

router.post('/contact', [
  body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Name is required.'),
  emailValidator(),
  body('message').trim().isLength({ min: 10, max: 5000 }).withMessage('Message must be between 10 and 5,000 characters.')
], async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(422).render('contact', { title: 'Contact', errors: errors.array(), values: req.body });
  try {
    await contactRequests.createRequest(req.session.user?.id ?? null, req.body.name, req.body.email, req.body.message);
    req.session.flash = 'Thanks for reaching out. Your message has been received.';
    res.redirect('/contact');
  } catch (error) { next(error); }
});

export default router;
