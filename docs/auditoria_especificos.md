# Auditoria editorial — Conhecimentos específicos

Data de preparação: 09/12/2026. Arquivo de entrada: `conhecimentos_especificos(1).pdf`, 27 páginas. Gabarito adicional: `gabarito_definitivo.pdf`, página 5, cargo Técnico em Informática de Candiota.

## Resultado

Foram transcritas **122 questões**, preservando o concurso e a numeração original: Candiota (10), FEAS Curitiba (40), Guaraniaçu (10), Santa Leopoldina (10), Dezesseis de Novembro (10), Portão (16), Sentinela do Sul (16) e Tapes (10). O caderno específico não contém questões de Mato Rico.

- 115 questões habilitadas para treino pontuado.
- 7 questões em revisão, disponíveis para consulta, sem pontuação.
- Todas as 122 possuem explicação editorial específica, comentários de alternativas e dica de estudo.
- Gabaritos de FEAS Curitiba, Dezesseis de Novembro e Tapes permanecem identificados como **preliminares**, conforme o material recebido. Não foram renomeados como definitivos.
- Candiota recebeu o gabarito definitivo correto do cargo na página 5 do arquivo adicional.
- O ano das provas não foi inferido: permanece nulo quando não informado pelo caderno.
- Os comentários são material de estudo produzido para a aplicação; não são justificativas oficiais da banca.

## Questões separadas da pontuação

| Concurso / questão | Gabarito preservado | Motivo |
| --- | --- | --- |
| Candiota 28 | C | UDP é comum no DNS, mas TCP também responde ao enunciado sem restrição. A RFC 7766 confirma suporte a TCP. |
| FEAS Curitiba 24 | C | O recorte do PDF mostra A, B e C, mas não contém a alternativa D. O contexto visual foi transcrito, sem inventar a opção ausente. |
| Santa Leopoldina 35 | C | A documentação oficial do Git declara `git stage` sinônimo de `git add`. A e C atendem à questão. |
| Portão 38 | A | A alternativa expressa garantia absoluta de compatibilidade entre software de 32 bits e sistemas de 64 bits; há exceções técnicas. |
| Portão 40 | D | Hotspots não precisam ser gratuitos. A definição do gabarito é indevidamente restrita. |
| Sentinela do Sul 25 | A | Reproduz redação penal anterior à Lei 14.155/2021. Mantida como questão histórica, sem ensinar a pena antiga como atual. |
| Sentinela do Sul 31 | D | Comportamento histórico do Internet Explorer 11 em versões do Windows 10; depende da versão e não representa instalação atual em geral. |

Esses itens não foram declarados oficialmente anulados: o estado `review` representa a decisão editorial de não atribuir pontuação enquanto a questão exige ressalva ou está incompleta.

## Figuras convertidas em texto

As páginas 4, 7, 12, 13, 16, 18, 20 e 23 foram renderizadas e conferidas visualmente. Nenhuma fotografia da questão é usada na interface.

| Questão | Conversão |
| --- | --- |
| FEAS 24 | Valores da planilha e célula A3 selecionada. |
| FEAS 39 | Símbolos da base 12: 0 a 9, K e V. |
| Guaraniaçu 40 | Fluxo de alertas de usuários, dispositivos e correio para solução X e geração de incidente. |
| Santa Leopoldina 37 | Descrição física dos módulos com chips e contatos, sem nomear antecipadamente a resposta. |
| Dezesseis de Novembro 32 | Descrição dos quatro componentes numerados. |
| Portão 24 | Alternativas de layouts de PowerPoint convertidas em descrições das caixas. |
| Portão 35 | Sequência João → cifragem com Chave 1 → envio → Maria → decifragem com Chave 2. |
| Sentinela do Sul 33 | Descrição do globo com indicador de impedimento na barra de tarefas. |

Essas adaptações estão indicadas no campo `review_note` e registradas em `textual_adaptation`. A pergunta e as opções escritas foram preservadas, exceto quando a alternativa original era exclusivamente visual; nesse caso, ela foi descrita em texto. Uma descrição de figura pode mudar o grau de dificuldade em relação à identificação visual original.

## Ressalvas pedagógicas relevantes

Há notas pontuais em questões ativas para evitar generalizações da prova: switch encaminha quadros e pode propagar broadcasts; macros legítimas não são vírus; IP identifica interfaces em contexto de rede; assinaturas digitais detectam mudanças sem impedir fisicamente a edição; hash pode ter colisões; IMAP pode manter cópias locais; `ipconfig /all` exibe mais detalhes; `Ctrl + Espaço` limpa formatação de caracteres; imagens de containers permanecem imutáveis; construtores inicializam instâncias.

## Glossário

O arquivo `glossary_informatica.json` contém **286 entradas**, incluindo termos de redes, segurança, hardware, sistemas, programação, POO, banco de dados, Office, nuvem, legislação e trabalho. Todos os 245 termos referenciados pelas questões específicas têm uma entrada ou alias. Também foram incluídos os termos de informática solicitados pelo responsável pelas questões gerais.

Os termos de legislação e os pontos técnicos controversos incluem referências primárias. Definições e exemplos são editoriais e resumidos para estudo. O glossário é extensível; não pretende esgotar todas as nomenclaturas existentes na informática.

## Fontes primárias de conferência

- Legislação: textos oficiais do Planalto, com leis 9.609/1998, 12.965/2014, 13.709/2018, 12.527/2011, 8.429/1992, 13.460/2017 e Código Penal.
- NR 17 e NR 32: documentos governamentais.
- Git: https://git-scm.com/docs/git-stage
- DNS: https://www.rfc-editor.org/rfc/rfc7766.html
- IPsec: https://www.rfc-editor.org/rfc/rfc4301.html
- Java/POO: tutoriais oficiais Oracle, com páginas específicas de classes, objetos, herança, polimorfismo e classes abstratas.
- HTML: padrão WHATWG, especialmente o elemento `rp`.
- Docker: documentação oficial sobre imagens e containers.
- SQL: documentação PostgreSQL para comparação e BETWEEN.
- Windows: documentação Microsoft de `ipconfig`, WOW64, ciclo de vida do Internet Explorer e Defender XDR.

## Preparação e manutenção

A preparação combinou extração por colunas, identificação da numeração, associação de gabaritos e revisão editorial. Figuras relevantes foram renderizadas e lidas antes da conversão em texto. A aplicação utiliza os JSON prontos e não depende de bibliotecas de PDF para funcionar. A manutenção do banco deve preservar os identificadores, o vínculo com a fonte, o gabarito original e a distinção entre resposta oficial e comentário editorial.

Verificações executadas: 122 IDs únicos; contagens por concurso iguais à capa; toda resposta presente no conjunto de alternativas; todas as questões ativas com pelo menos quatro opções não vazias; explicações específicas com no mínimo 178 caracteres; 286 termos sem duplicação de nome; todos os termos relacionados às questões específicos cobertos no glossário.
