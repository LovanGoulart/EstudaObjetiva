import json
import sqlite3
from datetime import datetime,timedelta,timezone
from concurrent.futures import ThreadPoolExecutor
from conftest import auth

def post_answer(client,headers,q,choice=None,key='attempt_test_0001'):
    return client.post('/api/answers',json={'question_id':q['id'],'choice':choice or q['answer'],'attempt_id':key,'elapsed_seconds':12},headers=headers)

def wrong(q):
    return next(letter for letter in q['options'] if letter!=q['answer'])

def test_public_questions_hide_correction_and_require_auth(client,question):
    listing=client.get('/api/questions').json
    assert listing['total']>0
    for q in listing['items']:
        assert not {'answer','explanation','option_explanations','tip'} & q.keys()
    assert client.get(f'/api/questions/{question["id"]}/explanation').status_code==403
    token=client.get('/api/bootstrap').json['csrf_token']
    assert post_answer(client,{'X-CSRF-Token':token},question).status_code==401

def test_password_hash_and_cookie_safety(client,headers,app):
    db=sqlite3.connect(app.config['DATABASE'])
    password=db.execute('SELECT password_hash FROM users').fetchone()[0]
    db.close()
    assert password.startswith('scrypt:') and 'senha-de-teste' not in password
    cookie=client.get('/api/bootstrap').headers.get('Set-Cookie','')
    assert 'HttpOnly' in cookie and 'SameSite=Lax' in cookie
    response=client.get('/api/questions')
    assert response.headers['Cache-Control']=='no-store'
    assert "script-src 'self'" in response.headers['Content-Security-Policy']

def test_csrf_and_origin_rejected(client,headers,question):
    assert post_answer(client,{},question).status_code==403
    foreign={**headers,'Origin':'https://untrusted.example'}
    assert post_answer(client,foreign,question).status_code==403

def test_correction_immediate_and_idempotent(client,headers,question):
    first=post_answer(client,headers,question)
    assert first.status_code==200
    assert first.json['correct'] and first.json['explanation']
    assert first.json['answer']==question['answer']
    assert first.json['stats']['attempts']==1
    assert first.json['stats']['points']==10
    again=post_answer(client,headers,question)
    assert again.json['stats']['attempts']==1
    assert again.json['stats']['points']==10
    conflict=post_answer(client,headers,question,wrong(question))
    assert conflict.status_code==409
    assert client.get('/api/stats').json['attempts']==1

def test_wrong_answer_review_and_first_attempt_ranking(client,headers,question):
    first=post_answer(client,headers,question,wrong(question),'attempt_wrong_01').json
    assert first['correct'] is False and first['stats']['points']==0
    review=client.get('/api/questions?mode=wrong').json
    assert question['id'] in {q['id'] for q in review['items']}
    second=post_answer(client,headers,question,key='attempt_right_02').json
    assert second['correct'] and second['ranking_counted'] is False
    assert second['stats']['points']==0
    assert second['stats']['today_count']==1
    assert second['stats']['accuracy']==50
    assert client.get('/api/questions?mode=wrong').json['total']==0
    assert client.get('/api/ranking').json['items'][0]['points']==0

def test_repeat_correct_does_not_farm_points(client,headers,question):
    post_answer(client,headers,question,key='attempt_repeat_01')
    response=post_answer(client,headers,question,key='attempt_repeat_02').json
    assert response['stats']['attempts']==2
    assert response['stats']['points']==10
    assert response['stats']['today_count']==1
    assert response['stats']['unique_answered']==1

def test_personal_state_isolation(client,headers,app,question):
    response=client.post('/api/favorites',json={'question_id':question['id']},headers=headers)
    assert response.json['favorite']
    post_answer(client,headers,question)
    other=app.test_client(); auth(other,'outra-pessoa',ranking=False)
    assert other.get('/api/questions?mode=favorites').json['total']==0
    assert other.get('/api/stats').json['attempts']==0
    assert other.get('/api/export').json['attempts']==[]
    assert len(other.get('/api/ranking').json['items'])==1

def test_filters_accents_and_injection_safe(client):
    math=client.get('/api/questions',query_string={'subject':'Matemática','q':'proporcao','limit':100}).json
    assert math['total']>0 and all(q['subject']=='Matemática' for q in math['items'])
    injected=client.get('/api/questions',query_string={'subject':"'; DROP TABLE users;--"})
    assert injected.status_code==200 and injected.json['total']==0
    assert client.get('/api/health').json['status']=='ok'

def test_review_items_do_not_score(client,headers,app):
    q=next(q for q in app.extensions['questions'].values() if q['status']=='review')
    assert post_answer(client,headers,q).status_code==409
    assert client.get(f'/api/questions/{q["id"]}/explanation').status_code==200
    assert client.get('/api/stats').json['attempts']==0

