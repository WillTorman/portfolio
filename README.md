# William Torman Portfolio

A server-rendered personal portfolio built with Node.js and Express. The application presents software projects and blog articles, accepts contact requests, and provides account-based dashboards for users and staff.

**Live site:** <https://willtorman-portfolio.onrender.com>

## Features

- Featured and full project listings with individual project pages
- Published blog articles with validated titles, summaries, and body content
- Account registration and login with bcrypt password hashes
- Blog comments with editing, deletion, likes, and staff moderation
- Contact request submission for guests and signed-in users
- Contact request status and response history
- Role-based dashboards for users, moderators, and administrators
- PostgreSQL-backed sessions with secure, HTTP-only cookies
- Server-rendered EJS views with shared layouts and partials
- Server-side validation and centralized 404/error handling

## Tech Stack

- Node.js with ESM modules
- Express and express-session
- EJS and express-ejs-layouts
- PostgreSQL and `pg`
- `connect-pg-simple`
- bcryptjs and express-validator
- Render for deployment

## Database

The PostgreSQL schema is defined in [`src/db/schema.sql`](src/db/schema.sql).
The database ERD is available in [`docs/erd.png`](docs/erd.png).

The application schema contains seven tables:

| Table | Purpose |
| --- | --- |
| `users` | Accounts, bcrypt password hashes, names, and roles |
| `projects` | Portfolio project content and publication metadata |
| `blog_articles` | Published articles and optional author accounts |
| `blog_comments` | Article comments and their authors |
| `blog_comment_likes` | One like per user per blog comment |
| `contact_requests` | Visitor messages and staff status/response data |
| `contact_request_history` | Creation and staff-update snapshots for contact requests |

`connect-pg-simple` creates a separate session table automatically when the server starts. Foreign keys use `CASCADE` or `SET NULL` where appropriate.

Running [`src/db/init.js`](src/db/init.js) applies the schema and:

- Seeds the three sample projects and two sample blog articles
- Preserves existing projects and articles by slug
- Creates or updates the configurable administrator account
- Creates or updates the three test accounts when a test password is configured
- Removes the legacy `users.display_name` column and requires first and last names

## Roles and Permissions

| Role | Permissions |
| --- | --- |
| **User** | View projects and articles, submit contact requests, post comments, like comments, and manage their own comments and dashboard activity |
| **Moderator** | Use all user capabilities, view all contact requests, update request statuses and responses, and remove comments |
| **Admin** | Use all moderator capabilities, publish articles, create/edit/delete projects, manage user roles and delete user accounts, and view all users and projects |

New registrations receive the `user` role. Only administrators can change roles.

## Local Setup

### Prerequisites

- Node.js 18 or newer
- A PostgreSQL database

### Install

```powershell
npm install
```

### Configure

Create a `.env` file in the project root:

```dotenv
DATABASE_URL=postgresql://user:password@localhost:5432/portfolio
SESSION_SECRET=replace-with-a-long-random-value
NODE_ENV=development

# Optional: create or update an administrator
ADMIN_EMAIL=owner@example.com
ADMIN_PASSWORD=replace-with-a-strong-password

# Optional: seed the three test accounts
TEST_ACCOUNT_PASSWORD=replace-with-a-test-password
```

`DATABASE_URL` is required. `SESSION_SECRET` is required in production and defaults to a development-only value outside production.

### Initialize and run

```powershell
npm run db:init
npm run dev
```

Open <http://localhost:3000>.

## Test Accounts

Set `TEST_ACCOUNT_PASSWORD` before running `npm run db:init` to seed these accounts:

| Role | Email |
| --- | --- |
| Admin | `admin@example.com` |
| Moderator | `moderator@example.com` |
| User | `user@example.com` |

All three accounts use the value of `TEST_ACCOUNT_PASSWORD`. The README intentionally does not contain or define that password.

The initializer also supports `ADMIN_EMAIL` and `ADMIN_PASSWORD` for a configurable administrator account. If both administrator setup variables are present, that account is created or updated before the test accounts are seeded.

## Available Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server with Node watch mode |
| `npm start` | Start the production server |
| `npm run db:init` | Apply the schema and seed the database |

## Project Structure

```text
src/
  controllers/ HTTP request handlers and model coordination
  db/          Database pool, schema, and initializer
  middleware/  Authentication and validation middleware
  models/      PostgreSQL data access
  routes/      URL mapping, validation, and access middleware
  utils/       Shared application utilities
  views/       EJS templates and partials
public/        Static styles and images
docs/          Database ERD source and image
```

## Contact Requests

Every contact request starts in the `received` state. Administrators and moderators can move it to `in_progress`, `replied`, or `closed` and attach a response.

The database records both request creation and every staff update in `contact_request_history`. Users can view their own request details, while staff can view all requests. Ownership and staff access are checked server-side.

## Deployment

The live application is deployed on Render at <https://willtorman-portfolio.onrender.com>.

Configure these environment variables in the Render web service:

- `DATABASE_URL`
- `SESSION_SECRET`
- `NODE_ENV=production`
- Optional: `ADMIN_EMAIL`
- Optional: `ADMIN_PASSWORD`
- Optional: `TEST_ACCOUNT_PASSWORD`

Render must provide the PostgreSQL database selected by `DATABASE_URL`. Running `npm run db:init` against a local database does not initialize the Render database. To initialize or seed the deployment database, run the command from the web service's Render Shell after configuring `DATABASE_URL`.

The application trusts one proxy in production and enables secure session cookies.

## Validation and Security

- PostgreSQL uses parameterized queries
- Passwords are stored only as bcrypt hashes
- Session cookies are HTTP-only and use `sameSite=lax`
- Registration and login require valid credentials
- Article, comment, project, role, and contact fields are validated server-side
- Optional project URLs are validated as URLs before storage
- Blog content is escaped when rendered
- Comment updates and deletes are restricted to the original author
- Staff comment moderation requires an administrator or moderator role

## Known Limitations

- There is no password-reset, email-verification, or email-notification workflow
- Contact submission stores messages in PostgreSQL; it does not send email
- The project does not currently include automated unit or integration tests
- Forms do not include CSRF tokens
- Article editing/deletion and broader dashboard operational reports are not implemented
