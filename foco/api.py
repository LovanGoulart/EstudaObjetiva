"""API de estudo: correção no servidor, idempotência e isolamento por usuário."""
import hashlib
import json
import math
import re
import secrets
import time
from collections import defaultdict
from datetime import datetime, timedelta, timezone
from functools import wraps
from zoneinfo import ZoneInfo

from flask import Blueprint, current_app, g, jsonify, request, session
from werkzeug.security import check_password_hash, generate_password_hash

from .content import feedback_for, fold, public_question
from .db import get_db

api = Blueprint('api',__name__,url_prefix='/api')
LOCAL_ZONE=ZoneInfo('America/Sao_Paulo')
RANKING_RULE='10 pontos por acerto na primeira tentativa de cada questão. Repetições ajudam na revisão, mas não geram novos pontos. Desempate: percentual de acertos iniciais, questões distintas respondidas e ordem de cadastro. Participação opcional.'

def now():
    return datetime.now(timezone.utc)

def stamp(value=None):
    return (value or now()).isoformat(timespec='seconds')

def study_date(value=None):
    return (value or now()).astimezone(LOCAL_ZONE).date()

def error(message,code='invalid_request',status=400):
    return jsonify(error=message,code=code),status

def body():
    value=request.get_json(silent=True)
    return value if isinstance(value,dict) else {}

def user_public(row):
    if row is None:
        return None
    return {'id':row['id'],'name':row['name'],'username':row['username'],
            'daily_goal':row['daily_goal'],'ranking_opt_in':bool(row['ranking_opt_in'])}

def login_required(func):
    @wraps(func)
    def wrapped(*args,**kwargs):
        if g.user is None:
            return error('Crie uma conta ou entre para salvar seu estudo.','authentication_required',401)
        return func(*args,**kwargs)
    return wrapped

@api.before_request
def prepare_request():
    g.user=None
    if session.get('user_id'):
        g.user=get_db().execute('SELECT * FROM users WHERE id=?',(session['user_id'],)).fetchone()
    if request.method in ('POST','PUT','PATCH','DELETE'):
        token=request.headers.get('X-CSRF-Token','')
        if not token or not secrets.compare_digest(token,session.get('csrf_token','')):
            return error('A sessão foi atualizada. Recarregue a página e tente novamente.','csrf_invalid',403)
        if not request.is_json:
            return error('Envie os dados em JSON.','json_required',415)
        origin=request.headers.get('Origin')
        if origin and origin.rstrip('/')!=request.host_url.rstrip('/'):
            return error('Origem da solicitação não permitida.','origin_invalid',403)

def auth_limit():
    db=get_db()
    key=hashlib.sha256((request.remote_addr or 'local').encode()).hexdigest()
    ts=int(time.time())
    with db:
        db.execute('DELETE FROM auth_events WHERE created_at<?',(ts-3600,))
        count=db.execute('SELECT COUNT(*) FROM auth_events WHERE rate_key=? AND created_at>?',(key,ts-900)).fetchone()[0]
        if count>=30:
            return error('Muitas tentativas de acesso. Aguarde 15 minutos e tente novamente.','rate_limited',429)
        db.execute('INSERT INTO auth_events(rate_key,created_at) VALUES(?,?)',(key,ts))

def start_session(user):
    session.clear()
    session['user_id']=user['id']
    session['csrf_token']=secrets.token_urlsafe(32)
    session.permanent=True
    return jsonify(user=user_public(user),csrf_token=session['csrf_token'])

@api.get('/health')
def health():
    return jsonify(status='ok',version='1.3.0',questions=current_app.extensions['catalog']['total'])

@api.get('/bootstrap')
def bootstrap():
    session.setdefault('csrf_token',secrets.token_urlsafe(32))
    return jsonify(csrf_token=session['csrf_token'],user=user_public(g.user),
                   catalog=current_app.extensions['catalog'],
                   stats=get_stats(g.user['id']) if g.user else None,
                   glossary_count=len(current_app.extensions['glossary']))

