CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'user' CHECK (role IN ('admin', 'moderator', 'user')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE users ADD COLUMN IF NOT EXISTS first_name VARCHAR(100);
ALTER TABLE users ADD COLUMN IF NOT EXISTS last_name VARCHAR(100);

UPDATE users
SET first_name = COALESCE(first_name, ''),
    last_name = COALESCE(last_name, '');

ALTER TABLE users ALTER COLUMN first_name SET NOT NULL;
ALTER TABLE users ALTER COLUMN last_name SET NOT NULL;
ALTER TABLE users DROP COLUMN IF EXISTS display_name;

CREATE TABLE IF NOT EXISTS projects (
  id SERIAL PRIMARY KEY,
  title VARCHAR(150) NOT NULL,
  slug VARCHAR(160) NOT NULL UNIQUE,
  summary TEXT NOT NULL,
  description TEXT NOT NULL,
  technology VARCHAR(255) NOT NULL,
  project_url VARCHAR(500),
  featured BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS blog_articles (
  id SERIAL PRIMARY KEY,
  author_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  title VARCHAR(150) NOT NULL,
  slug VARCHAR(160) NOT NULL UNIQUE,
  summary VARCHAR(500) NOT NULL,
  body TEXT NOT NULL,
  published_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE blog_articles
  ADD COLUMN IF NOT EXISTS author_id INTEGER REFERENCES users(id) ON DELETE SET NULL;

CREATE TABLE IF NOT EXISTS contact_requests (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'received'
    CHECK (status IN ('received', 'in_progress', 'replied', 'closed')),
  response TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS contact_request_history (
  id SERIAL PRIMARY KEY,
  request_id INTEGER NOT NULL REFERENCES contact_requests(id) ON DELETE CASCADE,
  actor_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  event_type VARCHAR(20) NOT NULL CHECK (event_type IN ('created', 'updated')),
  status VARCHAR(20) NOT NULL
    CHECK (status IN ('received', 'in_progress', 'replied', 'closed')),
  response TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS blog_comments (
  id SERIAL PRIMARY KEY,
  article_id INTEGER NOT NULL REFERENCES blog_articles(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body TEXT NOT NULL CHECK (body ~ '[^[:space:]]' AND char_length(body) <= 2000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS blog_comment_likes (
  comment_id INTEGER NOT NULL REFERENCES blog_comments(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (comment_id, user_id)
);

INSERT INTO projects (title, slug, summary, description, technology, project_url, featured)
VALUES
  ('Clockr', 'clockr', 'An Android application for tracking work hours and pay.',
   'Clockr helps users record shifts, calculate earnings, and understand their work history through a focused mobile experience.',
   'Android, Kotlin, SQLite', NULL, TRUE),
  ('Lynn''s Library', 'lynns-library', 'A C++ library and book tracking application.',
   'A practical desktop application demonstrating object-oriented design, persistence, and user-focused workflows.',
   'C++, SQL', NULL, TRUE),
  ('Thortech LLC', 'thortech', 'A web application for a personal technology business.',
   'A business-focused web platform designed around clear content, maintainable backend services, and helpful customer interactions.',
   'JavaScript, Node.js, PostgreSQL', NULL, TRUE)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO blog_articles (title, slug, summary, body)
VALUES
  ('Building software that lasts', 'building-software-that-lasts',
   'A few notes on making software dependable, maintainable, and useful.',
   E'Reliable software starts with understanding the people who depend on it. Clear requirements and small, focused changes make it easier to build the right thing and keep it working.\n\nGood engineering is also a practice of care: validate inputs, make failures visible, and leave the codebase easier to understand than you found it.'),
  ('The value of a thoughtful backend', 'thoughtful-backends',
   'Why data relationships and clear boundaries matter in everyday applications.',
   E'A thoughtful backend gives every piece of data a clear home and every request a clear path. Strong relationships, careful validation, and explicit ownership rules protect both the quality of the data and the people using the application.\n\nThose details may be invisible on a polished page, but they are what make an application trustworthy.')
ON CONFLICT (slug) DO NOTHING;
