# Meia-Noite

[Abre a festa de 31 de dezembro de 2026](https://z3rgtv.github.io/pda2026/) no telemóvel ou no computador. Também podes usar o [código QR](public/festa-qr.png).

## Como participar

1. Toca em **Continuar com a Google**. A lista começa vazia e só mostra artigos adicionados pelo grupo.
2. Usa **Adicionar artigo** ou **+**. As sugestões variam conforme a categoria selecionada e o texto que escreves. Só entram na lista quando confirmas com **Adicionar**. Usa **+ Quantidade** para indicar o total. Podes criar uma categoria ao adicionar ou editar um artigo.
3. Marca **Quero** para mostrar interesse. Se ninguém se oferecer para levar o artigo, este aparece em **A comprar**.
4. Marca **Levo** para assumir o compromisso. O artigo fica em **O que levo**. Podes marcar as duas caixas.
5. Toca no artigo para veres todos os nomes. Nos artigos que adicionaste, toca em **⋯** para **Editar** ou **Eliminar**. Para corrigir uma categoria, escolhe **Editar**, muda a **Categoria** e toca em **Guardar**. As escolhas do grupo mantêm-se.

As três listas estão agrupadas por categoria. Tanto as categorias como os artigos seguem a ordem alfabética portuguesa. No telemóvel, o símbolo junto ao artigo indica a categoria. Toca nele para ver a categoria e os nomes. A lupa abre a pesquisa e o menu **☰** dá acesso ao tema, à conta e à partilha. Abre **Filtros** para escolher a categoria, o estado ou **Só o que quero**. Podes combinar os filtros com a pesquisa.

Um artigo comprado fica assinalado para todos. A marca de arrumado é individual. Copiar ou imprimir uma lista respeita os filtros ativos. As quantidades são informativas. Uma oferta cobre o artigo inteiro.

## Acesso e dados

Qualquer pessoa com uma conta Google pode participar e ver nomes, interesses, artigos, responsáveis e compras. Usa o botão de conta para alterar o nome apresentado ou sair. A aplicação não guarda os endereços de email nem as fotos de perfil. Não coloques dados confidenciais na lista.

O serviço valida a identificação da Google e cria uma sessão da festa válida durante sete dias a partir da entrada. O navegador guarda apenas o código dessa sessão em `localStorage`. Podes fechar e reabrir o site no mesmo navegador e perfil. Noutro navegador, em modo privado ou se apagares os dados do site, pode ser preciso voltar a entrar.

Para sair, toca em **☰ → Terminar sessão** ou **A minha conta → Sair**. A sessão termina em todos os separadores desse navegador. A tua conta Google e os outros dispositivos continuam ligados. O tema é guardado neste dispositivo. Para adicionar um atalho, usa **Adicionar ao ecrã principal** no menu do navegador.

## Desenvolvimento

É necessário Node.js 24. Usa `npm ci`, `npm test` e `npm run dev`. Depois de `npm run build`, usa `node tests/mobile.mjs` com o Chrome instalado para testar o ecrã compacto e a sincronização sem WebSocket com dados simulados. O teste `node tests/session.mjs` simula a entrada, o regresso ao site, a saída em vários separadores e a expiração da sessão. Podes testar a interface de entrada e as sugestões localmente. O login e a API estão configurados para a origem publicada. Para usar outra origem, configura o cliente Google, a origem CORS da função e a ligação usada no botão de partilha e no QR.

- `src/` contém o cliente React, as regras de apresentação, os temas e a interação com a API. O Supabase Realtime avisa os separadores abertos quando há alterações. O aviso contém apenas um sinal constante, sem dados da festa. Cada separador consulta a lista com a sessão do participante ao receber um aviso e ao voltar ao primeiro plano. Enquanto a ligação em tempo real estiver indisponível, a lista é consultada a cada três segundos.
- `supabase/migrations/` contém a criação do esquema e a remoção das sugestões iniciais sem escolhas. A base de produção já foi inicializada. Não reapliques o ficheiro sobre a base existente.
- `supabase/functions/festa/index.ts` valida a identidade com as chaves públicas Google. A função usa as credenciais de servidor fornecidas pelo ambiente Supabase. Os clientes não têm acesso direto às tabelas privadas. A única tabela publicada para notificações é `public.party_signal`. As únicas operações expostas pela função usam a identidade verificada da sessão.
- A função e a base de dados são geridas separadamente da publicação do site. A ação do GitHub testa e publica a pasta `dist` no GitHub Pages após cada alteração à rama `main`.

As licenças de bibliotecas, fontes e ilustrações de artigos estão em [THIRD_PARTY_NOTICES.txt](public/THIRD_PARTY_NOTICES.txt).
