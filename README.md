# Apiada 2.1 — Interface editorial

**Atualização visual:** substitua os arquivos mantendo seu `.env.local` e `.git`. `npm.cmd run dev` no PowerShell. O servidor local utiliza caminhos portáveis Windows/Linux. A home funciona sem credenciais para demonstrar a interface, mas não inventa conteúdo: as consultas reais exigem as chaves do Supabase.

**Navegação:** início, explorar, API, termos e privacidade usam o roteador local com View Transition API, fade/blur de 1s e cabeçalho persistente. Conta, contribuição e administração mantêm navegação completa para preservar formulários e CAPTCHA. A animação é opcional em navegadores compatíveis e respeita redução de movimento.

**Ícones:** SVGs locais originais; Morphicons é uma biblioteca de animação, não um catálogo. O registro npm ficou indisponível neste ambiente, por isso o pacote funciona sem ela. Existe um adaptador opcional para `createMorph` que pode ser testado após instalar uma versão revisada e executar `npm.cmd run vendor:icons`. Não é necessário para o botão CSS nem para executar o aplicativo.

# Apiada 2.0

API pública de conteúdos textuais em português, com site colaborativo e moderação. Site e API em um único repositório, usando HTML/CSS/JavaScript e Node.js 22, sem dependências npm externas. Banco PostgreSQL no Supabase.

## Executar localmente

