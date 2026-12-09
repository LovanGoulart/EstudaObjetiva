"""Importa banco JSON validado. Execute com o servidor parado e reinicie depois."""
import argparse
import json
from pathlib import Path
import re
import shutil
import sys
from datetime import datetime

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
from foco.content import validate_questions

def main():
    parser=argparse.ArgumentParser(description='Importar questões já transcritas e revisadas.')
    parser.add_argument('file',type=Path)
    parser.add_argument('--name',required=True,help='Nome do novo conjunto, sem extensão. Exemplo: meu_concurso')
    parser.add_argument('--replace',action='store_true',help='Substituir conjunto existente, criando backup local antes.')
    args=parser.parse_args()
    if not re.fullmatch(r'[a-z0-9_]{3,50}',args.name):
        parser.error('--name deve ter letras minúsculas sem acentos, números ou sublinhado.')
    incoming=json.loads(args.file.read_text(encoding='utf-8'))
    dest=ROOT/'data'/f'questions_{args.name}.json'
    if dest.exists() and not args.replace:
        parser.error('Esse conjunto já existe. Use outro nome ou --replace para substituí-lo com backup.')
    combined=list(incoming)
    for path in (ROOT/'data').glob('questions_*.json'):
        if path!=dest:
            combined.extend(json.loads(path.read_text(encoding='utf-8')))
    errors=validate_questions(combined)
    if errors:
        parser.error('\n'.join(errors))
    if dest.exists():
        backup=ROOT/'backups'/f'{dest.stem}_{datetime.now().strftime("%Y%m%d_%H%M%S")}.json'
        backup.parent.mkdir(parents=True,exist_ok=True)
        shutil.copy2(dest,backup)
        print('Cópia anterior preservada em',backup)
    temp=dest.with_suffix('.tmp')
    temp.write_text(json.dumps(incoming,ensure_ascii=False,indent=2),encoding='utf-8')
    temp.replace(dest)
    print(f'{len(incoming)} questões importadas. Reinicie o servidor para atualizar o catálogo.')

if __name__=='__main__':
    main()
