# Apiada 3.1 — Microinterações

Referências fornecidas pelo usuário: Bencho Like, Eye tracker, Action node e Search (licença indicada: MIT, https://bencho.dev/licence). Implementações adaptadas em `public/interactions.js`, `public/social.js` e `public/style.css` à arquitetura HTML/CSS/JavaScript nativa do projeto. Não foi adicionada uma segunda camada React nem framer-motion. Os efeitos são adaptações próprias, não cópias integrais dos componentes TSX.

- Like: animação de disco/anel, partículas em sete direções, coração e rolagem dos dígitos alterados. Só inicia depois de confirmação da API real; erros não simulam curtidas.
- EyeTracker: uma mola compartilhada governa os dois olhos, que seguem o mouse, estreitam na direção do olhar e retornam ao centro. Pisca em CSS. Touch não acompanha o dedo, e a preferência de redução de movimento desativa os efeitos.
- ActionNode: menu de ações sai do canto do próprio card; copiar e compartilhar. Acessível por teclado e toque. Curtir, salvar e estrelas permanecem visíveis.
- Search: um único pill se expande ao redor da lupa; Escape limpa a busca e fecha. O filtro existente continua fazendo a consulta.
- Feed: masonry com colunas CSS, cards de altura variável, sem virtualização. Mantém filtros, paginação e coleções.
- O modo claro usa off-white, amarelo manteiga e marrom; modo escuro preserva walnut.

## Perfil
Nome, usuário (único, normalizado em minúsculas), idade declarada 13–120 e cidade/estado opcional. Não coleta rua/número/CEP. O perfil é privado: o backend valida a sessão e usa o UUID verificado; as funções SQL não são concedidas a anon/authenticated. No cadastro, Supabase Auth recebe os dados como metadata do próprio usuário e o trigger guarda uma cópia na tabela privada. Não use metadata para autorização. Usuários existentes podem completar ou atualizar o perfil no painel. A idade é autodeclarada, não verificada; antes do lançamento público, revise a política de idade, tratamento de dados de menores e privacidade.

A migração de perfis já está aplicada no banco conectado. Não execute novamente. Nenhuma configuração do Vercel foi alterada.
