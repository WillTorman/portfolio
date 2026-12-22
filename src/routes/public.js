import { Router } from 'express';
import { body } from 'express-validator';
import { emailValidator } from '../middleware/validation.js';
import * as publicController from '../controllers/publicController.js';

const router = Router();

router.get('/', publicController.home);
router.get('/resume', publicController.resume);
router.get('/resume.pdf', publicController.resumePdf);
router.get('/projects', publicController.projects);
router.get('/projects/:slug', publicController.showProject);
router.get('/contact', publicController.contactForm);

router.post('/contact', [
  body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Name is required.'),
  emailValidator(),
  body('message').trim().isLength({ min: 10, max: 5000 }).withMessage('Message must be between 10 and 5,000 characters.')
], publicController.submitContact);

export default router;
