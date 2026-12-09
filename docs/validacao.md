# Relatório de validação da entrega

Data: 09/12/2026.

## Conteúdo

- 313 questões de 9 concursos, conforme os quatro cadernos enviados.
- 313 letras de gabarito comparadas com os PDFs: nenhuma divergência de associação.
- Gabarito definitivo de Candiota associado à seção do cargo Técnico em Informática, página 5.
- 302 questões ativas e 11 em revisão editorial. Revisão não é apresentada como anulação oficial.
- 452 verbetes únicos carregados no glossário, todos com definição, exemplo e dica.
- Vínculos das questões com os termos do glossário cobertos por termo ou alias.
- Figuras e tabelas necessárias convertidas em texto após inspeção visual.
- Segunda leitura independente de 10 questões técnicas sobre SQL, programação orientada a objetos, DNS e redes, além de quatro figuras: nenhum erro significativo encontrado.

O confronto de letras confirma a associação com os gabaritos fornecidos. Não deve ser interpretado como uma certificação independente de todas as afirmações dos textos originais ou dos comentários editoriais.

## Backend

Na entrega inicial, 16 testes automatizados passaram no ambiente Python 3.12:

1. Leitura pública sem revelar correção e bloqueio de resposta anônima.
2. Hash de senha e atributos de sessão.
3. Recusa de mutações sem CSRF e de origem estrangeira.
4. Correção imediata, idempotência e conflito de reutilização de tentativa.
5. Erro, revisão e regra da primeira tentativa no ranking.
6. Repetição de acertos sem novos pontos.
7. Separação de favoritos, respostas e exportação entre contas.
8. Filtros com acentos e entrada semelhante a SQL sem execução.
9. Exclusão de questões em revisão da pontuação.
10. Preferências, participação opcional no ranking e exportação.
11. Próxima data de revisão e progressão do intervalo.
12. Simulado sem correção antecipada e finalização repetível sem duplicação.
13. Limpeza de alternativa e proteção de simulado de outra conta.
14. Expiração com rejeição de escolhas novas.
15. Duas respostas concorrentes com apenas um crédito inicial.
16. Integridade básica dos 313 registros do conteúdo.

## Interface

Fluxos principais exercitados em navegador Chromium: visão geral, leitura pública, cadastro, envio de alternativa incorreta e explicação, favorito, revisão de erro, desempenho, ranking, glossário, fontes, preferências, simulado, limpeza de escolha, recarregamento, retomada e finalização.

Na entrega inicial, as telas foram capturadas e inspecionadas em larguras de 390 e 1.440 pixels. Foi corrigido um transbordamento horizontal causado por dimensionamento de grade/gráfico na versão móvel. O JavaScript passou na análise sintática com Node.js e os fluxos testados não registraram erros de página ou console.

## Atualização 1.1: azul, responsividade e apresentação brasileira

A atualização foi verificada em Chromium com idioma do navegador `en-US` e fuso `America/New_York`, para conferir que a apresentação brasileira não depende das preferências do navegador.

- Nove telas verificadas em oito larguras: **320, 360, 390, 600, 768, 1.024, 1.440 e 1.920 pixels**.
- Telas cobertas: início, questões, revisão, simulados, desempenho, ranking, glossário, fontes e preferências.
- Cenários adicionais: orientação horizontal de 844 × 390 pixels, correção de resposta, consulta ao glossário, simulado em andamento, confirmação de finalização, resultado com comentário aberto, entrada e cadastro.
- **87 cenários de layout e 227 verificações**, sem falhas ou erros de página/console observados.
- Conteúdo e controles sem transbordamento horizontal global nos casos testados; campos móveis com fonte de pelo menos 16 pixels; janelas de consulta e formulários dentro da largura disponível.
- Data completa em `dd/mm/aaaa`, referência de São Paulo e percentual com vírgula decimal conferidos na interface. Um cenário com 1 acerto em 8 respostas exibiu **12,5%**.
- Ações e estados de acerto em azul, ranking em cartões no celular e versão dos arquivos estáticos conferidos. Capturas selecionadas de computador, celular, ranking, paisagem, cadastro e resultado foram inspecionadas visualmente.

Essas verificações usam dimensões simuladas no navegador; não representam testes físicos em todos os modelos de celular ou em todos os navegadores. A atualização preserva o esquema do banco e os identificadores das questões.

## Escopo da validação

Os testes usam contas e bancos temporários, excluídos do pacote de entrega. Não houve publicação na conta de hospedagem do usuário, teste nativo em Windows, certificação formal de acessibilidade ou teste de carga para milhares de pessoas. O iniciador do Windows e o roteiro de PythonAnywhere foram preparados com o projeto; o funcionamento real na hospedagem depende da configuração e dos recursos da conta utilizada.
