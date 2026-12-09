"""Gera chave privada de sessão uma vez, sem imprimi-la na tela."""
import os
from pathlib import Path
import secrets

root=Path(__file__).resolve().parents[1]
directory=root/'instance'
directory.mkdir(parents=True,exist_ok=True)
path=directory/'.session_secret'
try:
    fd=os.open(path,os.O_CREAT|os.O_EXCL|os.O_WRONLY,0o600)
except FileExistsError:
    print('A chave já existe e foi preservada.')
else:
    with os.fdopen(fd,'w',encoding='utf-8') as stream:
        stream.write(secrets.token_hex(32))
    print('Chave criada com acesso restrito. O valor não foi exibido.')
