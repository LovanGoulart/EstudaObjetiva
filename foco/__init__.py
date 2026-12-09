"""Application factory: instâncias isoladas para execução e testes."""
import json
import os
import secrets
import sqlite3
from pathlib import Path

import click
from flask import Flask, jsonify, render_template, request, send_from_directory
from werkzeug.exceptions import HTTPException

from .content import load_content
from .db import close_db, init_db

ROOT = Path(__file__).resolve().parents[1]

def local_secret(instance):
    path = instance/'.session_secret'
    try:
        fd = os.open(path, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
    except FileExistsError:
        return path.read_text(encoding='utf-8').strip()
    with os.fdopen(fd,'w',encoding='utf-8') as stream:
        value = secrets.token_hex(32)
        stream.write(value)
    return value

def create_app(test_config=None):
    instance = Path(os.environ.get('FOCO_INSTANCE', ROOT/'instance')).resolve()
    instance.mkdir(parents=True,exist_ok=True)
    app = Flask(__name__,template_folder=str(ROOT/'templates'),static_folder=str(ROOT/'static'),instance_path=str(instance))
    production = os.environ.get('FOCO_ENV')=='production'
    secret = os.environ.get('SECRET_KEY')
    if production and (not secret or len(secret)<32) and not test_config:
        raise RuntimeError('Em produção, defina SECRET_KEY com pelo menos 32 caracteres aleatórios.')
    app.config.from_mapping(
        SECRET_KEY=secret or local_secret(instance),
        DATABASE=os.environ.get('FOCO_DATABASE',str(instance/'foco.sqlite3')),
        CONTENT_DIR=str(ROOT/'data'),
        SESSION_COOKIE_NAME='foco_session',SESSION_COOKIE_HTTPONLY=True,
        SESSION_COOKIE_SAMESITE='Lax',SESSION_COOKIE_SECURE=production,
        PERMANENT_SESSION_LIFETIME=60*60*24*14,
        MAX_CONTENT_LENGTH=256*1024, JSON_SORT_KEYS=False,
    )
    if test_config:
        app.config.update(test_config)
    app.json.ensure_ascii=False
    app.json.sort_keys=False
    app.teardown_appcontext(close_db)
    init_db(app)
    load_content(app)
    from .api import api
    app.register_blueprint(api)

    @app.get('/')
    def index():
        return render_template('index.html')

    @app.get('/manifest.webmanifest')
    def web_manifest():
        """Identidade estável do aplicativo, no domínio desta instalação."""
        manifest = json.loads((ROOT/'static'/'manifest.webmanifest').read_text(encoding='utf-8'))
        manifest['related_applications'] = [{
            'platform': 'webapp',
            'url': request.url_root + 'manifest.webmanifest',
            'id': request.url_root,
        }]
        response = jsonify(manifest)
        response.headers['Content-Type'] = 'application/manifest+json; charset=utf-8'
        response.headers['Cache-Control'] = 'no-cache'
        return response

    @app.get('/service-worker.js')
    def service_worker():
        """O endereço raiz permite controlar a aplicação inteira."""
        response = send_from_directory(ROOT/'static', 'service-worker.js', mimetype='application/javascript')
        response.headers['Cache-Control'] = 'no-cache'
        response.headers['Service-Worker-Allowed'] = '/'
        return response

    @app.after_request
    def security_headers(response):
        response.headers['X-Content-Type-Options']='nosniff'
        response.headers['Referrer-Policy']='strict-origin-when-cross-origin'
        response.headers['X-Frame-Options']='SAMEORIGIN'
        response.headers['Permissions-Policy']='camera=(), microphone=(), geolocation=()'
        response.headers['Content-Security-Policy']="default-src 'self'; script-src 'self'; worker-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'"
        if request.path.startswith('/api/'):
            response.headers['Cache-Control']='no-store'
        return response

    @app.errorhandler(HTTPException)
    def http_error(error):
        if request.path.startswith('/api/'):
            names={404:'Recurso não encontrado.',405:'Método não permitido.',413:'O conteúdo enviado ultrapassa o limite permitido.'}
            return jsonify(error=names.get(error.code,'Não foi possível processar a solicitação.'),code='http_error'),error.code
        return error

    @app.errorhandler(Exception)
    def unexpected_error(error):
        app.logger.exception('Falha ao processar a solicitação')
        if request.path.startswith('/api/'):
            return jsonify(error='Ocorreu uma falha. Tente novamente; seu histórico salvo permanece disponível.',code='server_error'),500
        return 'Não foi possível carregar a página. Tente novamente.',500

    @app.cli.command('sync-content')
    def sync_content():
        """Valida os JSONs e atualiza o banco sem apagar usuários ou tentativas."""
        load_content(app)
        click.echo(f"Conteúdo validado: {len(app.extensions['questions'])} questões.")

    @app.cli.command('backup')
    @click.argument('destination',type=click.Path())
    def backup(destination):
        """Cria backup consistente do SQLite, inclusive enquanto o app está em uso."""
        target=Path(destination).resolve()
        if target.exists():
            raise click.ClickException('O destino já existe; use outro nome para preservar seu backup.')
        target.parent.mkdir(parents=True,exist_ok=True)
        source=sqlite3.connect(app.config['DATABASE'])
        output=sqlite3.connect(str(target))
        try:
            source.backup(output)
        finally:
            output.close(); source.close()
        click.echo(f'Backup criado: {target}')

    @app.cli.command('reset-password')
    @click.argument('username')
    @click.password_option(confirmation_prompt=True)
    def reset_password(username,password):
        """Administrador local: redefine senha sem exibi-la nem exigir e-mail."""
        from werkzeug.security import generate_password_hash
        if not 8<=len(password)<=128:
            raise click.ClickException('Use entre 8 e 128 caracteres.')
        db=sqlite3.connect(app.config['DATABASE'])
        with db:
            cur=db.execute('UPDATE users SET password_hash=? WHERE username=?',(generate_password_hash(password),username))
        db.close()
        if not cur.rowcount:
            raise click.ClickException('Usuário não encontrado.')
        click.echo('Senha alterada.')
    return app