@api.post('/auth/register')
def register():
    limited=auth_limit()
    if limited:
        return limited
    data=body()
    name=str(data.get('name','')).strip()
    username=str(data.get('username','')).strip().lower()
    password=data.get('password','')
    if not 2<=len(name)<=60:
        return error('Informe um nome entre 2 e 60 caracteres.')
    if not re.fullmatch(r'[a-z0-9_.-]{3,32}',username):
        return error('O usuário deve ter de 3 a 32 letras sem acentos, números, ponto, hífen ou sublinhado.')
    if not isinstance(password,str) or not 8<=len(password)<=128:
        return error('Use uma senha entre 8 e 128 caracteres.')
    db=get_db()
    import sqlite3
    try:
        with db:
            cur=db.execute('INSERT INTO users(username,name,password_hash,ranking_opt_in,created_at) VALUES(?,?,?,?,?)',
                           (username,name,generate_password_hash(password),int(data.get('ranking_opt_in') is True),stamp()))
    except sqlite3.IntegrityError:
        return error('Esse nome de usuário já existe. Escolha outro.','username_exists',409)
    user=db.execute('SELECT * FROM users WHERE id=?',(cur.lastrowid,)).fetchone()
    return start_session(user),201

@api.post('/auth/login')
def login():
    limited=auth_limit()
    if limited:
        return limited
    data=body()
    username=str(data.get('username','')).strip().lower()
    password=data.get('password','')
    if not isinstance(password,str) or len(password)>128:
        return error('Usuário ou senha incorretos.','invalid_credentials',401)
    user=get_db().execute('SELECT * FROM users WHERE username=?',(username,)).fetchone()
    # Mesmo custo aproximado em contas existentes e inexistentes.
    if 'dummy_hash' not in current_app.extensions:
        current_app.extensions['dummy_hash']=generate_password_hash(secrets.token_urlsafe(16))
    dummy=current_app.extensions['dummy_hash']
    valid=check_password_hash(user['password_hash'] if user else dummy,password)
    if not user or not valid:
        return error('Usuário ou senha incorretos.','invalid_credentials',401)
    return start_session(user)

@api.post('/auth/logout')
def logout():
    session.clear()
    session['csrf_token']=secrets.token_urlsafe(32)
    return jsonify(user=None,csrf_token=session['csrf_token'])

@api.post('/profile')
@login_required
def profile():
    data=body()
    name=str(data.get('name',g.user['name'])).strip()
    try:
        goal=int(data.get('daily_goal',g.user['daily_goal']))
    except (TypeError,ValueError):
        return error('A meta deve ser um número inteiro de 1 a 300.')
    if not 2<=len(name)<=60 or not 1<=goal<=300:
        return error('Informe nome de 2 a 60 caracteres e meta de 1 a 300 questões.')
    opt=data.get('ranking_opt_in',bool(g.user['ranking_opt_in']))
    if not isinstance(opt,bool):
        return error('A preferência do ranking deve ser verdadeira ou falsa.')
    db=get_db()
    with db:
        db.execute('UPDATE users SET name=?,daily_goal=?,ranking_opt_in=? WHERE id=?',(name,goal,int(opt),g.user['id']))
    return jsonify(user=user_public(db.execute('SELECT * FROM users WHERE id=?',(g.user['id'],)).fetchone()))

def question_state(uid):
    if uid is None:
        return {},set()
    db=get_db()
    progress={r['question_id']:dict(r) for r in db.execute('SELECT * FROM progress WHERE user_id=?',(uid,))}
    favorites={r[0] for r in db.execute('SELECT question_id FROM favorites WHERE user_id=?',(uid,))}
    return progress,favorites

def decorate_question(q,progress,favorites):
    result=public_question(q)
    p=progress.get(q['id'],{})
    result.update(favorite=q['id'] in favorites,attempt_count=p.get('attempt_count',0),
                  last_correct=bool(p['last_correct']) if 'last_correct' in p else None)
    return result

