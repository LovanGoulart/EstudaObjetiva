# Foco Concurso como aplicativo

Versão **1.4.2**.

Você pode instalar o Foco Concurso para acessá-lo pelo ícone do celular ou computador. A instalação é opcional e depende da sua confirmação. As respostas e o histórico continuam associados à sua conta no servidor. O tema e as marcações de leitura ficam no navegador ou na instalação do aplicativo utilizada. O sistema utiliza uma escala fixa de leitura, sem os antigos controles A−/A+.

## Instalar no Android

1. Abra o endereço do sistema no Chrome ou em outro navegador com suporte à instalação.
2. Toque em **Instalar aplicativo**, quando essa opção estiver disponível no sistema, e confirme a solicitação do navegador.
3. Você também pode abrir o menu do navegador e procurar **Instalar aplicativo** ou **Adicionar à tela inicial**. O nome varia conforme o navegador.
4. Abra o Foco Concurso pelo ícone criado no celular.

## Instalar no iPhone ou iPad

1. Abra o endereço do sistema no **Safari**.
2. Toque em **Compartilhar** e escolha **Adicionar à Tela de Início**.
3. Se aparecer a opção **Abrir como App da Web**, mantenha-a ativada.
4. Confirme em **Adicionar** e abra o Foco Concurso pelo novo ícone.

O aplicativo pode pedir que você entre novamente na conta. Use o mesmo nome de usuário e senha para acessar o progresso salvo no servidor.

## Instalar no computador

No Chrome ou Edge, use o botão de instalação oferecido pelo sistema, quando disponível, ou o ícone de instalação na barra de endereços. Confirme a solicitação do navegador. Depois, abra o Foco Concurso pelo atalho criado ou pelo menu de aplicativos do computador.

## Quando o aplicativo já estiver instalado

Ao acessar pelo navegador, o sistema pode perguntar se você deseja **abrir pelo app**. Você escolhe entre abrir o aplicativo e continuar no navegador. Se o aplicativo já estiver aberto, o sistema tenta trazer sua janela para frente.

A abertura depende dos recursos disponíveis no celular e no navegador. Se você continuar no site, toque no ícone do Foco Concurso na tela inicial ou procure a opção de abrir no aplicativo no menu do navegador. No iPhone e no iPad, o ícone da tela inicial é o caminho para abrir o aplicativo.

Se o convite aparecer depois de você ter desinstalado o aplicativo, use a opção para informar que ele não está instalado. Quando você já estiver usando o Foco Concurso como aplicativo, o convite de instalação e abertura fica oculto.

## Conexão e atualizações

Para entrar na conta, estudar, responder, corrigir questões e salvar o progresso, o dispositivo precisa conseguir acessar o servidor do sistema. Na hospedagem online, isso exige conexão com a internet. Sem acesso ao servidor, o aplicativo oferece uma página de orientação para tentar novamente quando a conexão voltar.

As atualizações são preparadas durante o uso. A página não é recarregada automaticamente no meio do estudo. Para concluir uma atualização pendente, salve sua atividade, feche as janelas e abas do Foco Concurso e abra o aplicativo novamente.

## Administração e hospedagem

### Endereço seguro e PythonAnywhere

Use **HTTPS** no endereço público. O navegador permite service workers e instalação em contextos seguros, incluindo `localhost` e `127.0.0.1` para desenvolvimento. Um endereço de rede local acessado por HTTP, como `http://192.168.x.x:8000`, não oferece as mesmas condições de instalação.

No PythonAnywhere, deixe estas rotas chegarem à aplicação Flask:

- `/service-worker.js`: script do service worker, com escopo para a aplicação.
- `/manifest.webmanifest`: manifesto com identidade estável, URLs da aplicação e ícones.

O mapeamento estático opcional deve usar `/static/`. **Não configure um mapeamento estático para `/`**, pois isso impede que as rotas necessárias sejam atendidas pelo Flask. Depois de enviar a versão 1.4.2, clique em **Reload** na aba **Web**.

Preserve a pasta `instance/` ao atualizar os arquivos. Ela contém o banco de contas e progresso e a chave de sessão. O ZIP de distribuição não inclui dados pessoais de uma instalação.

### Instalação, detecção e abertura

O fluxo usa os recursos disponíveis no navegador:

- `beforeinstallprompt` permite guardar a solicitação de instalação e apresentá-la após o clique do usuário. Cada evento só pode ser usado uma vez.
- `navigator.install()`, quando disponível, permite solicitar instalação ou abertura pela interface de consentimento do navegador. Seu resultado de sucesso não distingue essas duas ações.
- `getInstalledRelatedApps()`, quando suportado e configurado para o próprio manifesto, informa a instalação relacionada.
- `display-mode: standalone` e `navigator.standalone` indicam que a janela atual está rodando como aplicativo.
- O registro local de uma instalação anterior é uma lembrança corrigível pelo usuário. Ele pode permanecer depois da desinstalação e não constitui confirmação atual.
- Quando há uma janela do aplicativo já aberta e identificada, o service worker tenta localizá-la e dar foco. O navegador pode recusar essa ação.

Na ausência de uma API compatível ou de uma janela do aplicativo disponível, o fluxo oferece orientação para usar o ícone ou o menu do navegador. Não existe garantia de abertura direta universal. O `launch_handler` do manifesto orienta como aproveitar uma janela quando o navegador decide lançar o aplicativo.

### Cache, conta e atualização do service worker

O service worker guarda recursos estáticos e a página de orientação offline. **As respostas da API não são armazenadas por ele**; respostas de questões, login, histórico e outras operações continuam dependendo do servidor. Não há fila offline de respostas ou sincronização posterior de tentativas.

Uma nova versão do service worker aguarda o ciclo normal de ativação. A aplicação não usa `skipWaiting()` nem força recarregamento para aplicar a atualização durante uma sessão de estudo.

### Verificação manual na hospedagem

Após publicar em HTTPS, confira em aparelhos reais:

- [ ] Android: instalação confirmada, ícone criado e abertura em janela de aplicativo.
- [ ] iPhone/iPad: adição pelo Safari, ícone e acesso à mesma conta após entrar novamente, se solicitado.
- [ ] Convite de instalação oculto dentro do aplicativo; opção de continuar no navegador respeitada.
- [ ] Convite para abrir o app, foco em janela já aberta quando permitido e orientação alternativa quando a abertura direta não estiver disponível.
- [ ] Desinstalação seguida de acesso ao site: possibilidade de corrigir a lembrança local de instalação.
- [ ] Sem conexão: página de orientação; reconexão seguida de acesso normal ao servidor.
- [ ] Atualização publicada: estudo em andamento preservado e nova versão após fechar e reabrir as janelas.

Essa lista descreve verificações a realizar na instalação hospedada. A existência dos arquivos PWA ou a simulação de eventos em navegador automatizado não comprova a instalação nativa em todos os aparelhos.

## Referências oficiais

- [Chrome — instalação de aplicativos web e melhorias progressivas](https://developer.chrome.com/docs/modern-web-guidance/guides/pwa/install-web-app).
- [Chrome — detecção de aplicativos relacionados instalados](https://developer.chrome.com/docs/capabilities/get-installed-related-apps).
- [Chrome — abertura e navegação em PWAs instaladas](https://developer.chrome.com/docs/capabilities/pwa-navigation-management).
- [WebKit — aplicativos na tela inicial do iOS e iPadOS](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/).
- [web.dev — modos de exibição, instalação e sessões](https://web.dev/learn/pwa/detection).
