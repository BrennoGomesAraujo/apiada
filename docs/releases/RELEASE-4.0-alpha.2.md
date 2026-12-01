# Apiada 4.0.0-alpha.2 — Community & Control

Base: 4.0.0-alpha.1; mantém o código 3.3.1, API v1, moderação, login, chaves, planilha e páginas existentes. Esta é uma versão de teste, não a implementação integral de todas as fases do roadmap.

## Banco
A migração `supabase/migrations/202612010001_community_mode.sql` é aditiva e foi aplicada ao projeto Apiada existente. Não executar novamente no banco de produção; para outro projeto, aplicar depois das migrações anteriores e do esquema-base. Cinco tabelas privadas novas têm RLS e grants apenas para o backend. O teste transacional real de opt-in e moderação de comentários passou e foi revertido. Não houve deploy da aplicação. A versão anterior em produção não passa a impor a nova regra só por aplicar a migração.

## Nesta entrega
- Central da conta com saudação, visão geral, chaves ativas e número de pastas reais, atalhos e navegação agrupada; seletor acessível no celular em vez de abas cortadas.
- Mascote reativo com olhos e boca, sorriso no hover; animações de coração, partículas, contador rolante, resposta, botões e navegação preservadas. Preferências de movimento reduzido e Save-Data observadas nas principais interações.
- Modo Dark distinto da aparência, com opt-in registrado e verificado no backend, idade autodeclarada >=18 e e-mail confirmado; chaves de API continuam apenas para conteúdo leve. A leitura pública padrão continua leve e sem flags. Dark e safe=false rejeitados sem autorização. Rankings, comentários e feed Seguindo permanecem leves. Ao desativar, volta ao tema anterior. Testar troca de modo com formulário aberto; não há proteção contra perda de rascunho nesta alpha.
- Perfil público opt-in, pesquisa de humoristas, seguir/deixar de seguir e aba Seguindo. Apenas novos envios com vínculo explicitamente selecionado entram no feed Seguindo; contribuições antigas não são associadas automaticamente. Comentários de até 280 caracteres, sem URL, limite por conta e revisão antes da publicação. Fila de comentários em Admin. Pastas, likes, estrelas e ranking já existentes preservados.
- Histórias longas: título visual derivado do texto, resumo, página de leitura completa com ajuste de fonte, voz (quando disponível) e compartilhamento. Ainda não há persistência de título ou geração por IA.
- 39 testes HTTP/unitários com mocks, 30 arquivos JS verificados. Navegação visual em Chromium bloqueada por ERR_BLOCKED_BY_ADMINISTRATOR; não houve validação de animações, métricas Lighthouse ou E2E no navegador. O aplicativo precisa de teste local antes de publicar.

## Limitações / backlog
Não implementados nesta alpha: bloqueios e silenciamento de usuários, denúncias rápidas de comentários, comentários encadeados, notificações sociais persistentes, páginas de perfil dedicadas, tags, reações alternativas, duelos, selos, API dark por escopo, moderação Dark com checklist obrigatório, classificação automatizada de hard-block, revisão de conteúdo legado, título com IA, webhooks, métricas avançadas por chave, status e restante do roadmap. Não tratar esta versão como lançamento público completo. É necessária revisão jurídica e de segurança especialmente quanto à idade autodeclarada e à publicação de conteúdo adulto. Não publicar conteúdo de terceiros sem autorização.

## Testes locais
Copie seu `.env.local` sem compartilhar os segredos. `npm.cmd run check`, `npm.cmd test`, `npm.cmd run dev`. Teste /conta, /explorar, /maratona, /admin e /p/:id; alterne o tema e Modo Dark, confirme login, interaja com cards, crie perfil público, publique com vínculo explícito e comente; aprove o comentário na moderação. Confira celular, teclados e navegação. Em seguida suba em branch Preview e valide antes de produção.