@api.get('/questions')
def questions():
    args=request.args
    mode=args.get('mode','all')
    if mode not in ('all','unanswered','wrong','favorites','due'):
        return error('Filtro de estudo inválido.')
    if mode!='all' and not g.user:
        return error('Entre para usar os filtros do seu histórico.','authentication_required',401)
    try:
        limit=min(100,max(1,int(args.get('limit',20))))
        offset=max(0,min(1000000,int(args.get('offset',0))))
    except ValueError:
        return error('Paginação inválida.')
    progress,favorites=question_state(g.user['id'] if g.user else None)
    values=list(current_app.extensions['questions'].values())
    status=args.get('status','active')
    if status not in ('active','all','review','cancelled'):
        return error('Status de questão inválido.')
    if status!='all':
        values=[q for q in values if q['status']==status]
    for key in ('subject','exam','topic'):
        if args.get(key):
            values=[q for q in values if q[key]==args[key]]
    if args.get('q'):
        term=fold(args['q'][:200])
        values=[q for q in values if term in fold(' '.join([q['statement'],q.get('context',''),q['topic'],q['exam'],*q['options'].values()]))]
    if mode=='unanswered':
        values=[q for q in values if q['id'] not in progress]
    elif mode=='wrong':
        values=[q for q in values if q['id'] in progress and not progress[q['id']]['last_correct']]
    elif mode=='favorites':
        values=[q for q in values if q['id'] in favorites]
    elif mode=='due':
        today=study_date().isoformat()
        values=[q for q in values if q['id'] in progress and progress[q['id']]['next_due']<=today]
    values.sort(key=lambda q:(fold(q['exam']),q['number'],fold(q['subject'])))
    return jsonify(items=[decorate_question(q,progress,favorites) for q in values[offset:offset+limit]],total=len(values),limit=limit,offset=offset)

@api.get('/questions/<qid>')
def question(qid):
    q=current_app.extensions['questions'].get(qid)
    if not q:
        return error('Questão não encontrada.','not_found',404)
    progress,favorites=question_state(g.user['id'] if g.user else None)
    return jsonify(decorate_question(q,progress,favorites))

@api.get('/questions/<qid>/explanation')
def explanation(qid):
    q=current_app.extensions['questions'].get(qid)
    if not q:
        return error('Questão não encontrada.','not_found',404)
    attempted=g.user and get_db().execute('SELECT 1 FROM progress WHERE user_id=? AND question_id=?',(g.user['id'],qid)).fetchone()
    if q['status']=='active' and not attempted:
        return error('Responda à questão para abrir o comentário.','answer_required',403)
    result=feedback_for(q)
    result['question_id']=qid
    return jsonify(result)

def record_answer(db,uid,q,choice,key,elapsed=0,when=None):
    """Executar dentro de BEGIN IMMEDIATE: evita pontuação dupla concorrente."""
    old=db.execute('SELECT * FROM attempts WHERE user_id=? AND attempt_key=?',(uid,key)).fetchone()
    if old:
        if old['question_id']!=q['id'] or old['choice']!=choice:
            raise ValueError('O identificador desta tentativa já foi usado com outra resposta.')
        return json.loads(old['feedback'])
    when=when or now()
    ts=stamp(when)
    day=study_date(when)
    p=db.execute('SELECT * FROM progress WHERE user_id=? AND question_id=?',(uid,q['id'])).fetchone()
    correct=choice==q['answer']
    first=p is None
    result=feedback_for(q)
    result.update(correct=correct,question_id=q['id'],choice=choice,ranking_counted=first,
                  points_earned=10 if first and correct else 0)
    db.execute('INSERT INTO attempts(user_id,question_id,choice,correct,attempt_key,elapsed_seconds,created_at,study_date,first_attempt,feedback) VALUES(?,?,?,?,?,?,?,?,?,?)',
               (uid,q['id'],choice,int(correct),key,elapsed,ts,day.isoformat(),int(first),json.dumps(result,ensure_ascii=False)))
    previous=p['interval_days'] if p else 0
    interval=(3 if previous<3 else 7 if previous<7 else 14 if previous<14 else 30) if correct else 1
    due=(day+timedelta(days=interval)).isoformat()
    if first:
        db.execute('INSERT INTO progress(user_id,question_id,attempt_count,first_correct,first_answered_at,last_correct,last_answered_at,next_due,interval_days) VALUES(?,?,?,?,?,?,?,?,?)',
                   (uid,q['id'],1,int(correct),ts,int(correct),ts,due,interval))
    else:
        db.execute('UPDATE progress SET attempt_count=attempt_count+1,last_correct=?,last_answered_at=?,next_due=?,interval_days=? WHERE user_id=? AND question_id=?',
                   (int(correct),ts,due,interval,uid,q['id']))
    return result