def test_profile_privacy_and_export(client,headers,question):
    assert client.post('/api/profile',json={'daily_goal':0},headers=headers).status_code==400
    assert client.post('/api/profile',json={'ranking_opt_in':False,'daily_goal':12},headers=headers).status_code==200
    assert client.get('/api/ranking').json['items']==[]
    post_answer(client,headers,question)
    exported=client.get('/api/export')
    assert 'attachment;' in exported.headers['Content-Disposition']
    assert 'password_hash' not in exported.get_data(as_text=True)
    assert exported.json['stats']['daily_goal']==12

def test_due_date_and_review_interval(client,headers,question,app):
    post_answer(client,headers,question,wrong(question))
    with sqlite3.connect(app.config['DATABASE']) as db:
        assert db.execute('SELECT interval_days FROM progress').fetchone()[0]==1
        db.execute("UPDATE progress SET next_due='2000-01-01'")
    assert client.get('/api/questions?mode=due').json['total']==1
    post_answer(client,headers,question,key='attempt_review_02')
    assert client.get('/api/questions?mode=due').json['total']==0

def test_simulation_grading_no_answer_leak_and_replay(client,headers,app):
    created=client.post('/api/simulations',json={'count':3,'minutes':30,'subject':'Matemática'},headers=headers)
    assert created.status_code==201
    sim=created.json
    assert all('answer' not in q for q in sim['items'])
    answers={q['id']:app.extensions['questions'][q['id']]['answer'] for q in sim['items']}
    saved=client.put(f'/api/simulations/{sim["id"]}',json={'answers':answers},headers=headers)
    assert saved.status_code==200 and 'correct' not in saved.json
    assert client.get('/api/stats').json['attempts']==0
    result=client.post(f'/api/simulations/{sim["id"]}/finish',json={'answers':answers},headers=headers).json
    assert result['correct']==3 and result['accuracy']==100 and result['stats']['points']==30
    repeat=client.post(f'/api/simulations/{sim["id"]}/finish',json={'answers':{}},headers=headers).json
    assert repeat['correct']==3 and repeat['stats']['attempts']==3

def test_simulation_clear_choice_and_ownership(client,headers,app):
    sim=client.post('/api/simulations',json={'count':1},headers=headers).json
    q=sim['items'][0]
    client.put(f'/api/simulations/{sim["id"]}',json={'answers':{q['id']:'A'}},headers=headers)
    client.put(f'/api/simulations/{sim["id"]}',json={'answers':{}},headers=headers)
    assert client.get(f'/api/simulations/{sim["id"]}').json['answers']=={}
    other=app.test_client(); oh=auth(other,'outro')
    assert other.get(f'/api/simulations/{sim["id"]}').status_code==404
    assert other.post(f'/api/simulations/{sim["id"]}/finish',json={},headers=oh).status_code==404
    result=client.post(f'/api/simulations/{sim["id"]}/finish',json={'answers':{}},headers=headers).json
    assert result['unanswered']==1 and result['stats']['attempts']==0

def test_simulation_expiration_rejects_new_choices(client,headers,app):
    sim=client.post('/api/simulations',json={'count':1},headers=headers).json
    with sqlite3.connect(app.config['DATABASE']) as db:
        db.execute('UPDATE simulations SET expires_at=? WHERE id=?',((datetime.now(timezone.utc)-timedelta(seconds=1)).isoformat(),sim['id']))
    answers={q['id']:app.extensions['questions'][q['id']]['answer'] for q in sim['items']}
    assert client.put(f'/api/simulations/{sim["id"]}',json={'answers':answers},headers=headers).status_code==409
    result=client.post(f'/api/simulations/{sim["id"]}/finish',json={'answers':answers},headers=headers).json
    assert result['expired'] and result['unanswered']==1 and result['stats']['attempts']==0

def test_concurrent_first_attempt_counts_once(client,headers,question,app):
    # Duas conexões independentes competem pela primeira tentativa da mesma questão.
    clients=[]
    for _ in range(2):
        c=app.test_client()
        token=c.get('/api/bootstrap').json['csrf_token']
        result=c.post('/api/auth/login',json={'username':'estudante','password':'senha-de-teste-123'},headers={'X-CSRF-Token':token})
        clients.append((c,{'X-CSRF-Token':result.json['csrf_token']}))
    def send(i):
        c,h=clients[i]
        return post_answer(c,h,question,key=f'parallel_attempt_{i}').status_code
    with ThreadPoolExecutor(max_workers=2) as pool:
        assert list(pool.map(send,range(2)))==[200,200]
    stats=client.get('/api/stats').json
    assert stats['attempts']==2 and stats['points']==10 and stats['unique_answered']==1

def test_full_content_quality(app):
    values=list(app.extensions['questions'].values())
    assert len(values)==313
    assert len({q['exam'] for q in values})==9
    for q in values:
        assert not '\ufffd' in q['statement']
        assert len(q['explanation'])>=50
        if q['status']=='active':
            assert len(q['options']) in (4,5)
            assert q['answer'] in q['options']
            assert set(q['options'])<=set(q['option_explanations'])
    assert sum(q['subject']=='Matemática' for q in values)==69
    assert sum(q['subject']=='Português' for q in values)==85
