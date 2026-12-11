-- View and like counters, keyed by the Blowfish element id (e.g. "views_posts/phonnect/index.md").
CREATE TABLE counters (
  id TEXT PRIMARY KEY,
  value INTEGER NOT NULL DEFAULT 0
);

-- Newsletter subscribers. Pending rows have confirmed_at NULL and expire after 7 days.
CREATE TABLE subscribers (
  email TEXT PRIMARY KEY,
  created_at INTEGER NOT NULL,
  confirmed_at INTEGER
);

-- Posts already announced (or being announced) by email, and per-recipient delivery state.
CREATE TABLE sent_posts (
  url TEXT PRIMARY KEY,
  data TEXT NOT NULL, -- JSON: { title, link, description, image }
  created_at INTEGER NOT NULL,
  completed_at INTEGER
);

CREATE TABLE deliveries (
  url TEXT NOT NULL,
  email TEXT NOT NULL,
  sent_at INTEGER NOT NULL,
  PRIMARY KEY (url, email)
);
