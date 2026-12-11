"""SQLite: banco de questões, contas e progresso, sem dependências externas."""
import json
import hashlib
import os
import sqlite3
from pathlib import Path
from contextlib import contextmanager

ROOT = Path(__file__).resolve().parent
DB_PATH = Path(os.environ.get('CONCURSO_DB', ROOT / 'data' / 'estudos.sqlite3')).expanduser().resolve()
SEED = ROOT / 'data' / 'questoes.json'
EXPLANATIONS = ROOT / 'data' / 'explicacoes.json'

@contextmanager
def connect():
    db = sqlite3.connect(DB_PATH, timeout=15)
    db.row_factory = sqlite3.Row
    db.execute('PRAGMA busy_timeout=15000')
    db.execute('PRAGMA foreign_keys=ON')
    try:
        with db:
            yield db
    finally:
        db.close()


def dump(value):
    return json.dumps(value, ensure_ascii=False, separators=(',', ':'))


def init_db():
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    with connect() as db:
        # O PythonAnywhere pode usar armazenamento em rede; o journal tradicional
        # evita a exigência de memória compartilhada do modo WAL.
        db.execute('PRAGMA journal_mode=DELETE')
        db.executescript('''
        CREATE TABLE IF NOT EXISTS questions (
            id TEXT PRIMARY KEY, position INTEGER NOT NULL UNIQUE,
            category TEXT NOT NULL, topic TEXT NOT NULL, source TEXT NOT NULL,
            stem TEXT NOT NULL, options TEXT NOT NULL, letters TEXT NOT NULL,
            answer TEXT NOT NULL, explanation TEXT NOT NULL,
            shortcut INTEGER NOT NULL DEFAULT 0, extra TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS questions_subject ON questions(category, topic);
        CREATE TABLE IF NOT EXISTS metadata (name TEXT PRIMARY KEY, value TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS progress (
            device_hash TEXT PRIMARY KEY, updated_at INTEGER NOT NULL,
            state TEXT NOT NULL, synced_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT NOT NULL UNIQUE,
            salt TEXT NOT NULL, password_hash TEXT NOT NULL,
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
        CREATE TABLE IF NOT EXISTS sessions (
            token_hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            expires_at INTEGER NOT NULL
        );
        CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id);
        CREATE TABLE IF NOT EXISTS account_progress (
            user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
            revision INTEGER NOT NULL DEFAULT 1, state TEXT NOT NULL,
            synced_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
        CREATE TABLE IF NOT EXISTS auth_attempts (
            key TEXT PRIMARY KEY, count INTEGER NOT NULL, expires_at INTEGER NOT NULL
        );
        ''')
        if not db.execute('SELECT 1 FROM questions LIMIT 1').fetchone():
            data = json.loads(SEED.read_text(encoding='utf-8'))
            for pos, q in enumerate(data['questions']):
                base = ('id','category','topic','source','stem','options','letters','answer','explanation','shortcut')
                extra = {k: v for k, v in q.items() if k not in base}
                db.execute('INSERT INTO questions VALUES (?,?,?,?,?,?,?,?,?,?,?,?)', (
                    q['id'], pos, q['category'], q.get('topic', q['category']), q['source'],
                    q['stem'], dump(q['options']), dump(q['letters']), q['answer'], q['explanation'],
                    int(bool(q.get('shortcut'))), dump(extra)))
            for name in ('passages','tips','sources'):
                db.execute('INSERT OR REPLACE INTO metadata VALUES (?,?)', (name, dump(data[name])))
        # Atualiza apenas os comentários, sem apagar questões, contas ou progresso.
        if EXPLANATIONS.is_file():
            raw = EXPLANATIONS.read_bytes()
            version = hashlib.sha256(raw).hexdigest()
            row = db.execute("SELECT value FROM metadata WHERE name='explanation_revision'").fetchone()
            if not row or json.loads(row[0]) != version:
                improved = json.loads(raw)
                db.executemany('UPDATE questions SET explanation=? WHERE id=?',
                    [(value, key) for key,value in improved.items()])
                db.execute("INSERT OR REPLACE INTO metadata VALUES ('explanation_revision',?)", (dump(version),))


def get_bank():
    with connect() as db:
        rows = db.execute('SELECT * FROM questions ORDER BY position').fetchall()
        meta = {r['name']: json.loads(r['value']) for r in db.execute("SELECT * FROM metadata WHERE name IN ('passages','tips','sources')")}
    questions = []
    for r in rows:
        q = json.loads(r['extra'])
        for k in ('id','category','topic','source','stem','answer','explanation'):
            q[k] = r[k]
        q.update(options=json.loads(r['options']), letters=json.loads(r['letters']), shortcut=bool(r['shortcut']))
        questions.append(q)
    return {**meta, 'questions': questions}


if __name__ == '__main__':
    init_db()
    print(f"Banco: {DB_PATH} | {len(get_bank()['questions'])} questões")
