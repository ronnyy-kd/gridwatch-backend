CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  name          VARCHAR(100) NOT NULL,
  email         VARCHAR(150) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role          VARCHAR(10) NOT NULL DEFAULT 'user' CHECK (role IN ('user','admin')),
  city          VARCHAR(100),
  neighborhood  VARCHAR(100),
  backup_setup  VARCHAR(20) NOT NULL DEFAULT 'none'
                CHECK (backup_setup IN ('inverter','solar','power bank','generator','none')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS reports (
  id          SERIAL PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  area        VARCHAR(120) NOT NULL,
  status      VARCHAR(20) NOT NULL CHECK (status IN ('Power On','Outage','Low Voltage')),
  notes       TEXT,
  duration    VARCHAR(60),
  verified    BOOLEAN NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_reports_area ON reports (LOWER(area));
CREATE INDEX IF NOT EXISTS idx_reports_created ON reports (created_at DESC);

-- one confirmation per user per report
CREATE TABLE IF NOT EXISTS confirmations (
  report_id  INTEGER NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (report_id, user_id)
);

CREATE TABLE IF NOT EXISTS tips (
  id         SERIAL PRIMARY KEY,
  title      VARCHAR(150) NOT NULL,
  category   VARCHAR(40) NOT NULL,
  content    TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS bookmarks (
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  tip_id     INTEGER NOT NULL REFERENCES tips(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, tip_id)
);

CREATE TABLE IF NOT EXISTS advisories (
  id         SERIAL PRIMARY KEY,
  admin_id   INTEGER REFERENCES users(id) ON DELETE SET NULL,
  title      VARCHAR(150) NOT NULL,
  body       TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