1. Instale Node.js 22 ou superior.
2. Copie `.env.example` para `.env.local` (`Copy-Item .env.example .env.local` no PowerShell).
3. No [Supabase](https://supabase.com/dashboard/project/anznfzmpadqbibzcxrab/settings/api-keys), copie a chave secreta para `SUPABASE_SECRET_KEY` e a publishable para `SUPABASE_PUBLISHABLE_KEY`. Nunca publique o arquivo `.env.local`.
4. Gere `RATE_LIMIT_SECRET` com `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
5. Para testar cadastro exclusivamente local, defina `ALLOW_LOCAL_NO_CAPTCHA=true`. Em produção é obrigatório configurar Turnstile.
6. Execute `npm run dev` e abra http://localhost:3000.
7. `npm test` executa testes HTTP com Supabase simulado; `npm run check` valida sintaxe.

## Publicar

- Crie um repositório `apiada` no GitHub. Não envie secrets.
- Importe o repositório na Vercel. Framework Preset: Other; saída `public` (vercel.json); Node 22.x. Configure as variáveis de `.env.example` no painel da Vercel, sem `ALLOW_LOCAL_NO_CAPTCHA=true`. Não é necessário build de frontend.
- Crie um widget Cloudflare Turnstile para `apiada.com` e `www.apiada.com`; configure as chaves site/secret e `TURNSTILE_HOSTNAMES`. Inclua qualquer host de teste explicitamente se necessário.
- Adicione `apiada.com`, `www.apiada.com` e `api.apiada.com` ao mesmo projeto Vercel e configure os registros DNS indicados pela Vercel em modo DNS only. A API funcionará em `/v1` e `/api/v1`. `PUBLIC_ORIGIN=https://apiada.com` para operações administrativas.
- Verifique HTTPS, `/v1/health`, `/v1/daily`, `/v1/random` e um envio real pelo formulário. Não configure desafios de navegador nos GET da API.
- Revise os termos, privacidade e canal de contato antes da divulgação. Os planos gratuitos têm limites e podem não oferecer disponibilidade contínua.

## Administração

No Supabase Authentication > Users crie um usuário de e-mail/senha para você. Copie o UUID desse usuário e execute no SQL Editor:

```sql
insert into apiada_private.admins(user_id, role)
values ('COLE-O-UUID-AQUI', 'admin');
```

Mantenha cadastro público com confirmação de e-mail e proteções antiabuso; o acesso administrativo depende da tabela privada de admins. Acesse `/admin`, entre com suas credenciais e configure TOTP. A conta administrativa não está incluída neste pacote. Sessões têm duração de até uma hora; novo login após expiração.

## Duplicidade

Trigger normaliza caixa, espaços, acentos comuns e pontuação, calcula hash e índice único global impede o mesmo texto mesmo em outra categoria, intensidade, idioma ou status (inclusive rejeitado). Trocadilhos/charadas comparam pergunta + resposta. A API retorna HTTP 409 `DUPLICATE_CONTENT`. Variações semânticas e paráfrases não são detectadas automaticamente; moderação humana continua necessária.

## Banco

O projeto `apiada-db` existente contém 16 tabelas, funções RPC, RLS e 21 conteúdos iniciais. A API acessa o Supabase exclusivamente pelo servidor. Nenhuma tabela ou função é concedida ao visitante. A chave de serviço é privilegiada; mantenha-a apenas na Vercel ou no ambiente local. Veja `docs/database.md` para contratos. Este pacote usa o banco já criado; não é um instalador de banco novo.

## Endpoints

Leia `/docs` no site ou `public/openapi.yaml`. Exemplo: `GET https://api.apiada.com/v1/jokes/random` após deploy. A API pública não usa chave ou autenticação; contribuições e denúncias exigem CAPTCHA. A ação HTTP do Power Automate pode exigir licença Premium. Valores diários mudam à meia-noite de Brasília quando consultados, não dependem de cron.

## Escopo atual

Home, exploração, contribuição, protocolo, documentação/playground, termos preliminares, painel de aprovação/rejeição/arquivamento/suspensão, filtros, sorteio, diárias, endpoints de curtida e denúncia. Gerenciamento avançado de categorias, tags, denúncias, edição de conteúdo, ranking e métricas administrativas ficam para evolução. DNS, CAPTCHA, credenciais e conta admin precisam de configuração e testes no ambiente de produção.

## Versão 2.0 — contas, chaves e planilhas

O banco existente recebeu a migração `apiada_user_workspace` (aditiva; nenhum conteúdo anterior removido). A consulta pública continua sem autenticação. Em `/conta`, usuários confirmam o e-mail, entram, criam até cinco tokens de leitura, revogam chaves, enviam conteúdo individual e importam planilhas CSV/XLSX. Os tokens começam com `apd_`, são mostrados apenas uma vez, armazenados como SHA-256 e aceitos em `Authorization: Bearer ...` ou `X-API-Key`. Limite público: 60/min/IP; chave: 120/min/chave (com limite adicional de validações por IP). Chaves são somente leitura. Cookies de sessão HttpOnly, SameSite Strict, Secure em produção; sessão de navegador com renovação automática do token.

### Rodar no Windows

```powershell
node --version
Copy-Item .env.example .env.local
# Preencha as chaves no .env.local, nunca no Git.
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
npm run dev
```

Abra http://localhost:3000, /conta, /docs, /admin. Para teste local apenas, `ALLOW_LOCAL_NO_CAPTCHA=true` (não funciona na Vercel). Para cadastro real, habilite Email/Password e Confirm email no Supabase Authentication; configure Site URL `https://apiada.com`, URLs de redirecionamento permitidas e serviço SMTP próprio para envio real de e-mails conforme limites/políticas do Supabase. A conta administrativa usa a mesma sessão (veja Administração; **não desative cadastro público** na versão 2.0). Configure CAPTCHA Cloudflare no formulário de criação de conta e no formulário anônimo. Chaves privadas ficam exclusivamente no ambiente do servidor. A conta administrativa exige MFA; o painel pessoal não dá privilégios de administrador.

### Planilha de importação

Baixe o modelo CSV ou Excel no painel. Cabeçalho: `type,category,content,setup,punchline,intensity,author_name,source`. Use slugs de `/v1/types` e `/v1/categories`. Exemplos: `joke`, `quote`, `pun`, `everyday`, `programming`, `light`. Para piada/frase, use `content`; para trocadilho/charada, `setup` e `punchline`. 100 linhas por arquivo/hora, até 5 MB. A primeira aba física (sheet1 ou equivalente) é lida, somente valores, sem fórmulas; não aceita XLS antigo ou XLSM. A importação tem prévia, progresso e resultado individual. A regra de duplicidade é aplicada no banco, inclusive em lote. Nenhum conteúdo é publicado sem moderação.

### Deploy

Use o repositório pessoal `BrennoGomesAraujo/apiada`, branch main, projeto Vercel já existente `apiada`. Preset Other, Node 22.x, Output Directory public. Configure todas as variáveis de `.env.example` pertinentes à produção e confirme DNS na Cloudflare. Faça o redeploy após atualizar as variáveis. Não use chaves secretas no navegador ou no Git. O build não garante funcionamento da API sem credenciais. Valide cadastro com e-mail confirmado, tokens e revogação, formulário, moderação, importação, DNS e HTTPS antes de divulgar. Testes automatizados usam Supabase simulado; para validar o ambiente real, faça as operações manualmente com conta de teste.

### Git (repositório existente)

Clone `https://github.com/BrennoGomesAraujo/apiada.git`, copie os arquivos extraídos para dentro do clone (sem substituir `.git` ou copiar `.env.local`), execute `git add .`, `git status`, `git commit -m "Release Apiada 2.0"`, `git push origin main`.

### Morphicons (opcional)
A partir da Alpha.3, Morphicons 1.7.1 é instalado pelo npm e copiado para a saída estática no postinstall/build. O SVG local permanece como fallback caso o módulo não carregue. A instalação da dependência não foi validada neste ambiente por falha de DNS do npm.

## Apiada 3.0 — Comunidade & moderação

- Banco remoto `apiada-db`: migração `apiada_community_staff` aplicada diretamente ao projeto existente. Não recrie o banco. A conta confirmada do proprietário foi vinculada ao papel `admin`.
- Copie a versão 3.0 para uma pasta nova e **copie seu `.env.local` existente** (não o publique). `npm.cmd run dev` no PowerShell.
- `/conta`: usuários com papel `admin` ou `moderator` publicam imediatamente, inclusive em lotes. Sem cota de submissão por hora; o upload mantém 5 MB por arquivo e requisições limitadas por tamanho para estabilidade. Outros usuários: 100 contribuições/hora, moderação normal. A proteção de login e outras operações continua habilitada.
- `/admin`: sessão compartilhada, com segundo fator se `ADMIN_REQUIRE_MFA=true`. Apenas contas ativas da equipe; o administrador pode conceder/revogar moderadores que já possuam e-mail confirmado. Lixeira = arquivamento reversível. O administrador pode excluir definitivamente textos já arquivados, mediante confirmação e motivo. O hash de deduplicação permanece para impedir novo cadastro do mesmo texto. As interações vinculadas são removidas por cascata. Selecione uma página (até 30) ou itens e aplique ações em lote. Revisão assistida por regras: sinalizadores, denúncias abertas e início de texto semelhante; não usa IA generativa, e ausência de alertas não garante adequação.
- `/explorar`: feed, curtidas, notas individuais de 1 a 5 estrelas, coleções privadas, ranking por tipo/categoria/últimos 7, 30, 365 dias ou todo o período. Ranking usa média e número de votos para desempate, ou curtidas; apenas conteúdo leve em português sem sinalizadores. Reações do feed requerem login. Conteúdos sem votos não entram no ranking. A nota atualizada conta no momento da atualização; a curtida ativa conta desde a última inclusão. Curtidas legadas anônimas não entram nesse ranking.
- Novos endpoints públicos: `GET /v1/rankings?period=week&type=joke&metric=rating`, `GET /v1/social/summary?ids=UUID,UUID` (até 50). A API existente continua disponível.
- Antes de publicar, revise privacidade e termos, rotacione segredos previamente expostos e confirme MFA, SMTP, Turnstile e variáveis Vercel. A versão local não depende de novas bibliotecas.
- Referência de interação visual: MicroKit (https://microkit.co/); implementação própria em HTML/CSS/JS, sem copiar a biblioteca.

## Atualização 3.1.0

- Tema off-white, feed masonry responsivo, mascote com olhos que seguem o cursor, busca expansível, menu animado e curtidas animadas.
- Cadastro com nome, usuário único, idade declarada, localização aproximada opcional e confirmação/visualização da senha.
- Usuários existentes podem editar o perfil em **Minha conta → Meu perfil**. A migração `202611300002_private_profiles.sql` já foi aplicada ao Supabase conectado; não é necessário recriar o banco.
- Mantenha `.env.local` da versão anterior, pare o servidor (`Ctrl+C`) e rode `npm.cmd run dev` no Windows. Não envie credenciais ao GitHub.
- Referências, adaptações e privacidade em `docs/microinteractions.md`.

## Atualização 3.2.0

Copie o `.env.local` da versão anterior e rode `npm.cmd run dev`. Não publique o arquivo de credenciais. A migração `apiada_staff_edit_accounts` já está aplicada ao banco existente.

- Sessão única em conta, feed e admin. Cookies HttpOnly sem prazo persistente, refresh automático por demanda, saída revoga sessão. Faça login uma última vez após atualizar para receber os novos cookies. Navegadores com restauração de sessão podem restaurar cookies; use Sair para encerrar com certeza. MFA administrativo continua exigido se configurado.
- Nome do perfil aparece no cabeçalho; sem perfil, usa o identificador do e-mail.
- Menu de copiar/compartilhar tem alternativa de seleção manual se o navegador negar clipboard. Links de compartilhamento apontam ao conteúdo no feed. Em localhost, o link só funciona localmente; conteúdo fora do filtro seguro pode não aparecer no link.
- Importação: 100 linhas por página de prévia, sem reduzir o total do arquivo. Mantém limite técnico de 5 MB.
- Administração: editar texto, tipo, categoria, intensidade, autor e fonte com motivo registrado; a duplicidade continua bloqueada. Usuários: pesquisa e paginação, status de confirmação, perfil e contribuições. E-mails visíveis somente ao administrador; moderadores veem identificador e status, sem acesso a senhas, endereço ou tokens. O gerenciamento de permissões permanece exclusivo do administrador.
- Validação: `npm run check` e `npm test` (22 testes). O teste de navegação com Chromium foi bloqueado por política do ambiente, portanto valide as interações no seu navegador.

## Correção 3.2.1 — sessões antigas

A consulta de identidade trata respostas de token inválido (HTTP 400/401/403) como sessão expirada, tenta renovar quando existe refresh token e limpa somente cookies inválidos se a recuperação falhar com HTTP 401. Falhas temporárias e erros de configuração da chave pública são distinguidos. Não há alterações de esquema ou de MFA. Reinicie o servidor após atualizar. Se a sessão antiga não puder ser renovada, entre novamente uma vez.

## Versão 3.3
Central de notificações com histórico da aba (sem tokens ou dados de autenticação persistidos), alternância Cards/Lista no feed, biblioteca e administração, novo modelo Excel com cabeçalhos compatíveis e guia separado, página `/erros` e página 404. Códigos REST permanecem iguais. Nenhuma migração adicional necessária.

## 3.3.1 — Publicação Vercel

Rotas HTML explícitas com cleanUrls desativado; página public/404.html; diagnósticos de transporte Supabase sem segredos. Configure as variáveis na Vercel antes do novo deploy. Teste /v1/health e /v1/daily; READY não garante conexão com o banco.

## 4.0 alpha — leia antes de atualizar

Consulte [docs/releases/RELEASE-4.0.md](docs/releases/RELEASE-4.0.md) para escopo, testes, migração e pendências. Esta versão é para validação local/Preview, não publicação definitiva.

## Atualização alpha.2
Leia [notas da versão](docs/releases/RELEASE-4.0-alpha.2.md) antes de publicar.

## Alpha.3 — Microinterações

Execute `npm.cmd install` antes de `npm.cmd run dev`. O postinstall copia Morphicons 1.7.1 para public/vendor; a Vercel também executa `npm run build`. Sem CDN. Veja [notas da versão](docs/RELEASE-4.0-alpha.3.md).


## Estrutura do repositório
- `public/` — site (JS ES modules sem build): `app.js` (rotas), `routes/` (páginas), `watcher.js` (mascote), `theme-motion.js` (transição de tema), `style.css` + `experience.css` + `tokens.css`.
- `lib/api.mjs` e `api/index.js` — API (funções serverless) · `server.mjs` — servidor local.
- `supabase/migrations/` — migrações SQL em ordem cronológica.
- `tests/` — testes (`npm test`) · `scripts/` — verificação e vendor de ícones.
- `docs/` — documentação técnica; `docs/releases/` notas de versão; `docs/prompts/` prompts prontos (ex.: Supabase).
