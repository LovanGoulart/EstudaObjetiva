"""Aplicação WSGI em Python puro. Compatível com PythonAnywhere e localhost."""
import hashlib
import json
import mimetypes
import re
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


def js_response(start_response, status, value, head=False, public=False):
    return respond(start_response, status, dump(value), 'application/json; charset=utf-8',
                   [('Cache-Control', 'no-cache' if public else 'no-store')], head=head)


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
    return {'answers':answers, 'history':hist, 'highlights':marks,
            'subject':cat if isinstance(cat,str) and cat in CATEGORIES else 'Conhecimentos específicos',
            'mode':mode if isinstance(mode,str) and mode in ('all','pending','wrong') else 'all',
            'topic':topic if isinstance(topic,str) and topic in topics else '',
            'view':'stats' if state.get('view') == 'stats' else 'study',
            'current':current if isinstance(current,str) and current in ids else None,
            'deckIds':deck}


def progress(environ, start_response, method):
    key = device_hash(environ)
    if not key:
        return js_response(start_response, '401 Unauthorized', {'erro':'Identificador anônimo inválido.'})
    if method == 'GET':
        with connect() as db:
            row = db.execute('SELECT updated_at, state FROM progress WHERE device_hash=?', (key,)).fetchone()
        return js_response(start_response, '200 OK', {'state':json.loads(row['state']), 'updatedAt':row['updated_at']} if row else {'state':None,'updatedAt':0})
    if method != 'PUT':
        return js_response(start_response, '405 Method Not Allowed', {'erro':'Método inválido.'})
    try:
        size = int(environ.get('CONTENT_LENGTH') or '0')
        if size < 1 or size > MAX_BODY:
            return js_response(start_response,'413 Payload Too Large',{'erro':'Tamanho inválido.'})
        body = json.loads(environ['wsgi.input'].read(size))
        updated = body.get('updatedAt')
        if type(updated) is not int or not 0 < updated < 10**14:
            raise ValueError('Data inválida')
        with connect() as db:
            state = clean_state(body.get('state'), db)
            db.execute('BEGIN IMMEDIATE')
            row = db.execute('SELECT updated_at, state FROM progress WHERE device_hash=?',(key,)).fetchone()
            if row and row['updated_at'] > updated:
                return js_response(start_response,'409 Conflict',{'state':json.loads(row['state']),'updatedAt':row['updated_at']})
            db.execute('''INSERT INTO progress(device_hash,updated_at,state) VALUES (?,?,?)
                ON CONFLICT(device_hash) DO UPDATE SET updated_at=excluded.updated_at,state=excluded.state,synced_at=CURRENT_TIMESTAMP''',
                (key,updated,dump(state)))
        return js_response(start_response,'200 OK',{'updatedAt':updated})
    except (ValueError, TypeError, AttributeError, UnicodeError):
        return js_response(start_response,'400 Bad Request',{'erro':'Progresso inválido.'})


def application(environ, start_response):
    method = environ.get('REQUEST_METHOD','GET').upper()
    path = environ.get('PATH_INFO','/')
    head = method == 'HEAD'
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
    if path.startswith('/static/'):
        file = (STATIC / path[len('/static/'):]).resolve()
        if file.is_relative_to(STATIC):
            return serve(start_response,file,head,cache='no-cache')
    return js_response(start_response,'404 Not Found',{'erro':'Página não encontrada.'},head)


if __name__ == '__main__':
    print('Acesse http://127.0.0.1:8000')
    with make_server('127.0.0.1',8000,application) as server:
        server.serve_forever()