@api.post('/answers')
@login_required
def answer():
    data=body()
    q=current_app.extensions['questions'].get(str(data.get('question_id','')))
    if not q:
        return error('Questão não encontrada.','not_found',404)
    if q['status']!='active':
        return error('Esta questão está reservada para consulta e não recebe pontuação.','question_under_review',409)
    choice=str(data.get('choice','')).upper()
    key=str(data.get('attempt_id',''))
    if choice not in q['options']:
        return error('Escolha uma das alternativas apresentadas.')
    if not re.fullmatch(r'[A-Za-z0-9_-]{8,100}',key):
        return error('Identificador de tentativa inválido. Recarregue a questão.')
    try:
        elapsed=int(float(data.get('elapsed_seconds',0)))
        elapsed=max(0,min(elapsed,86400))
    except (ValueError,TypeError,OverflowError):
        elapsed=0
    db=get_db()
    try:
        db.execute('BEGIN IMMEDIATE')
        result=record_answer(db,g.user['id'],q,choice,key,elapsed)
        db.commit()
    except ValueError as exc:
        db.rollback()
        return error(str(exc),'attempt_conflict',409)
    result['stats']=get_stats(g.user['id'])
    return jsonify(result)

@api.post('/favorites')
@login_required
def favorite():
    qid=str(body().get('question_id',''))
    if qid not in current_app.extensions['questions']:
        return error('Questão não encontrada.','not_found',404)
    uid=g.user['id']
    db=get_db()
    db.execute('BEGIN IMMEDIATE')
    exists=db.execute('SELECT 1 FROM favorites WHERE user_id=? AND question_id=?',(uid,qid)).fetchone()
    if exists:
        db.execute('DELETE FROM favorites WHERE user_id=? AND question_id=?',(uid,qid))
    else:
        db.execute('INSERT INTO favorites(user_id,question_id) VALUES(?,?)',(uid,qid))
    db.commit()
    return jsonify(favorite=not bool(exists))

