-- v4: GlintFit tarzı seans tabanlı randevu sistemi
ALTER TABLE lesson_categories ADD COLUMN dur INTEGER NOT NULL DEFAULT 50;
ALTER TABLE lesson_categories ADD COLUMN cap INTEGER NOT NULL DEFAULT 4;
ALTER TABLE users ADD COLUMN color TEXT;
ALTER TABLE users ADD COLUMN byear INTEGER;
ALTER TABLE users ADD COLUMN job TEXT;
ALTER TABLE mail_log ADD COLUMN sent_at TEXT;

CREATE TABLE IF NOT EXISTS packages (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, lessons INTEGER NOT NULL DEFAULT 8, days INTEGER NOT NULL DEFAULT 45, price REAL NOT NULL DEFAULT 0, sort INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS member_packages (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, package_id INTEGER, name TEXT NOT NULL, total INTEGER NOT NULL, used INTEGER NOT NULL DEFAULT 0, start_date TEXT NOT NULL, end_date TEXT NOT NULL, flags TEXT NOT NULL DEFAULT '{}', current INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL DEFAULT (datetime('now')));
CREATE INDEX IF NOT EXISTS mp_user ON member_packages (user_id, current);
CREATE TABLE IF NOT EXISTS class_sessions (id INTEGER PRIMARY KEY AUTOINCREMENT, lesson_id INTEGER NOT NULL, instructor_id INTEGER NOT NULL, date TEXT NOT NULL, time TEXT NOT NULL, cap INTEGER, created_at TEXT NOT NULL DEFAULT (datetime('now')));
CREATE INDEX IF NOT EXISTS cs_date ON class_sessions (date, time);
CREATE TABLE IF NOT EXISTS bookings (id INTEGER PRIMARY KEY AUTOINCREMENT, session_id INTEGER NOT NULL, user_id INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'ok', paid INTEGER NOT NULL DEFAULT 1, package_id INTEGER, created_at TEXT NOT NULL DEFAULT (datetime('now')), cx_at TEXT, cx_by TEXT, reason TEXT);
CREATE INDEX IF NOT EXISTS bk_session ON bookings (session_id);
CREATE INDEX IF NOT EXISTS bk_user ON bookings (user_id);
CREATE TABLE IF NOT EXISTS payments (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, date TEXT NOT NULL, amount REAL NOT NULL DEFAULT 0, method TEXT, pkg TEXT, note TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS member_notes (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, text TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime('now')));

INSERT INTO packages (name, lessons, days, price, sort) VALUES ('4 Ders', 4, 30, 0, 1), ('8 Ders', 8, 45, 0, 2), ('12 Ders', 12, 60, 0, 3), ('Özel 8 Ders', 8, 45, 0, 4);

UPDATE lesson_categories SET cap = 4 WHERE name LIKE '%Reformer%';
UPDATE lesson_categories SET cap = 2 WHERE name LIKE '%Cadillac%';
UPDATE lesson_categories SET cap = 3 WHERE name LIKE '%Chair%';
UPDATE lesson_categories SET cap = 6 WHERE name LIKE '%Mat%' OR name LIKE '%Sculpt%' OR name LIKE '%Fonksiyonel%';
UPDATE lesson_categories SET cap = 1, dur = 45 WHERE name LIKE '%Hamile%' OR name LIKE '%Online%';

-- Önceki "kullanım hakkı" bakiyesi olan üyelere aynı haklarla bir paket açılır
INSERT INTO member_packages (user_id, name, total, used, start_date, end_date)
  SELECT id, 'Önceki kullanım hakkı', credits, 0, date('now'), date('now', '+60 day') FROM users WHERE role = 'member' AND credits > 0;
