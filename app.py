"""Aplicação WSGI em Python puro. Compatível com PythonAnywhere e localhost."""
import hashlib
import json
import mimetypes
import re
import secrets
import sqlite3
import time
import auth
from pathlib import Path
from wsgiref.simple_server import make_server
from database import ROOT, connect, dump, get_bank, init_db

init_db()
STATIC = (ROOT / 'static').resolve()
MAX_BODY = 2_000_000
CATEGORIES = {'Todas as matérias','Conhecimentos específicos','Conhecimentos gerais','Legislação','Português','Matemática','Atalhos'}


def respond(start_response, status, content, content_type, headers=(), head=False):
    if isinstance(content, str):
        content = content.encode('utf-8')
    start_response(status, [('Content-Type', content_type), ('Content-Length', str(len(content))),
                            ('X-Content-Type-Options', 'nosniff'), ('Referrer-Policy', 'same-origin'),
                            ('X-Frame-Options', 'DENY'), *headers])
    return [b'' if head else content]


def js_response(start_response, status, value, head=False, public=False, extra=()):
    return respond(start_response, status, dump(value), 'application/json; charset=utf-8',
                   [('Cache-Control', 'no-cache' if public else 'no-store'), *extra], head=head)


def serve(start_response, file, head=False, cache='no-cache', extra=()):
    if not file.is_file():
        return js_response(start_response, '404 Not Found', {'erro':'Arquivo não encontrado.'}, head)
    content_type = {'.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8',
                    '.js':'application/javascript; charset=utf-8', '.webmanifest':'application/manifest+json',
                    '.webp':'image/webp', '.png':'image/png'}.get(file.suffix, mimetypes.guess_type(str(file))[0] or 'application/octet-stream')
    return respond(start_response, '200 OK', file.read_bytes(), content_type, [('Cache-Control',cache), *extra], head)


def device_hash(environ):
    auth = environ.get('HTTP_AUTHORIZATION','')
    if not re.fullmatch(r'Bearer [0-9a-f]{64}', auth):
        return None
    return hashlib.sha256(auth[7:].encode('ascii')).hexdigest()


def clean_state(state, db):
    if not isinstance(state, dict):
        raise ValueError('Estado inválido')
    ids = {r['id']: json.loads(r['letters']) for r in db.execute('SELECT id, letters FROM questions')}
    topics = {r[0] for r in db.execute('SELECT DISTINCT topic FROM questions')}
    answers, history = state.get('answers', {}), state.get('history', {})
    if not isinstance(answers, dict) or not isinstance(history, dict):
        raise ValueError('Respostas inválidas')
    answers = {k:v for k,v in answers.items() if k in ids and isinstance(v, str) and v in ids[k]}
    hist = {}
    for k, v in history.items():
        if k not in ids or not isinstance(v, dict):
            continue
        r,w = v.get('right'), v.get('wrong')
        if type(r) is int and type(w) is int and 0 <= r <= 100000 and 0 <= w <= 100000 and r+w <= 100000:
            hist[k] = {'right':r,'wrong':w}
    # Offsets em unidades UTF-16, assim como Range e String.length no navegador.
    def text_len(text):
        return len(text.replace('⟦','').replace('⟧','').encode('utf-16-le')) // 2
    marks = {}
    raw_marks = state.get('highlights', {})
    if isinstance(raw_marks, dict):
        row = db.execute("SELECT value FROM metadata WHERE name='passages'").fetchone()
        passages = json.loads(row[0]) if row else {}
        for k, parts in raw_marks.items():
            if k not in ids or not isinstance(parts, dict):
                continue
            question = db.execute('SELECT stem, options, letters, extra FROM questions WHERE id=?', (k,)).fetchone()
            extra = json.loads(question['extra'])
            texts = {'stem': question['stem'], 'passage': passages.get(extra.get('passage'), '')}
            texts.update({'opt:'+letter:text for letter,text in zip(json.loads(question['letters']),json.loads(question['options']))})
            clean_parts = {}
            for part, ranges in parts.items():
                if part not in texts or not isinstance(ranges,list):
                    continue
                length = text_len(texts[part])
                valid = sorted([pair for pair in ranges[:80] if isinstance(pair,list) and len(pair)==2 and all(type(x) is int for x in pair) and 0<=pair[0]<pair[1]<=length])
                merged = []
                for a,b in valid:
                    if merged and a<=merged[-1][1]:
                        merged[-1][1]=max(b,merged[-1][1])
                    else:
                        merged.append([a,b])
                if merged:
                    clean_parts[part]=merged
            if clean_parts:
                marks[k]=clean_parts
    deck = state.get('deckIds', [])
    deck = list(dict.fromkeys(x for x in deck if isinstance(x,str) and x in ids)) if isinstance(deck,list) else []
    current, cat, topic, mode = (state.get(k) for k in ('current','subject','topic','mode'))
    orders = {}
    if isinstance(state.get('orders'),dict):
        for order_cat, seq in state['orders'].items():
            if order_cat in CATEGORIES and isinstance(seq,list):
                orders[order_cat] = list(dict.fromkeys(x for x in seq if isinstance(x,str) and x in ids))
    return {'answers':answers, 'history':hist, 'highlights':marks, 'orders':orders,
            'subject':cat if isinstance(cat,str) and cat in CATEGORIES else 'Conhecimentos específicos',
            'mode':mode if isinstance(mode,str) and mode in ('all','pending','wrong','answered','incorrect') else 'all',
            'topic':topic if isinstance(topic,str) and topic in topics else '',
            'view':'stats' if state.get('view') == 'stats' else 'study',
            'current':current if isinstance(current,str) and current in ids else None,
            'deckIds':deck}