def get_stats(uid):
    db=get_db()
    valid=" JOIN questions q ON q.id=a.question_id AND q.status='active' "
    count=db.execute('SELECT COUNT(*) AS total,COALESCE(SUM(a.correct),0) AS correct FROM attempts a'+valid+'WHERE a.user_id=?',(uid,)).fetchone()
    progress=db.execute("SELECT COUNT(*) AS total,COALESCE(SUM(p.first_correct),0) AS correct FROM progress p JOIN questions q ON q.id=p.question_id AND q.status='active' WHERE p.user_id=?",(uid,)).fetchone()
    today=study_date()
    days=db.execute('SELECT a.study_date,COUNT(*) AS total,SUM(a.correct) AS correct,COUNT(DISTINCT a.question_id) AS unique_count FROM attempts a'+valid+'WHERE a.user_id=? GROUP BY a.study_date',(uid,)).fetchall()
    daymap={r['study_date']:dict(r) for r in days}
    cursor=today if today.isoformat() in daymap else today-timedelta(days=1)
    streak=0
    while cursor.isoformat() in daymap:
        streak+=1
        cursor-=timedelta(days=1)
    subjects=[]
    for row in db.execute('SELECT q.subject,COUNT(*) AS total,SUM(a.correct) AS correct FROM attempts a'+valid+'WHERE a.user_id=? GROUP BY q.subject',(uid,)):
        subjects.append({**dict(row),'accuracy':round(row['correct']/row['total']*100,1)})
    topics=[]
    for row in db.execute('SELECT q.topic,q.subject,COUNT(*) AS total,SUM(a.correct) AS correct FROM attempts a'+valid+'WHERE a.user_id=? GROUP BY q.topic,q.subject',(uid,)):
        topics.append({**dict(row),'accuracy':round(row['correct']/row['total']*100,1)})
    topics.sort(key=lambda v:(v['accuracy'],-v['total'],v['topic']))
    recent=[dict(r) for r in db.execute('SELECT a.question_id,q.exam,q.subject,q.number,a.correct,a.created_at FROM attempts a'+valid+'WHERE a.user_id=? ORDER BY a.id DESC LIMIT 10',(uid,))]
    for r in recent:
        r['correct']=bool(r['correct'])
    daily=[]
    for offset in range(13,-1,-1):
        date=(today-timedelta(days=offset)).isoformat()
        v=daymap.get(date,{})
        daily.append({'date':date,'total':v.get('total',0),'correct':v.get('correct',0),'unique_count':v.get('unique_count',0)})
    due=db.execute("SELECT COUNT(*) FROM progress p JOIN questions q ON q.id=p.question_id AND q.status='active' WHERE p.user_id=? AND p.next_due<=?",(uid,today.isoformat())).fetchone()[0]
    goal=db.execute('SELECT daily_goal FROM users WHERE id=?',(uid,)).fetchone()[0]
    return {'attempts':count['total'],'correct':count['correct'],'wrong':count['total']-count['correct'],
            'accuracy':round(count['correct']/count['total']*100,1) if count['total'] else 0,
            'unique_answered':progress['total'],'first_correct':progress['correct'],'points':progress['correct']*10,
            'streak':streak,'today_count':daymap.get(today.isoformat(),{}).get('unique_count',0),
            'daily_goal':goal,'due_count':due,'subject_stats':subjects,'topic_stats':topics,
            'daily':daily,'recent':recent,'recommendations':topics[:4]}

@api.get('/stats')
@login_required
def stats():
    return jsonify(get_stats(g.user['id']))

@api.get('/ranking')
def ranking():
    rows=get_db().execute("""SELECT u.id,u.name,u.created_at,COUNT(q.id) AS answered,
        COALESCE(SUM(CASE WHEN q.id IS NOT NULL THEN p.first_correct ELSE 0 END),0) AS correct
        FROM users u LEFT JOIN progress p ON p.user_id=u.id
        LEFT JOIN questions q ON q.id=p.question_id AND q.status='active'
        WHERE u.ranking_opt_in=1 GROUP BY u.id""").fetchall()
    items=[]
    for r in rows:
        items.append({'name':r['name'],'points':r['correct']*10,
                      'accuracy':round(100*r['correct']/r['answered'],1) if r['answered'] else 0,
                      'answered':r['answered'],'is_me':bool(g.user and g.user['id']==r['id']),
                      '_id':r['id']})
    items.sort(key=lambda r:(-r['points'],-r['accuracy'],-r['answered'],r['_id']))
    for index,item in enumerate(items):
        item['rank']=index+1
        item.pop('_id')
    return jsonify(items=items[:100],rule=RANKING_RULE)

@api.get('/glossary')
def glossary():
    all_items=current_app.extensions['glossary']
    term=fold(request.args.get('q','')[:200])
    category=request.args.get('category','')
    items=[item for item in all_items if not category or item['category']==category]
    if term:
        items=[item for item in items if term in fold(' '.join([item['term'],item.get('definition',''),*item.get('aliases',[])]))]
    return jsonify(items=items,total=len(items),categories=sorted({v['category'] for v in all_items}))

