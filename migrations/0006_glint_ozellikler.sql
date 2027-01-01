-- Glint Pilates özellikleri: Google girişi, şifre sıfırlama kodu, bekleme listesi, haftalık sabit rezervasyon,
-- ders değerlendirme, eğitmen izin / yerine hoca talepleri, üye gelişim tablosu (ayrı açık rıza).
ALTER TABLE users ADD COLUMN google_sub TEXT;
ALTER TABLE users ADD COLUMN pw_set INTEGER NOT NULL DEFAULT 1;
ALTER TABLE users ADD COLUMN olcum_riza_at TEXT;
ALTER TABLE users ADD COLUMN olcum_riza_by TEXT;

CREATE TABLE IF NOT EXISTS reset_codes (email TEXT PRIMARY KEY, code_hash TEXT NOT NULL, salt TEXT NOT NULL, expires INTEGER NOT NULL, tries INTEGER NOT NULL DEFAULT 0, sent_at INTEGER NOT NULL);

CREATE TABLE IF NOT EXISTS waits (id INTEGER PRIMARY KEY AUTOINCREMENT, session_id INTEGER NOT NULL, user_id INTEGER NOT NULL, notified INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT (datetime('now')), UNIQUE (session_id, user_id));
CREATE INDEX IF NOT EXISTS waits_session ON waits (session_id);

CREATE TABLE IF NOT EXISTS fixed_slots (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, lesson_id INTEGER NOT NULL, instructor_id INTEGER, weekday INTEGER NOT NULL, time TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1, last_error TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now')));
CREATE INDEX IF NOT EXISTS fixed_user ON fixed_slots (user_id);

ALTER TABLE bookings ADD COLUMN rating INTEGER;
ALTER TABLE bookings ADD COLUMN rating_text TEXT;
ALTER TABLE bookings ADD COLUMN rated_at TEXT;
ALTER TABLE bookings ADD COLUMN fixed_id INTEGER;

CREATE TABLE IF NOT EXISTS staff_requests (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, kind TEXT NOT NULL, date_from TEXT, date_to TEXT, session_id INTEGER, sub_id INTEGER, note TEXT, status TEXT NOT NULL DEFAULT 'wait', answer TEXT, decided_by TEXT, decided_at TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now')));

CREATE TABLE IF NOT EXISTS measurements (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, date TEXT NOT NULL, data TEXT NOT NULL DEFAULT '{}', note TEXT, by_id INTEGER, by_name TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now')));
CREATE INDEX IF NOT EXISTS meas_user ON measurements (user_id, date);