def read_json(environ):
    if not auth.allowed_request(environ):
        raise ValueError('Origem ou formato inválido.')
    size = int(environ.get('CONTENT_LENGTH') or '0')
    if size < 1 or size > MAX_BODY:
        raise ValueError('Tamanho inválido.')
    body = json.loads(environ['wsgi.input'].read(size))
    if not isinstance(body,dict):
        raise ValueError('Dados inválidos.')
    return body


def auth_api(environ, start_response, method, path):
    reply = lambda status, value, extra=(): js_response(start_response,status,value,extra=extra)
    if path == '/api/sessao' and method == 'GET':
        with connect() as db:
            u = auth.current_user(environ,db)
            if u:
                return reply('200 OK',{'user':{'id':u['id'],'username':u['username']},'expiresAt':u['expires_at']*1000})
        return reply('401 Unauthorized',{'erro':'Entre na sua conta.'})
    if method != 'POST' or path not in ('/api/cadastro','/api/login','/api/sair'):
        return reply('405 Method Not Allowed',{'erro':'Método inválido.'})
    try:
        body = read_json(environ)
        if path == '/api/sair':
            with connect() as db:
                key = auth.read_token(environ)
                if key:
                    db.execute('DELETE FROM sessions WHERE token_hash=?',(key,))
            return reply('200 OK',{'ok':True},[('Set-Cookie',auth.cookie(environ))])
        username = auth.normalize_user(body.get('username'))
        password = body.get('password')
        if not auth.valid_user(username) or not auth.password_valid(password):
            return reply('400 Bad Request',{'erro':'Informe um e-mail válido ou um usuário de 3 a 32 caracteres (letras sem acento, números, ponto, hífen ou _). A senha deve ter de 8 a 128 caracteres.'})
        keys = auth.rate_keys(environ,username)
        with connect() as db:
            if auth.is_limited(db, keys):
                return reply('429 Too Many Requests',{'erro':'Muitas tentativas. Tente novamente em 10 minutos.'})
            row = db.execute('SELECT * FROM users WHERE username=?',(username,)).fetchone()
        if path == '/api/login':
            # Executa o mesmo trabalho criptográfico mesmo se a conta não existir.
            salt = bytes.fromhex(row['salt']) if row else b'\x00'*16
            expected = row['password_hash'] if row else '0'*64
            import hmac
            if not (hmac.compare_digest(auth.digest(password,salt),expected) and row):
                with connect() as db: auth.record_failure(db,keys)
                return reply('401 Unauthorized',{'erro':'Usuário ou senha incorretos.'})
            with connect() as db:
                db.execute('DELETE FROM auth_attempts WHERE key=?',(keys[1],))
                header, expires = auth.issue_session(environ,db,row['id'])
            uid = row['id']
        else:
            salt = secrets.token_bytes(16)
            password_hash = auth.digest(password,salt)
            with connect() as db:
                db.execute('BEGIN IMMEDIATE')
                if db.execute('SELECT 1 FROM users WHERE username=?',(username,)).fetchone():
                    auth.record_failure(db,keys)
                    return reply('409 Conflict',{'erro':'Este nome de usuário já está em uso.'})
                uid = db.execute('INSERT INTO users(username,salt,password_hash) VALUES (?,?,?)',(username,salt.hex(),password_hash)).lastrowid
                # Importação opcional do progresso anônimo anterior, somente na criação da conta.
                legacy = body.get('legacy')
                if isinstance(legacy,dict):
                    state = legacy.get('state')
                    token = legacy.get('token')
                    if isinstance(token,str) and auth.TOKEN_RE.fullmatch(token):
                        old = db.execute('SELECT updated_at,state FROM progress WHERE device_hash=?',(auth.token_hash(token),)).fetchone()
                        stamp = legacy.get('updatedAt')
                        if old and (not isinstance(state,dict) or type(stamp) is not int or old['updated_at']>stamp):
                            state = json.loads(old['state'])
                    if isinstance(state,dict):
                        db.execute('INSERT INTO account_progress(user_id,revision,state) VALUES (?,1,?)',(uid,dump(clean_state(state,db))))
                header, expires = auth.issue_session(environ,db,uid)
        return reply('200 OK',{'user':{'id':uid,'username':username},'expiresAt':expires*1000},[('Set-Cookie',header)])
    except (ValueError, TypeError, AttributeError, UnicodeError):
        return reply('400 Bad Request',{'erro':'Dados inválidos.'})


