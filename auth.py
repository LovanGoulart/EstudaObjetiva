"""Contas e sessões, usando apenas a biblioteca padrão do Python."""
import hashlib
import hmac
import re
import secrets
import time
from http.cookies import SimpleCookie, CookieError
from urllib.parse import urlsplit
from database import connect

COOKIE = 'estuda_objetiva_session'
SESSION_SECONDS = 30 * 24 * 60 * 60
ITERATIONS = 600_000
USER_RE = re.compile(r'[a-z0-9_.-]{3,32}\Z')
EMAIL_LOCAL_RE = re.compile(r"[a-z0-9.!#$%&'*+/=?^_`{|}~-]+\Z")
EMAIL_LABEL_RE = re.compile(r'[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\Z')
TOKEN_RE = re.compile(r'[0-9a-f]{64}\Z')


def normalize_user(value):
    return value.strip().lower() if isinstance(value, str) else ''


def valid_user(value):
    if USER_RE.fullmatch(value):
        return True
    if len(value) > 254 or value.count('@') != 1:
        return False
    local, domain = value.split('@')
    return (0 < len(local) <= 64 and bool(EMAIL_LOCAL_RE.fullmatch(local))
            and not local.startswith('.') and not local.endswith('.') and '..' not in local
            and '.' in domain and all(EMAIL_LABEL_RE.fullmatch(label) for label in domain.split('.')))


def digest(password, salt):
    return hashlib.pbkdf2_hmac('sha256', password.encode('utf-8'), salt, ITERATIONS).hex()


def password_valid(password):
    return isinstance(password, str) and 8 <= len(password) <= 128 and len(password.encode('utf-8')) <= 512


def token_hash(token):
    return hashlib.sha256(token.encode('ascii')).hexdigest()


def read_token(environ):
    try:
        c = SimpleCookie()
        c.load(environ.get('HTTP_COOKIE', ''))
        token = c[COOKIE].value if COOKIE in c else ''
        return token_hash(token) if TOKEN_RE.fullmatch(token) else None
    except (CookieError, ValueError):
        return None


def current_user(environ, db):
    key = read_token(environ)
    if not key:
        return None
    return db.execute('''SELECT u.id, u.username, s.expires_at
        FROM sessions s JOIN users u ON u.id=s.user_id
        WHERE s.token_hash=? AND s.expires_at>?''', (key, int(time.time()))).fetchone()


def secure_origin(environ):
    host = environ.get('HTTP_HOST', '').lower()
    # Em hospedagem pública, o cookie é Secure mesmo atrás do proxy WSGI.
    return environ.get('wsgi.url_scheme') == 'https' or not (
        host.split(':')[0] in ('localhost', '127.0.0.1') or host in ('[::1]', '[::1]:8000'))


def cookie(environ, token='', age=0):
    return f'{COOKIE}={token}; Path=/; HttpOnly; SameSite=Strict; Max-Age={age}' + ('; Secure' if secure_origin(environ) else '')


def issue_session(environ, db, user_id):
    now = int(time.time())
    token = secrets.token_hex(32)
    old = read_token(environ)
    if old:
        db.execute('DELETE FROM sessions WHERE token_hash=?', (old,))
    db.execute('DELETE FROM sessions WHERE expires_at<=?', (now,))
    db.execute('INSERT INTO sessions VALUES (?,?,?)', (token_hash(token), user_id, now + SESSION_SECONDS))
    return cookie(environ, token, SESSION_SECONDS), now + SESSION_SECONDS


def allowed_request(environ):
    # JSON + origem igual e cookie SameSite impedem envio de alterações por sites externos.
    if environ.get('CONTENT_TYPE','').split(';')[0].strip().lower() != 'application/json':
        return False
    if environ.get('HTTP_SEC_FETCH_SITE') == 'cross-site':
        return False
    origin = environ.get('HTTP_ORIGIN')
    if origin:
        try:
            o = urlsplit(origin)
            if o.scheme not in ('http','https') or o.netloc.lower() != environ.get('HTTP_HOST','').lower():
                return False
            if secure_origin(environ) and o.scheme != 'https':
                return False
        except ValueError:
            return False
    return True


def rate_keys(environ, username):
    address = environ.get('REMOTE_ADDR','unknown')[:100]
    return ('ip:' + address, 'account:' + username)


def is_limited(db, keys):
    now = int(time.time())
    return any((row := db.execute('SELECT count FROM auth_attempts WHERE key=? AND expires_at>?', (key, now)).fetchone()) and row['count'] >= limit for key,limit in zip(keys,(40,10)))


def record_failure(db, keys):
    now = int(time.time())
    db.execute('DELETE FROM auth_attempts WHERE expires_at<=?',(now,))
    for key in keys:
        db.execute('''INSERT INTO auth_attempts(key,count,expires_at) VALUES (?,1,?)
            ON CONFLICT(key) DO UPDATE SET count=count+1''',(key,now+600))
