// init.js initializes that database using the schema.
import fs from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import { pool, query } from './pool.js';

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is not configured.');
}
if (process.env.TEST_ACCOUNT_PASSWORD && process.env.TEST_ACCOUNT_PASSWORD.length < 8) {
  throw new Error('TEST_ACCOUNT_PASSWORD must be at least 8 characters.');
}

const schemaPath = fileURLToPath(new URL('./schema.sql', import.meta.url));
await query(await fs.readFile(schemaPath, 'utf8'));

if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
  const passwordHash = await bcrypt.hash(process.env.ADMIN_PASSWORD, 12);
  await query(
    `INSERT INTO users (email, password_hash, first_name, last_name, role)
     VALUES ($1, $2, 'Portfolio', 'Owner', 'admin')
     ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash, role = 'admin'`,
    [process.env.ADMIN_EMAIL.toLowerCase(), passwordHash]
  );
}

if (process.env.TEST_ACCOUNT_PASSWORD) {
  const passwordHash = await bcrypt.hash(process.env.TEST_ACCOUNT_PASSWORD, 12);
  const testAccounts = [
    ['admin@example.com', 'Test', 'Admin', 'admin'],
    ['moderator@example.com', 'Test', 'Moderator', 'moderator'],
    ['user@example.com', 'Test', 'User', 'user']
  ];

  for (const [email, firstName, lastName, role] of testAccounts) {
    await query(
      `INSERT INTO users (email, password_hash, first_name, last_name, role)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (email) DO UPDATE SET
         password_hash = EXCLUDED.password_hash,
         first_name = EXCLUDED.first_name,
         last_name = EXCLUDED.last_name,
         role = EXCLUDED.role`,
      [email, passwordHash, firstName, lastName, role]
    );
  }
  console.log('Seeded admin, moderator, and user test accounts.');
} else {
  console.log('Test accounts not seeded: set TEST_ACCOUNT_PASSWORD to enable them.');
}

const databaseResult = await query('SELECT current_database() AS name');
const projectResult = await query('SELECT COUNT(*)::int AS count FROM projects');
console.log(
  `Database initialized: ${databaseResult.rows[0].name} (${projectResult.rows[0].count} projects).`
);
await pool.end();
