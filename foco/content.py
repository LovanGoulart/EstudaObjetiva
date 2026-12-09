"""Catálogo local versionável. Não depende de IA ou internet durante o estudo."""
import json
import re
import unicodedata
from collections import Counter
from pathlib import Path

from .db import connect

def fold(value):
    return ''.join(c for c in unicodedata.normalize('NFKD', str(value)).casefold() if not unicodedata.combining(c))

def validate_questions(questions):
    errors, ids = [], set()
    if not isinstance(questions, list):
        return ['O conteúdo deve ser uma lista JSON de questões.']
    for i, q in enumerate(questions):
        if not isinstance(q, dict):
            errors.append(f'Item {i+1}: objeto JSON esperado.')
            continue
        name = q.get('id', f'item {i+1}')
        if not isinstance(name, str) or not re.fullmatch(r'[a-z0-9-]{3,120}', name):
            errors.append(f'{name}: identificador inválido.')
        if name in ids:
            errors.append(f'{name}: identificador duplicado.')
        ids.add(name)
        for key in ('id','exam','subject','topic','statement','source_file'):
            if not isinstance(q.get(key), str) or not q[key].strip():
                errors.append(f'{name}: falta {key}.')
        options = q.get('options', {})
        if not isinstance(options, dict) or not 2 <= len(options) <= 5:
            errors.append(f'{name}: alternativas inválidas.')
            options = {}
        for key, val in options.items():
            if key not in 'ABCDE' or len(key) != 1 or not isinstance(val,str) or not val.strip():
                errors.append(f'{name}: alternativa {key} inválida.')
        status = q.get('status')
        if status not in ('active','review','cancelled'):
            errors.append(f'{name}: status inválido.')
        if status == 'active':
            if q.get('answer') not in options:
                errors.append(f'{name}: gabarito ausente nas alternativas.')
            if len(q.get('explanation','').strip()) < 50:
                errors.append(f'{name}: explicação insuficiente.')
        if not isinstance(q.get('number'),int) or q['number'] < 1:
            errors.append(f'{name}: numeração inválida.')
    return errors

def load_content(app):
    directory = Path(app.config['CONTENT_DIR'])
    questions = []
    for path in sorted(directory.glob('questions_*.json')):
        questions.extend(json.loads(path.read_text(encoding='utf-8')))
    errors = validate_questions(questions)
    if errors:
        raise ValueError('Conteúdo inválido:\n' + '\n'.join(errors[:30]))
    if not questions and not app.config.get('TESTING'):
        raise ValueError('Nenhum banco de questões encontrado em data/.')
    qmap = {q['id']:q for q in questions}
    glossary = []
    seen = set()
    for path in sorted(directory.glob('glossary_*.json')):
        for item in json.loads(path.read_text(encoding='utf-8')):
            key = fold(item['term'])
            if key not in seen:
                seen.add(key)
                item.setdefault('aliases',[])
                item.setdefault('category','Informática')
                glossary.append(item)
    glossary.sort(key=lambda v:fold(v['term']))
    app.extensions['questions'] = qmap
    app.extensions['glossary'] = glossary
    active = [q for q in questions if q['status']=='active']
    subjects = Counter(q['subject'] for q in active)
    exams = Counter(q['exam'] for q in questions)
    topics = Counter((q['subject'],q['topic']) for q in active)
    app.extensions['catalog'] = {
        'total':len(questions),'active':len(active),
        'review':sum(q['status']=='review' for q in questions),
        'cancelled':sum(q['status']=='cancelled' for q in questions),
        'subjects':[{'name':name,'count':count} for name,count in sorted(subjects.items())],
        'exams':[{'name':name,'count':count} for name,count in sorted(exams.items())],
        'topics':[{'name':topic,'subject':subject,'count':count} for (subject,topic),count in sorted(topics.items())],
        'source_notes':[
            'Questões transcritas dos cadernos enviados; numeração original preservada.',
            'Candiota usa o gabarito definitivo separado, página 5.',
            'Gabaritos preliminares são identificados. Comentários são explicações editoriais de estudo.',
            'Questões em revisão ficam disponíveis para consulta e não entram em simulados ou pontuação.'
        ]
    }
    extra_path = directory/'extra_resources.json'
    app.extensions['extra_resources'] = json.loads(extra_path.read_text(encoding='utf-8')) if extra_path.exists() else []
    db = connect(app.config['DATABASE'])
    try:
        with db:
            db.execute("UPDATE questions SET status='archived'")
            for q in questions:
                db.execute('''INSERT INTO questions(id,exam,subject,topic,number,status,payload)
                  VALUES(?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET exam=excluded.exam,
                  subject=excluded.subject,topic=excluded.topic,number=excluded.number,
                  status=excluded.status,payload=excluded.payload''',
                  (q['id'],q['exam'],q['subject'],q['topic'],q['number'],q['status'],json.dumps(q,ensure_ascii=False)))
    finally:
        db.close()

def public_question(q):
    hidden = {'answer','explanation','option_explanations','tip','review_note','references'}
    result = {k:v for k,v in q.items() if k not in hidden and not k.startswith('_')}
    if q.get('status') != 'active':
        result['review_note'] = q.get('review_note','Questão reservada para consulta editorial.')
    return result

def feedback_for(q):
    return {k:q.get(k, {} if k=='option_explanations' else [] if k=='references' else '')
            for k in ('answer','explanation','option_explanations','tip','review_note','references')}
