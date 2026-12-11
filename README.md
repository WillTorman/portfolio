# William Torman Portfolio

## Live Site

The portfolio is deployed at <https://willtorman-portfolio.onrender.com>.

The web service does not initialize its database automatically. Set the web
service's `DATABASE_URL` in Render to the connection string for its Render
PostgreSQL database. A local `npm run db:init` only initializes the database
configured in your local environment; it does not initialize Render's database.
After setting `DATABASE_URL`, run `npm run db:init` once from the web service's
Render Shell to create the tables and seed the project and blog data.
Before running it against an existing database, note that
[`src/db/schema.sql`](src/db/schema.sql) drops the legacy `project_comments`
table; back up or confirm that table has no data you need.

## Project Description

This project is a server-rendered personal portfolio for William Torman, a
software engineering student and developer. Visitors can browse featured
projects, read project details, submit contact requests, and leave comments
after creating an account. Administrators publish blog articles; signed-in users
can comment on articles, like comments, and edit or delete their own comments.
The site is intended for prospective employers, clients, collaborators, and
anyone evaluating the author's software projects.

The application uses Node.js, Express, EJS, PostgreSQL, and session-based
authentication.

## Database Schema

The PostgreSQL schema is defined in [`src/db/schema.sql`](src/db/schema.sql).
The current hand-drawn ERD at [`docs/portfolio-erd.svg`](docs/portfolio-erd.svg)
is out of date and is not a pgAdmin export. Replace it with a pgAdmin export
after adding contact-request history.

The database contains:

- `users`: accounts, password hashes, first and last names, and roles.
- `projects`: portfolio project content and publication metadata.
- `blog_articles`: published blog articles, content, and optional author account.
- `blog_comments`: comments associated with an article and the account that
  submitted them. Authors can view, edit, and delete their own comments.
- `blog_comment_likes`: unique likes associated with a blog comment and the
  account that submitted each like.
- `contact_requests`: visitor messages, optional user associations, statuses,
  and responses.

There are currently six application tables. The initializer preserves any
legacy `project_comments` table.

The schema stores first and last names separately. New registrations require
both names; the initializer removes the previous `display_name` column without
preserving its values.

## User Roles

Blog articles and comments are publicly readable. Signing in is required only
to publish an admin article, submit or manage your own comments, or like a
comment.

| Role | Capabilities |
| --- | --- |
| **User** | Register, sign in, view projects and blog articles, submit contact requests, post blog comments, like blog comments, and edit or delete their own blog comments. A user can view their own dashboard activity. |
| **Moderator** | Everything a user can do, plus view and update contact request status and responses. |
| **Admin** | Everything a moderator can do, plus publish blog articles, create, edit, and delete projects, and change any user's role. Admins can view all users and projects in the dashboard. |

New registrations receive the `user` role. Roles are stored in the `users.role`
column and can only be changed by an admin.

## Contact Request Workflow

A contact request starts as `received`; an admin or moderator can change it to
`in_progress`, `replied`, or `closed` and add a response. Users currently see
the latest status and response on their dashboard. Full status-change history
and a request detail page are still to be implemented; once added, the request
owner and staff will be able to view that history.

Blog article titles, summaries, and body text are validated when published.
Blog comments must contain 1 to 2,000 non-whitespace characters. HTML and
script-like markup is rejected, and article/comment text is rendered as escaped
text. Initialize the database with `npm run db:init` to create the blog tables
and seed the published articles. Set `TEST_ACCOUNT_PASSWORD` before running
the initializer to create or update all three test accounts with one shared
bcrypt-hashed password.

## Test Account Credentials

These are the test-account identities. All three use the value of
`TEST_ACCOUNT_PASSWORD`; do not store that password in this README or in the
repository.

| Role | Email |
| --- | --- |
| Admin | `admin@example.com` |
| Moderator | `moderator@example.com` |
| User | `user@example.com` |