@api.get('/sources')
def sources():
    groups=defaultdict(list)
    for q in current_app.extensions['questions'].values():
        groups[q['exam']].append(q)
    exams=[]
    for name,items in sorted(groups.items()):
        exams.append({'name':name,'count':len(items),
                      'active':sum(q['status']=='active' for q in items),
                      'review':sum(q['status']=='review' for q in items),
                      'answer_status':', '.join(sorted({q.get('answer_status','ausente') for q in items})),
                      'note':items[0].get('source_note',''),
                      'files':sorted({q['source_file'] for q in items})})
    return jsonify(exams=exams,notes=current_app.extensions['catalog']['source_notes'],extra_resources=current_app.extensions['extra_resources'])

@api.get('/export')
@login_required
def export():
    uid=g.user['id']
    db=get_db()
    data={'format':'foco-concurso-progress','version':1,'exported_at':stamp(),
          'user':user_public(g.user),'stats':get_stats(uid),
          'attempts':[dict(r) for r in db.execute('SELECT question_id,choice,correct,created_at,study_date,first_attempt,elapsed_seconds FROM attempts WHERE user_id=? ORDER BY id',(uid,))],
          'progress':[dict(r) for r in db.execute('SELECT question_id,attempt_count,first_correct,first_answered_at,last_correct,last_answered_at,next_due,interval_days FROM progress WHERE user_id=?',(uid,))],
          'favorites':[r[0] for r in db.execute('SELECT question_id FROM favorites WHERE user_id=?',(uid,))]}
    response=jsonify(data)
    response.headers['Content-Disposition']=f'attachment; filename="meu-progresso-{study_date().isoformat()}.json"'
    return response

def owned_simulation(sid):
    return get_db().execute('SELECT * FROM simulations WHERE id=? AND user_id=?',(sid,g.user['id'])).fetchone()

def simulation_payload(row):
    payload={'id':row['id'],'state':row['state'],'started_at':row['started_at'],
             'expires_at':row['expires_at'],'answers':json.loads(row['answers']),
             'remaining_seconds':max(0,int((datetime.fromisoformat(row['expires_at'])-now()).total_seconds()))}
    snapshots=json.loads(row['questions'])
    payload.update(total=len(snapshots),items=[public_question(q) for q in snapshots])
    if row['result']:
        payload.update(json.loads(row['result']))
    return payload

def checked_answers(data,questions):
    if not isinstance(data,dict):
        raise ValueError('Respostas do simulado devem ser um objeto JSON.')
    valid={q['id']:q for q in questions}
    result={}
    for qid,choice in data.items():
        if qid not in valid or not isinstance(choice,str) or choice.upper() not in valid[qid]['options']:
            raise ValueError('O simulado contém uma questão ou alternativa inválida.')
        result[qid]=choice.upper()
    return result

@api.get('/simulations')
@login_required
def list_simulations():
    rows=get_db().execute('SELECT * FROM simulations WHERE user_id=? ORDER BY started_at DESC LIMIT 20',(g.user['id'],)).fetchall()
    return jsonify(items=[{'id':r['id'],'state':r['state'],'started_at':r['started_at'],'expires_at':r['expires_at'],'total':len(json.loads(r['questions']))} for r in rows])

@api.post('/simulations')
@login_required
def create_simulation():
    data=body()
    try:
        count=int(data.get('count',20)); minutes=int(data.get('minutes',30))
    except (ValueError,TypeError):
        return error('Informe quantidade de questões e duração válidas.')
    if not 1<=count<=100 or not 1<=minutes<=240:
        return error('Use de 1 a 100 questões e de 1 a 240 minutos.')
    values=[q for q in current_app.extensions['questions'].values() if q['status']=='active']
    for field in ('subject','exam'):
        if data.get(field):
            values=[q for q in values if q[field]==data[field]]
    if not values:
        return error('Não há questões aptas para esses filtros.','no_questions',422)
    snapshots=secrets.SystemRandom().sample(values,min(count,len(values)))
    sid=secrets.token_urlsafe(18)
    start=now()
    db=get_db()
    with db:
        db.execute('INSERT INTO simulations(id,user_id,started_at,expires_at,questions) VALUES(?,?,?,?,?)',
                   (sid,g.user['id'],stamp(start),stamp(start+timedelta(minutes=minutes)),json.dumps(snapshots,ensure_ascii=False)))
    return jsonify(simulation_payload(owned_simulation(sid))),201

