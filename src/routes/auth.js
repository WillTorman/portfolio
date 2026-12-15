import { Router } from 'express';
import { body } from 'express-validator';
import { emailValidator } from '../middleware/validation.js';
import * as authController from '../controllers/authController.js';

const router = Router();
const credentials = [
  emailValidator(),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters.')
];

router.get('/login', authController.loginForm);
router.post('/login', credentials, authController.login);

router.get('/register', authController.registerForm);
router.post('/register', [
  body('firstName').trim().isLength({ min: 1, max: 100 }).withMessage('First name is required and must be 100 characters or fewer.'),
  body('lastName').trim().isLength({ min: 1, max: 100 }).withMessage('Last name is required and must be 100 characters or fewer.'),
  ...credentials
], authController.register);

router.post('/logout', authController.logout);

export default router;
