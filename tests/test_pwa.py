"""Entradas públicas usadas pelo navegador para instalar a aplicação."""
import struct
from urllib.parse import urljoin, urlparse


def test_manifest_identity_scope_and_local_origin(client):
    response = client.get('/manifest.webmanifest', base_url='https://estudo.example')
    assert response.status_code == 200
    assert response.mimetype == 'application/manifest+json'
    assert response.headers['Cache-Control'] == 'no-cache'
    manifest = response.json
    assert manifest['id'] == '/'
    assert manifest['scope'] == '/'
    assert manifest['display'] == 'standalone'
    assert manifest['lang'] == 'pt-BR'
    assert manifest['prefer_related_applications'] is False
    assert manifest['related_applications'] == [{
        'platform': 'webapp',
        'url': 'https://estudo.example/manifest.webmanifest',
        'id': 'https://estudo.example/',
    }]
    assert urlparse(urljoin('https://estudo.example/manifest.webmanifest', manifest['start_url'])).netloc == 'estudo.example'


def test_install_icons_are_real_png_with_declared_dimensions(client):
    manifest = client.get('/manifest.webmanifest').json
    dimensions = set()
    for icon in manifest['icons']:
        response = client.get(icon['src'])
        assert response.status_code == 200
        assert response.mimetype == 'image/png'
        assert response.data[:8] == b'\x89PNG\r\n\x1a\n'
        width, height = struct.unpack('>II', response.data[16:24])
        assert icon['sizes'] == f'{width}x{height}'
        dimensions.add((width, height, icon['purpose']))
    assert (192, 192, 'any') in dimensions
    assert (512, 512, 'any') in dimensions
    assert (512, 512, 'maskable') in dimensions
    apple = client.get('/static/icons/apple-touch-icon.png')
    assert apple.status_code == 200
    assert struct.unpack('>II', apple.data[16:24]) == (180, 180)


def test_worker_has_root_scope_and_public_offline_screen(client, headers):
    worker = client.get('/service-worker.js')
    assert worker.status_code == 200
    assert worker.mimetype == 'application/javascript'
    assert worker.headers['Service-Worker-Allowed'] == '/'
    assert worker.headers['Cache-Control'] == 'no-cache'
    assert "worker-src 'self'" in worker.headers['Content-Security-Policy']
    offline = client.get('/static/offline.html')
    assert offline.status_code == 200
    assert offline.mimetype == 'text/html'
    assert 'Sem conexão com o servidor' in offline.text
    assert 'Estudante de teste' not in offline.text
    # O mecanismo de instalação não altera a política de privacidade das respostas da API.
    assert client.get('/api/bootstrap').headers['Cache-Control'] == 'no-store'
    assert client.get('/api/export', headers=headers).headers['Cache-Control'] == 'no-store'
