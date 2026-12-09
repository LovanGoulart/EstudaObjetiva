"""Conexões SQLite isoladas por requisição e esquema persistente."""
import sqlite3
from pathlib import Path

from flask import current_app, g

SCHEMA = """
CREATE TABLE IF NOT EXISTS users (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 username TEXT NOT NULL UNIQUE COLLATE NOCASE,
 name TEXT NOT NULL,
 password_hash TEXT NOT NULL,
 daily_goal INTEGER NOT NULL DEFAULT 20 CHECK(daily_goal BETWEEN 1 AND 300),
 ranking_opt_in INTEGER NOT NULL DEFAULT 0,
 created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS questions (
 id TEXT PRIMARY KEY, exam TEXT NOT NULL, subject TEXT NOT NULL,
 topic TEXT NOT NULL, number INTEGER NOT NULL, status TEXT NOT NULL,
 payload TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_questions_filters ON questions(status,subject,exam,topic);
CREATE TABLE IF NOT EXISTS attempts (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 question_id TEXT NOT NULL REFERENCES questions(id),
 choice TEXT NOT NULL, correct INTEGER NOT NULL,
 attempt_key TEXT NOT NULL, elapsed_seconds INTEGER NOT NULL DEFAULT 0,
 created_at TEXT NOT NULL, study_date TEXT NOT NULL,
 first_attempt INTEGER NOT NULL DEFAULT 0,
 feedback TEXT NOT NULL,
 UNIQUE(user_id, attempt_key)
);
CREATE INDEX IF NOT EXISTS idx_attempts_user_date ON attempts(user_id,study_date);
CREATE TABLE IF NOT EXISTS progress (
 user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 question_id TEXT NOT NULL REFERENCES questions(id),
 attempt_count INTEGER NOT NULL, first_correct INTEGER NOT NULL,
 first_answered_at TEXT NOT NULL, last_correct INTEGER NOT NULL,
 last_answered_at TEXT NOT NULL, next_due TEXT NOT NULL,
 interval_days INTEGER NOT NULL DEFAULT 0,
 PRIMARY KEY(user_id,question_id)
);
CREATE TABLE IF NOT EXISTS favorites (
 user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 question_id TEXT NOT NULL REFERENCES questions(id),
 PRIMARY KEY(user_id,question_id)
);
CREATE TABLE IF NOT EXISTS simulations (
 id TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 started_at TEXT NOT NULL, expires_at TEXT NOT NULL,
 questions TEXT NOT NULL, answers TEXT NOT NULL DEFAULT '{}',
 state TEXT NOT NULL DEFAULT 'active', result TEXT,
 finished_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_simulations_user ON simulations(user_id,state);
CREATE TABLE IF NOT EXISTS auth_events (
 id INTEGER PRIMARY KEY AUTOINCREMENT, rate_key TEXT NOT NULL, created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_auth_events_key ON auth_events(rate_key,created_at);
PRAGMA user_version=1;
"""

def connect(path):
    db = sqlite3.connect(path, timeout=15)
    db.row_factory = sqlite3.Row
    db.execute('PRAGMA foreign_keys=ON')
    db.execute('PRAGMA busy_timeout=15000')
    return db

def get_db():
    if 'db' not in g:
        g.db = connect(current_app.config['DATABASE'])
    return g.db

def close_db(error=None):
    db = g.pop('db', None)
    if db is not None:
        db.close()

def init_db(app):
    path = Path(app.config['DATABASE'])
    path.parent.mkdir(parents=True, exist_ok=True)
    db = connect(str(path))
    try:
        db.execute('PRAGMA journal_mode=WAL')
        db.executescript(SCHEMA)
        db.commit()
    finally:
        db.close()