@api.get('/simulations/<sid>')
@login_required
def get_simulation(sid):
    row=owned_simulation(sid)
    if not row:
        return error('Simulado não encontrado.','not_found',404)
    return jsonify(simulation_payload(row))

@api.put('/simulations/<sid>')
@login_required
def save_simulation(sid):
    db=get_db()
    db.execute('BEGIN IMMEDIATE')
    row=owned_simulation(sid)
    if not row:
        db.rollback()
        return error('Simulado não encontrado.','not_found',404)
    if row['state']!='active':
        db.rollback()
        return error('O simulado já foi finalizado.','simulation_finished',409)
    if now()>datetime.fromisoformat(row['expires_at']):
        db.rollback()
        return error('O tempo acabou. Finalize para conferir as respostas salvas.','simulation_expired',409)
    try:
        answers=checked_answers(body().get('answers',{}),json.loads(row['questions']))
    except ValueError as exc:
        db.rollback()
        return error(str(exc))
    saved=answers
    db.execute('UPDATE simulations SET answers=? WHERE id=?',(json.dumps(saved),sid))
    db.commit()
    return jsonify(id=sid,answers=saved,state='active',saved=True)

@api.post('/simulations/<sid>/finish')
@login_required
def finish_simulation(sid):
    db=get_db()
    db.execute('BEGIN IMMEDIATE')
    row=owned_simulation(sid)
    if not row:
        db.rollback()
        return error('Simulado não encontrado.','not_found',404)
    if row['state']=='finished':
        result=json.loads(row['result'])
        db.rollback()
        result['stats']=get_stats(g.user['id'])
        return jsonify(result)
    questions=json.loads(row['questions'])
    answers=json.loads(row['answers'])
    finish=now()
    expired=finish>datetime.fromisoformat(row['expires_at'])
    if not expired:
        try:
            if 'answers' in body():
                answers=checked_answers(body()['answers'],questions)
        except ValueError as exc:
            db.rollback()
            return error(str(exc))
    elapsed=max(0,int((min(finish,datetime.fromisoformat(row['expires_at']))-datetime.fromisoformat(row['started_at'])).total_seconds()))
    results=[]
    correct=0
    for q in questions:
        choice=answers.get(q['id'])
        result=feedback_for(q)
        result.update(question_id=q['id'],number=q['number'],exam=q['exam'],choice=choice,
                      correct=bool(choice and choice==q['answer']),statement=q['statement'],options=q['options'])
        if choice:
            # Uma questão retirada do treino após o início não altera o histórico pontuado.
            live=current_app.extensions['questions'].get(q['id'])
            if live and live['status']=='active' and live['answer']==q['answer']:
                recorded=record_answer(db,g.user['id'],q,choice,f'sim_{sid}_{q["id"]}',max(0,elapsed//len(questions)),finish)
                result['ranking_counted']=recorded['ranking_counted']
            correct+=int(result['correct'])
        results.append(result)
    unanswered=sum(not r['choice'] for r in results)
    result={'id':sid,'state':'finished','total':len(questions),'correct':correct,
            'wrong':len(questions)-unanswered-correct,'unanswered':unanswered,
            'accuracy':round(correct/len(questions)*100,1),'elapsed_seconds':elapsed,
            'expired':expired,'results':results}
    db.execute("UPDATE simulations SET state='finished',answers=?,result=?,finished_at=? WHERE id=?",
               (json.dumps(answers),json.dumps(result,ensure_ascii=False),stamp(finish),sid))
    db.commit()
    result['stats']=get_stats(g.user['id'])
    return jsonify(result)
