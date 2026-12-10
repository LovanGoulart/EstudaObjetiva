# Foco Concurso

Sistema de estudo em **Python, Flask, SQLite, HTML, CSS e JavaScript**, com questões transcritas dos cadernos enviados da banca Objetiva. Não exige assinatura, chave de API, serviço de IA, Node.js ou etapa de compilação para funcionar.

## Versão 1.3 — letras maiores e ajuste de leitura

A interface usa azul-marinho na estrutura, azul nas ações e fundos azuis claros. Questões, revisão, simulados, resultados, ranking, glossário, fontes, preferências e janelas de cadastro/consulta se adaptam à largura disponível. No celular, o ranking se transforma em cartões, os campos têm fontes maiores e os controles oferecem espaço para toque.

Datas completas aparecem em **dd/mm/aaaa**, horários no formato de **24 horas**, com fuso **America/Sao_Paulo**, e números no padrão brasileiro, como **1.234,56** e **87,5%**. Essa apresentação independe do idioma configurado no navegador. Os formatos estruturados da API e dos arquivos de exportação continuam próprios para processamento por software.

### Ajustar o tamanho do texto

O sistema abre com letras maiores em enunciados, alternativas, explicações, menus e formulários. A leitura principal ganhou mais espaço entre as linhas, e os textos de apoio usam maior contraste.

No alto da página, use **A−** e **A+** para escolher entre **Confortável**, **Grande** e **Extra grande**. O tamanho Confortável já é ampliado em relação às versões anteriores. A preferência é aplicada às telas do sistema e lembrada neste navegador ou instalação do aplicativo, quando o armazenamento está disponível. Alterar o tamanho não recarrega a página, não desmarca alternativas e não envia respostas.

Com o tamanho padrão de fonte do navegador, os enunciados e alternativas usam **20 px**, **22,5 px** ou **25 px**, respectivamente. Os textos de apoio, menus e campos também aumentam. Em telas estreitas, os atalhos do rodapé se distribuem em mais de uma linha para manter os nomes inteiros.

Os controles do navegador para zoom continuam disponíveis. Em aparelhos ou navegadores diferentes, escolha novamente o tamanho que preferir.

### Instalar no celular ou computador

O Foco Concurso é um **PWA**: pode ser instalado pelo navegador e aberto pelo seu próprio ícone. A instalação é opcional. Use **Instalar aplicativo** no menu ou no convite da página.

- **Android:** toque em **Instalar aplicativo** e confirme a opção oferecida pelo navegador. Se o botão abrir instruções, siga o menu do navegador para instalar ou adicionar à tela inicial.
- **iPhone/iPad:** abra o endereço no Safari, toque em **Compartilhar → Adicionar à Tela de Início → Adicionar**. Quando houver a opção **Abrir como App da Web**, mantenha-a ativada.
- **Computador:** use o botão do sistema ou a opção de instalação disponível no navegador.

Quando há confirmação ou uma lembrança de instalação anterior, a página oferece **Abrir aplicativo**. A abertura usa o recurso disponível no navegador ou tenta trazer à frente uma janela do app que já esteja aberta. Quando o sistema do aparelho não permite essa ação, aparecem instruções para abrir pelo ícone. Uma lembrança de instalação pode ser corrigida pela opção **Não está mais instalado**. Dentro do aplicativo, os convites de instalação ficam ocultos.

**Para instalar no celular, acesse o endereço HTTPS do site.** O endereço HTTP do computador na rede local pode servir para testar a página, mas normalmente não permite a instalação completa. No computador de desenvolvimento, `localhost`/`127.0.0.1` são exceções aceitas pelos navegadores compatíveis.

Os estudos e o histórico continuam ligados à sua conta no servidor. No primeiro acesso pelo ícone, especialmente no iPhone, pode ser necessário entrar na conta novamente. Sem conexão com o servidor, o app mostra uma página com orientação para reconectar; esta versão não envia nem guarda respostas para sincronização posterior. Atualizações do aplicativo não recarregam um simulado automaticamente.

