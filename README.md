# Questões de concurso — Novo Cabrais

Sistema web responsivo para estudo do cargo de Técnico em Informática. Interface em português, PWA instalável, funcionamento offline depois do primeiro acesso e banco SQLite com as 500 questões do material anterior. A correção, os textos de apoio, as imagens, o histórico de tentativas, os filtros e o ranking dos assuntos foram preservados.

## Estrutura

- `app.py`: servidor Python WSGI, rotas e API.
- `database.py`: criação e leitura do banco SQLite.
- `data/estudos.sqlite3`: banco inicial com 500 questões e metadados; sem progresso de usuários.
- `data/questoes.json`: fonte de dados para recriar um banco novo.
- `templates/index.html`: interface.
- `static/css/style.css`: estilos e ajuste à altura disponível.
- `static/js/app.js`: questões, filtros, correção e desempenho.
- `static/js/sync.js`: progresso local e sincronização anônima com SQLite.
- `static/js/highlight.js`: marca-texto por gesto, com armazenamento no progresso.
- `static/js/pwa.js`: convite flutuante para instalar ou abrir o aplicativo.
- `static/figuras/`, `static/icons/`: imagens e ícones.
- `manifest.webmanifest`, `sw.js`: manifesto e service worker.
- `wsgi.py`: entrada WSGI.

## Executar no computador

Requer Python 3.10 ou superior; não há dependências externas para instalar.

```bash
python app.py
```

Abra `http://127.0.0.1:8000`. Para testar no celular, publique com HTTPS. Abrir o HTML diretamente não é suficiente para usar a API.

## Publicar no PythonAnywhere

1. Envie a pasta do projeto (ou o ZIP e descompacte) para `/home/SEU_USUARIO/Concurso_Novo_Cabrais_Python`.
2. Em **Web**, crie um web app por **Manual configuration** e selecione uma versão Python 3.10 ou superior. Se já possuir um web app, utilize a configuração existente somente se quiser substituí-lo.
3. Abra o arquivo WSGI indicado na aba Web. Substitua seu conteúdo pelo exemplo abaixo, trocando `SEU_USUARIO`:

```python
import sys

path = '/home/SEU_USUARIO/Concurso_Novo_Cabrais_Python'
if path not in sys.path:
    sys.path.insert(0, path)

from app import application
```

4. Em **Static files**, opcionalmente associe `/static/` a `/home/SEU_USUARIO/Concurso_Novo_Cabrais_Python/static/`. Não exponha a pasta `data/` nem a raiz inteira do projeto como arquivos estáticos.
5. Ative **Force HTTPS**, caso disponível na aba Web, e pressione **Reload**.
6. Acesse `https://SEU_USUARIO.pythonanywhere.com/`.

O banco SQLite é aberto a partir do caminho absoluto da pasta do projeto e criado automaticamente caso esteja ausente. A pasta `data/` precisa permitir gravação pelo processo web. É possível configurar um caminho alternativo pela variável de ambiente `CONCURSO_DB`, antes da importação de `app` no WSGI.

**Não substitua o arquivo SQLite de produção por um banco vazio nas atualizações**: ele contém o progresso. Faça backup com a API de backup do SQLite, ou pare o serviço antes de copiar o arquivo. O banco inicial pode ser recriado a partir do JSON, mas essa ação não recupera o histórico. Ao atualizar os arquivos estáticos, altere a versão em `sw.js` para renovar o cache offline.

## Uso e instalação

- Selecione a matéria e a questão. Ao marcar uma resposta errada, a explicação aparece em uma janela; as alternativas permanecem na tela.
- A interface tenta encaixar enunciado e alternativas inteiros no espaço disponível, reduzindo margens e usando duas colunas em telas largas quando necessário. Textos de apoio extensos podem ser consultados em uma janela de leitura, e figuras podem ser ampliadas. Em telas muito pequenas ou questões excepcionalmente longas, a leitura completa permanece disponível; não há corte de texto para forçar o encaixe.
- No navegador, o convite oferece instalação quando possível. Em navegadores compatíveis, abre o pedido nativo; nos demais, mostra instruções. Depois de detectar a instalação (ou da confirmação manual do usuário), oferece abertura pelo aplicativo. A captura de links é controlada pelo navegador/sistema operacional e não é garantida. No próprio PWA, o convite não aparece. O convite dispensado não reaparece por 24 horas.
- Toque em **Marca-texto** para ativar. Arraste sobre o texto para a direita para destacar em amarelo e para a esquerda para apagar. No computador, faça o mesmo com o mouse. Toque novamente no botão para voltar a responder. O recurso funciona no enunciado, nas alternativas e nos textos de apoio; figuras são imagens e podem ser ampliadas, mas não recebem marcações de texto. As marcações são salvas no progresso, no banco e no backup.
- Em modo offline após preparação do cache, o banco de questões fica disponível no dispositivo. Respostas são guardadas localmente e sincronizadas quando possível, com identificador aleatório por navegador, sem login. O banco de dados não fornece conta compartilhada entre dispositivos. Para transferir progresso, use Salvar/Restaurar progresso.
- A primeira visita precisa de conexão; navegadores podem limpar os dados e cache locais. Em caso de conflito entre abas, faça backup antes de recarregar.

As 500 questões e respectivas fontes são do material anterior; a legislação municipal deve ser confrontada com o texto vigente.
