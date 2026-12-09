"""Entrada WSGI e execução local: python app.py."""
import os
from foco import create_app

app = create_app()

if __name__ == '__main__':
    from waitress import serve
    host=os.environ.get('FOCO_HOST','127.0.0.1')
    port=int(os.environ.get('PORT','8000'))
    print(f'Foco Concurso disponível em http://{host}:{port}',flush=True)
    serve(app,host=host,port=port,threads=4)
