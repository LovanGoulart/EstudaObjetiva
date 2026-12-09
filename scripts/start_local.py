"""Instala o ambiente isolado e abre o aplicativo no navegador local."""
import hashlib
import os
from pathlib import Path
import subprocess
import sys
import threading
import time
import urllib.request
import venv
import webbrowser

ROOT=Path(__file__).resolve().parents[1]

def main():
    if sys.version_info<(3,10):
        raise SystemExit('Instale Python 3.10 ou superior e execute novamente.')
    environment=ROOT/'.venv'
    executable=environment/('Scripts/python.exe' if os.name=='nt' else 'bin/python')
    if not executable.exists():
        print('Preparando o ambiente Python. Isso é feito uma única vez...',flush=True)
        venv.EnvBuilder(with_pip=True).create(environment)
    digest=hashlib.sha256((ROOT/'requirements.txt').read_bytes()).hexdigest()
    marker=environment/'.foco_requirements'
    if not marker.exists() or marker.read_text()!=digest:
        print('Instalando as dependências. A primeira instalação precisa de internet...',flush=True)
        subprocess.run([str(executable),'-m','pip','install','-r',str(ROOT/'requirements.txt')],check=True)
        marker.write_text(digest)
    port=int(os.environ.get('PORT','8000'))
    url=f'http://127.0.0.1:{port}'
    env=dict(os.environ,FOCO_HOST='127.0.0.1')
    def open_when_ready():
        for _ in range(45):
            try:
                with urllib.request.urlopen(url+'/api/health',timeout=1) as response:
                    if response.status==200:
                        webbrowser.open(url)
                        return
            except Exception:
                time.sleep(1)
    threading.Thread(target=open_when_ready,daemon=True).start()
    print(f'Iniciando Foco Concurso em {url}. Mantenha esta janela aberta. Ctrl+C encerra.',flush=True)
    child=subprocess.Popen([str(executable),str(ROOT/'app.py')],cwd=ROOT,env=env)
    try:
        child.wait()
    except KeyboardInterrupt:
        child.terminate()
        child.wait(timeout=10)
    return child.returncode

if __name__=='__main__':
    try:
        sys.exit(main())
    except subprocess.CalledProcessError:
        raise SystemExit('Não foi possível instalar as dependências. Confira a internet e tente novamente.')