The existing configurable administrator setup uses `ADMIN_EMAIL` and
`ADMIN_PASSWORD`. The test-account seed runs after that setup, so its
`admin@example.com` account uses `TEST_ACCOUNT_PASSWORD`.

## Setup

1. Copy the environment configuration into `.env` and set `DATABASE_URL` and
   `SESSION_SECRET`.
2. Install dependencies with `npm install`.
3. Initialize PostgreSQL with `npm run db:init`.
4. Start the development server with `npm run dev`.
5. Open <http://localhost:3000>.

Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` before running `npm run db:init` to
create or update the configurable administrator account. Set
`TEST_ACCOUNT_PASSWORD` to a password of at least eight characters to seed the
three test accounts. The application stores only bcrypt password hashes.
After initialization, start the app and sign in at `/login` with each email in
the table above and the value of `TEST_ACCOUNT_PASSWORD`.

## Requirements Checklist

### Completed

- [x] Database design with normalized, related PostgreSQL tables
- [x] Appropriate foreign-key constraints, including `CASCADE` and `SET NULL`
- [x] Express session authentication backed by PostgreSQL
- [x] Bcrypt password hashing
- [x] Admin, moderator, and standard-user roles
- [x] Authentication and role-protected dashboard routes
- [x] Secure, HTTP-only session cookie options
- [x] Server-side rendering with EJS, layouts, and partials
- [x] Dynamic project and dashboard routes
- [x] Role-based project and contact-request management
- [x] Admin management of projects and user roles
- [x] Database-backed core content and user-generated comments
- [x] Standard users can submit comments and contact requests
- [x] Contact request workflow with received, in-progress, replied, and closed statuses
- [x] Moderator response and status-management interface
- [x] Standard-user dashboard for personal comments and contact requests
- [x] Parameterized PostgreSQL queries
- [x] Server-side form validation
- [x] Centralized 404 and global error handlers
- [x] ESM import/export syntax throughout
- [x] PostgreSQL and environment-variable configuration for deployment
- [x] Users can edit and delete their own blog comments
- [x] Users can like and unlike blog comments
- [x] Initialize the Render database and verify the live app displays its
  seeded project and blog data; the deployed URL is listed above.
- [x] Configure Express to trust Render's proxy in production so secure session
  cookies work.
- [x] Seed admin, moderator, and standard-user test accounts using a password

### Must fix to pass

The following items remain from the feedback, based on the current code and
README:

  from an environment variable; verify each role can sign in.
- [ ] 1. Add contact-request status history, record creation and each staff update,
  and add a request detail page with a server-side owner/staff access check.
- [ ] 2. Add an admin/moderator comment-removal route enforced with
  `requireRole('admin', 'moderator')` and show the control only to authorized
  staff.
- [ ] 3. Move blog SQL out of `src/routes/blog.js` into `src/models/blog.js` and
  use `requireAuth` for authenticated comment routes.
- [ ] 4. Remove the legacy `DROP TABLE IF EXISTS project_comments` statement from
  `src/db/schema.sql`, then export the updated seven-table ERD from pgAdmin as
  `docs/erd.png` and update this README's ERD link.
- [ ] 5. Reach at least 15 substantial non-merge commits, with each feedback fix
  committed separately and described clearly.

## Known Limitations

- There is no password reset, email verification, or email notification
  workflow.
- Contact requests are stored in PostgreSQL; submitting one does not send an
  email automatically.
- The application does not currently include automated unit or integration
  tests.
- The database stores only the latest contact-request status and response;
  status history is a feedback follow-up item.
- Blog SQL currently lives in the route module, and staff do not yet have a
  comment-moderation control.
- Production session cookies still need proxy-trust configuration before
  deployment behind Render.
- Forms do not yet include CSRF tokens. Other optional improvements from the
  feedback include project-URL validation, dashboard operational data,
  separate staff and personal request lists, improved project-form errors,
  blog-article editing/deletion, and dependency/lockfile housekeeping.
- `connect-pg-simple` may create its own session table when the server starts;
  that table is not one of the six application tables listed above.
