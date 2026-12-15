import 'dotenv/config';
import express from 'express';
import session from 'express-session';
import connectPgSimple from 'connect-pg-simple';
import expressLayouts from 'express-ejs-layouts';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool } from './db/pool.js';
import { attachUser } from './middleware/auth.js';
import { errorHandler, notFound } from './middleware/errors.js';
import authRoutes from './routes/auth.js';
import publicRoutes from './routes/public.js';
import dashboardRoutes from './routes/dashboard.js';
import blogRoutes from './routes/blog.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
// Render terminates HTTPS at its proxy; trust it so secure cookies are sent.
if (process.env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}
const PgSession = connectPgSimple(session);
const sessionSecret = process.env.SESSION_SECRET || (process.env.NODE_ENV === 'production'
  ? undefined
  : 'development-only-secret-change-me');

if (!sessionSecret) {
  throw new Error('SESSION_SECRET must be configured in production.');
}

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(expressLayouts);
app.use(express.urlencoded({ extended: false }));
app.use(express.static(path.join(__dirname, '..', 'public')));
// Load the session before attaching its user to the request and view locals.
app.use(session({
  store: new PgSession({ pool, createTableIfMissing: true }),
  secret: sessionSecret,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 1000 * 60 * 60 * 24 * 7
  }
}));
app.use(attachUser);
app.use((req, res, next) => {
  res.locals.flash = req.session.flash;
  delete req.session.flash;
  next();
});

// Mount the route groups after shared middleware.
app.use('/', publicRoutes);
app.use('/', authRoutes);
app.use('/blog', blogRoutes);
// Requests under /dashboard are handled by the protected dashboard router.
app.use('/dashboard', dashboardRoutes);
app.use(notFound);
app.use(errorHandler);

const PORT = Number(process.env.PORT) || 3000;
app.listen(PORT, async () => {
  console.log(`Server is running on http://127.0.0.1:${PORT}`);
});