def progress(environ, start_response, method):
    try:
        body = read_json(environ) if method=='PUT' else None
        if method not in ('GET','PUT'):
            return js_response(start_response,'405 Method Not Allowed',{'erro':'Método inválido.'})
        with connect() as db:
            if method=='PUT': db.execute('BEGIN IMMEDIATE')
            u = auth.current_user(environ,db)
            if not u:
                return js_response(start_response,'401 Unauthorized',{'erro':'Entre na sua conta.'})
            row = db.execute('SELECT revision,state FROM account_progress WHERE user_id=?',(u['id'],)).fetchone()
            old = {'state':json.loads(row['state']),'revision':row['revision'],'userId':u['id']} if row else {'state':None,'revision':0,'userId':u['id']}
            if method=='GET':
                return js_response(start_response,'200 OK',old)
            # Evita que uma aba ou conta anterior grave no perfil errado.
            if body.get('userId') != u['id']:
                return js_response(start_response,'403 Forbidden',{'erro':'Conta diferente. Entre novamente.'})
            if type(body.get('revision')) is not int or body['revision'] != old['revision']:
                return js_response(start_response,'409 Conflict',old)
            state = clean_state(body.get('state'),db)
            revision = old['revision']+1
            db.execute("""INSERT INTO account_progress(user_id,revision,state) VALUES (?,?,?)
                ON CONFLICT(user_id) DO UPDATE SET revision=excluded.revision,state=excluded.state,synced_at=CURRENT_TIMESTAMP""",(u['id'],revision,dump(state)))
        return js_response(start_response,'200 OK',{'revision':revision,'state':state})
    except (ValueError, TypeError, AttributeError, UnicodeError):
        return js_response(start_response,'400 Bad Request',{'erro':'Progresso inválido.'})


def application(environ, start_response):
    method = environ.get('REQUEST_METHOD','GET').upper()
    path = environ.get('PATH_INFO','/')
    head = method == 'HEAD'
    if path in ('/api/sessao','/api/login','/api/cadastro','/api/sair'):
        return auth_api(environ,start_response,method,path)
    if path == '/api/progresso':
        return progress(environ, start_response, method)
    if method not in ('GET','HEAD'):
        return js_response(start_response,'405 Method Not Allowed',{'erro':'Método inválido.'})
    if path in ('/','/index.html'):
        return serve(start_response, ROOT / 'templates' / 'index.html', head)
    if path == '/api/questoes':
        return js_response(start_response,'200 OK',get_bank(),head,public=True)
    if path == '/manifest.webmanifest':
        # IDs do manifesto são relativos à origem; a entrada relacionada usa a mesma ID.
        return serve(start_response, ROOT / 'manifest.webmanifest', head)
    if path == '/sw.js':
        return serve(start_response, ROOT / 'sw.js', head, extra=[('Service-Worker-Allowed','/')])
    # URL versionada: contorna o cache de scripts do service worker anterior.
    if path.startswith('/v3/static/'):
        path = path[3:]
    if path.startswith('/static/'):
        file = (STATIC / path[len('/static/'):]).resolve()
        if file.is_relative_to(STATIC):
            return serve(start_response,file,head,cache='no-cache')
    return js_response(start_response,'404 Not Found',{'erro':'Página não encontrada.'},head)


if __name__ == '__main__':
    print('Acesse http://127.0.0.1:8000')
    with make_server('127.0.0.1',8000,application) as server:
        server.serve_forever()
