import { body } from 'express-validator';

export function emailValidator() {
  return body('email').trim().isEmail().withMessage('Enter a valid email address.').normalizeEmail();
}
