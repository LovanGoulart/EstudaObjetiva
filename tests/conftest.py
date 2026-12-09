from pathlib import Path
import pytest
from foco import create_app

@pytest.fixture
def app(tmp_path):
    return create_app({'TESTING':True,'SECRET_KEY':'test-secret-isolated-from-real-users',
                       'DATABASE':str(tmp_path/'test.sqlite3')})

@pytest.fixture
def client(app):
    return app.test_client()

def auth(client,username='estudante',ranking=True):
    token=client.get('/api/bootstrap').json['csrf_token']
    response=client.post('/api/auth/register',json={'name':'Estudante de teste','username':username,'password':'senha-de-teste-123','ranking_opt_in':ranking},headers={'X-CSRF-Token':token})
    assert response.status_code==201,response.json
    return {'X-CSRF-Token':response.json['csrf_token']}

@pytest.fixture
def headers(client):
    return auth(client)

@pytest.fixture
def question(app):
    return next(q for q in app.extensions['questions'].values() if q['status']=='active')
