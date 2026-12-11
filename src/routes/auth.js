import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { validationResult, body } from 'express-validator';
import { emailValidator } from '../middleware/validation.js';
import { createUser, findByEmail } from '../models/users.js';

const router = Router();
const credentials = [
  emailValidator(),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters.')
];

function toSessionUser(user) {
  return {
    id: user.id,
    email: user.email,
    displayName: [user.first_name, user.last_name].filter(Boolean).join(' '),
    role: user.role
  };
}

router.get('/login', (req, res) => res.render('auth/login', { title: 'Sign in', errors: [], values: {} }));

router.post('/login', credentials, async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(422).render('auth/login', { title: 'Sign in', errors: errors.array(), values: req.body });
  try {
    const user = await findByEmail(req.body.email);
    if (!user || !(await bcrypt.compare(req.body.password, user.password_hash))) {
      return res.status(401).render('auth/login', { title: 'Sign in', errors: [{ msg: 'Email or password is incorrect.' }], values: req.body });
    }
    req.session.user = toSessionUser(user);
    delete req.session.returnTo;
    req.session.flash = `Welcome, ${req.session.user.displayName}! You have successfully been logged in.`;
    res.redirect('/');
  } catch (error) {
    next(error);
  }
});

router.get('/register', (req, res) => res.render('auth/register', { title: 'Create account', errors: [], values: {} }));

router.post('/register', [
  body('firstName').trim().isLength({ min: 1, max: 100 }).withMessage('First name is required and must be 100 characters or fewer.'),
  body('lastName').trim().isLength({ min: 1, max: 100 }).withMessage('Last name is required and must be 100 characters or fewer.'),
  ...credentials
], async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(422).render('auth/register', { title: 'Create account', errors: errors.array(), values: req.body });
  try {
    const passwordHash = await bcrypt.hash(req.body.password, 12);
    const user = await createUser(req.body.email, passwordHash, req.body.firstName, req.body.lastName);
    req.session.user = toSessionUser(user);
    res.redirect('/dashboard');
  } catch (error) {
    if (error.code === '23505') return res.status(409).render('auth/register', { title: 'Create account', errors: [{ msg: 'An account with that email already exists.' }], values: req.body });
    next(error);
  }
});

router.post('/logout', (req, res, next) => req.session.destroy(error => {
  if (error) return next(error);
  res.redirect('/');
}));

export default router;
