# William Torman Portfolio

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
The ERD image below documents the tables and their relationships.

![Portfolio PostgreSQL entity relationship diagram](docs/portfolio-erd.svg)

The database contains:

- `users`: accounts, password hashes, display names, and roles.
- `projects`: portfolio project content and publication metadata.
- `blog_articles`: published blog articles, content, and optional author account.
- `blog_comments`: comments associated with an article and the account that
  submitted them. Authors can view, edit, and delete their own comments.
- `blog_comment_likes`: unique likes associated with a blog comment and the
  account that submitted each like.
- `project_comments`: authenticated user comments associated with projects.
- `contact_requests`: visitor messages, optional user associations, statuses,
  and responses.

## User Roles

Blog articles and comments are publicly readable. Signing in is required only
to publish an admin article, submit or manage your own comments, or like a
comment.

| Role | Capabilities |
| --- | --- |
| **User** | Register, sign in, view projects and blog articles, submit contact requests, post project and blog comments, like blog comments, and edit or delete their own blog comments. A user can view their own dashboard activity. |
| **Moderator** | Everything a user can do, plus view and update contact request status and responses. |
| **Admin** | Everything a moderator can do, plus publish blog articles, create, edit, and delete projects, and change any user's role. Admins can view all users and projects in the dashboard. |

New registrations receive the `user` role. Roles are stored in the `users.role`
column and can only be changed by an admin.

Blog article titles, summaries, and body text are validated when published.
Blog comments must contain 1 to 2,000 non-whitespace characters. HTML and
script-like markup is rejected, and article/comment text is rendered as escaped
text. Initialize the database with `npm run db:init` to create the blog tables
and seed the published articles.

## Test Account Credentials

Use the following test accounts when the database has been populated with the
course/development seed data:

| Role | Email |
| --- | --- |
| Admin | `admin@example.com` |
| Moderator | `moderator@example.com` |
| User | `user@example.com` |

The password is intentionally omitted from this README. All three test
accounts use the password supplied for the application's test environment.

## Setup

1. Copy the environment configuration into `.env` and set `DATABASE_URL` and
   `SESSION_SECRET`.
2. Install dependencies with `npm install`.
3. Initialize PostgreSQL with `npm run db:init`.
4. Start the development server with `npm run dev`.
5. Open <http://localhost:3000>.

Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` before running `npm run db:init` to
create or update the administrator account. The application stores only a
bcrypt password hash.

## Requirements Checklist

### Completed

- [x] Database design with normalized, related PostgreSQL tables
- [x] Appropriate foreign-key constraints, including `CASCADE` and `SET NULL`
- [x] Express session authentication backed by PostgreSQL
- [x] Bcrypt password hashing
- [x] Admin, moderator, and standard-user roles
- [x] Authentication and role-protected dashboard routes
- [x] Secure session cookie configuration for production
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

### Still to Complete

- [ ] Store contact-request status-change and response history, not only the latest status
- [ ] Allow users to edit and delete their own comments
- [ ] Add comment moderation controls for admins or moderators
- [ ] Add CSRF protection to state-changing forms
- [ ] Strengthen and consistently apply input sanitization and validation
- [ ] Validate project URLs and other optional URL fields
- [ ] Separate route logic into a clearer controller/model architecture
- [ ] Add automated unit and integration tests
- [ ] Verify and document the functioning Render deployment
- [ ] Configure and verify `trust proxy` for secure sessions behind Render
- [ ] Add sorting, filtering, or pagination where useful

## Known Limitations

- There is no password reset, email verification, or email notification
  workflow.
- Contact requests are stored in PostgreSQL; submitting one does not send an
  email automatically.
- The application does not currently include automated unit or integration
  tests.
- Forms do not yet include CSRF tokens, so deployment should be paired with
  an appropriate CSRF protection strategy.
- The ERD documents the application tables; `connect-pg-simple` may also create
  its session table when the server first starts.