Detalhes de instalação, abertura, publicação e funcionamento estão em `docs/pwa.md`.

### Atualizar uma instalação anterior

Encerre o programa local, extraia o pacote atualizado e substitua os arquivos do projeto, **preservando a pasta `instance/`**, que contém suas contas e seu histórico. Essa pasta não é incluída no ZIP. Abra novamente o iniciador. No PythonAnywhere, envie os arquivos atualizados e clique em **Reload** na aba Web. Os endereços dos estilos e scripts incluem a versão para carregar o novo visual.

## Comece no Windows

1. Instale **Python 3.10 ou superior** em [python.org](https://www.python.org/downloads/). Marque a opção **Add Python to PATH**.
2. Extraia o ZIP inteiro para uma pasta; não execute o programa dentro do ZIP.
3. Abra **INICIAR_WINDOWS.bat**. Na primeira vez, ele instala as dependências em um ambiente isolado. Essa instalação precisa de internet.
4. O navegador abrirá em **http://127.0.0.1:8000**. Clique em **Criar minha conta** para começar. Não há conta ou senha padrão.

Mantenha a janela do programa aberta enquanto estuda. Para encerrar, pressione **Ctrl+C** nessa janela. O progresso permanece salvo e estará disponível quando você abrir o sistema novamente.

No Linux ou macOS, execute `sh INICIAR_LINUX_MAC.sh`. No Linux, o pacote de criação de ambientes virtuais do Python pode precisar ser instalado pelo gerenciador do sistema.

### Instalação manual

No terminal, dentro da pasta do projeto:

```bash
python -m venv .venv
```

Windows:

```bat
.venv\Scripts\python -m pip install -r requirements.txt
.venv\Scripts\python app.py
```

Linux/macOS:

```bash
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python app.py
```

Abra **http://127.0.0.1:8000**. A aplicação usa Waitress como servidor WSGI e inicia sem modo de depuração.

## O que está incluído

- **313 questões escritas**, provenientes dos nove concursos presentes nos cadernos fornecidos.
- **302 questões aptas ao treino** e **11 reservadas para análise editorial**, sem pontuar.
- Questões de Português, Matemática, Conhecimentos gerais e Conhecimentos específicos.
- Alternativas selecionáveis e botão **Responder**, com correção imediata no servidor.
- Explicação do raciocínio, comentário sobre a alternativa marcada, análise das demais opções e dica de prova.
- Textos de apoio completos nas questões que dependem deles. Tabelas, diagramas e ícones necessários foram transcritos em texto e identificados como adaptações de apresentação.
- Filtros por matéria, concurso, assunto, palavra-chave, questões inéditas, erros e favoritas.
- **Caderno de erros** que mostra questões cuja última tentativa foi incorreta.
- **Revisão programada**: erros voltam em 1 dia; acertos usam intervalos de 3, 7, 14 e 30 dias, conforme o histórico.
- **Simulados** com seleção de questões, cronômetro, gravação das escolhas, retomada e correção ao finalizar.
- Painel com acertos, erros, aproveitamento, sequência de dias, meta diária e evolução por matéria e assunto.
- **Ranking real e opcional**, com regras visíveis, sem participantes inventados.
- Glossário com **452 conceitos pesquisáveis**, incluindo definições, exemplos, siglas e dicas.
- Exportação do próprio progresso em JSON e backup completo do banco pelo terminal.
- Interface para celular e computador, navegação por teclado, rótulos e mensagens acessíveis.
- Aplicativo PWA instalável, convite opcional, orientação para iPhone e atalho para abrir uma instalação existente conforme os recursos do navegador.

## Primeiro uso sugerido

1. Crie sua conta e defina uma meta diária que consiga cumprir.
2. Em **Questões**, escolha uma matéria e use **Não respondidas** para conhecer seu nível inicial.
3. Marque uma alternativa e confirme. Leia a explicação mesmo quando acertar por dúvida.
4. Consulte as palavras do painel **Estude o conceito** ou pesquise diretamente no **Glossário**.
5. Volte à **Revisão** para trabalhar seus erros. Favoritar uma questão facilita encontrá-la depois.
6. Use **Simulados** para praticar o controle de tempo. A correção só aparece após finalizar.
7. Veja o **Desempenho** para escolher os assuntos da próxima sessão. Os percentuais refletem suas respostas registradas, e não uma previsão de classificação em concurso.

## Como os números são calculados

| Indicador | Regra |
|---|---|
| Tentativas | Respostas efetivamente enviadas e registradas; clicar em uma opção sem confirmar não conta. |
| Aproveitamento | Acertos divididos pelo total de tentativas pontuáveis, multiplicado por 100. |
| Questões distintas | Quantidade de perguntas diferentes que a conta respondeu. |
| Meta diária | Questões diferentes respondidas no dia, no fuso de São Paulo. Repetir a mesma no mesmo dia não aumenta a meta. |
| Sequência de estudo | Dias consecutivos com respostas, considerando a atividade de hoje ou de ontem. |
| Ranking | 10 pontos por acerto na **primeira tentativa** de cada questão. |
| Repetições | Atualizam aprendizado, revisão e aproveitamento; não acrescentam pontos ao ranking. |
| Erros | Na revisão, usa-se a última resposta de cada questão; no painel geral, contam-se todas as tentativas incorretas. |
| Simulado | Aproveitamento = acertos / total de questões do simulado. Questões em branco também compõem esse total. |
| Questões em revisão | Visíveis quando o filtro correspondente é ativado, com análise editorial; não recebem respostas pontuadas. |

O ranking inclui apenas as contas que optarem por participar, com nome escolhido, pontos, percentual e quantidade de questões. Todas usam a mesma regra. Desempate: maior percentual de acertos iniciais, quantidade de questões distintas e ordem de cadastro. Ele compara usuários desta instalação, sem conexão com rankings de outras plataformas.

## Banco de questões e qualidade do conteúdo

| Matéria | Quantidade |
|---|---:|
| Português | 85 |
| Matemática | 69 |
| Conhecimentos gerais | 37 |
| Conhecimentos específicos | 122 |
| **Total** | **313** |

Os cadernos fornecidos contêm recortes por matéria de nove concursos. O banco inclui as questões desses cadernos; não presume que correspondam à íntegra de todas as provas originais.

O gabarito definitivo separado de Candiota foi associado às 27 questões de Candiota presentes no material. Nas demais, preservou-se a classificação como gabarito definitivo ou preliminar fornecida nos cadernos. Todas as 313 respostas foram comparadas programaticamente com as páginas de gabarito, sem divergências de letras.

Os comentários são **explicações editoriais independentes**, não comentários oficiais da banca. A equivalência de letras não equivale a uma certificação externa de todas as explicações. As inconsistências relevantes identificadas estão descritas em cada questão e nos relatórios em `docs/`; elas não foram ocultadas alterando o gabarito.

Os enunciados são texto pesquisável e selecionável. Não foram usadas fotografias de perguntas. Na conversão de figuras, a descrição textual procura preservar as informações necessárias; isso pode mudar a experiência visual em comparação com o original. A origem e a página acompanham cada questão.

**Material adicional localizado:** prova de Técnico em Informática de Rio Negro/PR, aplicada em 09/03/2025, com 40 questões. Os links para prova e gabaritos estão em **Fontes e critérios**. Essa prova foi registrada como recurso externo para consulta e não foi somada às 313 questões transcritas.

## Usar no celular

A interface se adapta à largura da tela. Para acessar do celular, o servidor Python precisa estar acessível a ele. Quando hospedado no PythonAnywhere, basta abrir o endereço HTTPS da aplicação no navegador do celular.

Para testar somente na sua rede doméstica, use a mesma rede Wi-Fi e configure `FOCO_HOST=0.0.0.0` antes de executar `python app.py`. Então abra no celular `http://IP_DO_COMPUTADOR:8000`. Esse modo requer configuração da rede/firewall e é destinado a uma rede confiável. O endereço `127.0.0.1` no celular aponta para o próprio celular, não para seu computador.

A execução local funciona sem internet depois de instalar as dependências quando usada no próprio computador, pois o conteúdo e o servidor são locais. Os links externos de referência continuam exigindo internet. Não há funcionamento autônomo do app se o servidor Python estiver desligado.

## Hospedar no PythonAnywhere

1. Envie e extraia o projeto, por exemplo em `/home/SEU_USUARIO/foco_concursos`.
2. Em um console Bash, crie o ambiente virtual e instale as dependências:

```bash
cd ~/foco_concursos
python3.10 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
```

Se sua conta oferecer outra versão compatível de Python, use a mesma versão na criação do ambiente e na configuração da aba **Web**.

3. Na aba **Web**, crie uma aplicação **Manual configuration**, escolhendo a versão de Python correspondente. Configure o virtualenv como `/home/SEU_USUARIO/foco_concursos/.venv`.
4. Gere uma chave local de sessão uma única vez, usando o script incluído:

```bash
.venv/bin/python scripts/create_secret.py
```

5. No arquivo WSGI da aba Web, use:

```python
import os
import sys
from pathlib import Path

project = Path('/home/SEU_USUARIO/foco_concursos')
sys.path.insert(0, str(project))
os.environ['FOCO_ENV'] = 'production'
os.environ['SECRET_KEY'] = (project / 'instance' / '.session_secret').read_text().strip()

from app import app as application
```

6. Configure o caminho estático `/static/` para `/home/SEU_USUARIO/foco_concursos/static/`, se desejar que o servidor do PythonAnywhere sirva esses arquivos diretamente. As rotas `/manifest.webmanifest` e `/service-worker.js` devem continuar atendidas pelo Flask; não mapeie `/` inteiro para a pasta estática.
7. Clique em **Reload** e abra o site por **HTTPS**. Crie sua conta pelo navegador.

Não rode `python app.py` para manter o site do PythonAnywhere no ar: o arquivo WSGI é a entrada usada pela hospedagem. A execução com `app.py` é para uso local ou servidores que usam Waitress.

Referência de configuração: [documentação oficial do PythonAnywhere para Flask](https://help.pythonanywhere.com/pages/Flask/).

## Persistência e backup

Nos comandos de manutenção abaixo, use o ambiente virtual do projeto. Para ativá-lo no Prompt de Comando do Windows, execute `.venv\Scripts\activate.bat`; no Linux/macOS, execute `source .venv/bin/activate`. Depois disso, o comando `python` usará as dependências instaladas para este projeto.

O banco de usuários, respostas, favoritos e simulados fica em `instance/foco.sqlite3`. A chave de sessão fica em `instance/.session_secret`. Esses arquivos são criados na instalação, não vêm com contas de demonstração e não devem ser enviados para repositório público.

Para fazer uma cópia consistente, inclusive com o sistema em uso:

```bash
python -m flask --app app backup backups/meu-backup.sqlite3
```

O comando usa a API de backup do SQLite e não sobrescreve um arquivo existente. Para restaurar: pare o servidor, preserve o banco atual, coloque a cópia desejada no caminho configurado para o banco e reinicie. A chave de sessão pode ser preservada separadamente; se for trocada, as contas permanecem, mas os usuários precisarão entrar de novo.

A exportação em **Preferências → Exportar meu progresso** gera um arquivo legível com o histórico da conta. Ela serve para consulta e portabilidade dos dados; esta versão não possui importação automática desse arquivo de progresso. Para restaurar toda a instalação, utilize o backup SQLite.

Para redefinir a senha de uma conta pela administração local:

```bash
python -m flask --app app reset-password NOME_DE_USUARIO
```

A nova senha é solicitada sem ser exibida na tela. Não existe recuperação por e-mail nesta versão.

## Acrescentar questões

Os arquivos `data/questions_*.json` contêm o banco de questões com identificador estável, alternativas, gabarito, fonte e explicações. O arquivo `docs/formato_conteudo.md` descreve o formato. Não troque o significado de um identificador já usado, pois o histórico se liga a ele.

Com o servidor parado, importe um conjunto já transcrito e revisado:

```bash
python scripts/import_questions.py /caminho/novas_questoes.json --name novo_concurso
```

O importador valida o esquema, duplicidade de identificadores e coerência básica de alternativas e gabarito. Ele **não avalia a verdade do conteúdo** nem transcreve PDFs automaticamente. Para atualizar um conjunto existente, acrescente `--replace`; o arquivo anterior será preservado em `backups/`.

Reinicie o servidor depois de editar ou importar conteúdo. Questões removidas do catálogo são arquivadas no banco para manter rastreabilidade; tentativas antigas continuam no export, e os indicadores pontuados consideram apenas as questões atualmente ativas.

Os arquivos `data/glossary_*.json` permitem ampliar o glossário. A busca ignora acentos e considera termos, definições e sinônimos cadastrados.

## Estrutura

```text
app.py                    Entrada para execução local e Flask CLI
wsgi.py                   Entrada WSGI
foco/                     API, autenticação, conteúdo e banco
templates/index.html      Estrutura da interface
static/css/style.css      Estilos responsivos
static/js/app.js           Navegação e interações
data/                     Questões, comentários, glossário e referências
scripts/                  Instalação e manutenção
tests/                    Testes de comportamento e integridade
docs/                     Relatórios e detalhes de uso
instance/                 Dados locais, criados ao iniciar
```

## Validação e limites operacionais

O projeto inclui testes de correção, tentativas repetidas, concorrência na primeira resposta, autenticação, CSRF, separação entre contas, ranking, revisão, exportação, simulados, expiração e integridade do banco de questões.

Na atualização 1.3, **258 verificações de interface passaram**, incluindo **118 cenários de layout**. Foram conferidos os três tamanhos nas nove telas, a persistência e a sincronização da preferência entre abas, o funcionamento com armazenamento bloqueado, a preservação de questões e simulados e o carregamento dos novos recursos pelo PWA. Nenhum erro de JavaScript foi observado na execução final.

Na versão 1.2, a suíte completa passou em **19 testes de backend**. A integração do PWA teve **81 verificações**, incluindo **42 cenários de layout**, e o ciclo de atualização passou em outras cinco verificações. O Chromium reconheceu o manifesto sem erros de instalabilidade. Foram conferidos cancelamento, instruções para iPhone, identificação de instalação, preservação do simulado, cache público, reconexão e tratamento da recusa de abertura pelo navegador. A instalação física em Android/iPhone depende da publicação em HTTPS e deve ser conferida nos aparelhos utilizados.

Na atualização 1.1, também foram verificados **87 cenários de layout, com 227 verificações sem falhas**, em larguras de **320 a 1.920 pixels**. A apresentação brasileira foi conferida com o navegador configurado em inglês e outro fuso. O relatório completo está em `docs/validacao.md`.

Para executá-los:

```bash
python -m pip install -r requirements-dev.txt
python -m pytest
```

As senhas são armazenadas com hash scrypt. A sessão usa cookie HttpOnly e SameSite; em produção, também Secure. Mutações exigem token CSRF, as consultas usam parâmetros e os textos são escapados na interface. O cliente não recebe a resposta correta no carregamento de uma questão de treino inédita. O login tem limitação de tentativas por origem de conexão.

O banco SQLite atende ao uso pessoal e a grupos pequenos sem configurar um servidor de banco separado. Uma operação pública de grande porte requer medir carga real, planejar banco apropriado, monitoramento, backups externos e administração de usuários. Não foi realizado teste de carga para milhares de acessos nem publicação em uma conta de hospedagem nesta entrega.

Referências técnicas: [Flask: banco de dados](https://flask.palletsprojects.com/en/stable/tutorial/database/), [fábrica de aplicações](https://flask.palletsprojects.com/en/stable/patterns/appfactories/), [testes](https://flask.palletsprojects.com/en/stable/testing/) e [segurança](https://flask.palletsprojects.com/en/stable/web-security/).
