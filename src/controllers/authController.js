import bcrypt from 'bcryptjs';
import { validationResult } from 'express-validator';
import { createUser, findByEmail } from '../models/users.js';

function toSessionUser(user) {
  return {
    id: user.id,
    email: user.email,
    displayName: [user.first_name, user.last_name].filter(Boolean).join(' '),
    role: user.role
  };
}

export function loginForm(req, res) {
  res.render('auth/login', { title: 'Sign in', errors: [], values: {} });
}

export async function login(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).render('auth/login', {
      title: 'Sign in',
      errors: errors.array(),
      values: req.body
    });
  }

  try {
    const user = await findByEmail(req.body.email);
    if (!user || !(await bcrypt.compare(req.body.password, user.password_hash))) {
      return res.status(401).render('auth/login', {
        title: 'Sign in',
        errors: [{ msg: 'Email or password is incorrect.' }],
        values: req.body
      });
    }
    req.session.user = toSessionUser(user);
    delete req.session.returnTo;
    req.session.flash = `Welcome, ${req.session.user.displayName}! You have successfully been logged in.`;
    res.redirect('/');
  } catch (error) {
    next(error);
  }
}

export function registerForm(req, res) {
  res.render('auth/register', { title: 'Create account', errors: [], values: {} });
}

export async function register(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).render('auth/register', {
      title: 'Create account',
      errors: errors.array(),
      values: req.body
    });
  }

  try {
    const passwordHash = await bcrypt.hash(req.body.password, 12);
    const user = await createUser(req.body.email, passwordHash, req.body.firstName, req.body.lastName);
    req.session.user = toSessionUser(user);
    res.redirect('/dashboard');
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).render('auth/register', {
        title: 'Create account',
        errors: [{ msg: 'An account with that email already exists.' }],
        values: req.body
      });
    }
    next(error);
  }
}

export function logout(req, res, next) {
  req.session.destroy(error => {
    if (error) return next(error);
    res.redirect('/');
  });
}
