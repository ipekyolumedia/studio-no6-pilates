-- Görseller (yönetim panelinden yüklenen) D1 içinde saklanır; R2 gerekmez.
CREATE TABLE IF NOT EXISTS media (key TEXT PRIMARY KEY, type TEXT NOT NULL, data BLOB NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime('now')));
