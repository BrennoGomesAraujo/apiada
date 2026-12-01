# Apiada 4.0.0-alpha.1 — Fundação e prévia de experiência

Esta é uma versão de teste completa do projeto (não é a entrega integral das fases 0–7). Base: 3.3.1, com as correções de produção já incorporadas. Não foi feito deploy nem alterado o Supabase.

## Executar no Windows

Extraia em uma pasta nova, copie o `.env.local` que já funciona (nunca envie ao Git), pare a instância anterior e execute:

```powershell
npm.cmd run check
npm.cmd test
npm.cmd run dev
```

Abra http://localhost:3000. Para Git/Vercel, use uma branch de teste e Preview com credenciais apropriadas; não promova à produção até concluir as verificações. Não execute novamente as migrações antigas. Nenhuma migração nova é necessária nesta entrega.

## Implementado
- Módulos por rota com importação dinâmica; conta/admin carregados sob demanda; tokens de cor consolidados; transição 220 ms sem blur.
- Bootstrap público: catálogos, estatísticas e destaques em uma chamada do navegador. O backend ainda faz consultas paralelas ao Supabase; não é um RPC único. Sorteio sob demanda.
- Cache CDN para leituras públicas sem identidade; ETag, 304 e X-RateLimit-Limit; sem cache de sessões, tokens ou sorteio. TTL diário até meia-noite de Brasília. No cache hit da CDN, não ocorre débito no banco; dados moderados podem permanecer até o TTL. Não use cache compartilhado para dados pessoais. O rate limit original continua no backend. Remaining/reset não implementados porque o RPC retorna booleano.
- Feed incremental, 12 itens por página (6 em Save-Data), filtro na URL, botão Carregar mais, IntersectionObserver e controle de duplicidade visual por ID. Ainda usa offset, não cursor; não garante ordem imutável em alterações concorrentes. Resumo social continua separado, mas consulta só novos cards. Ranking e biblioteca preservados.
- /maratona: um card no DOM, gesto vertical, botões e atalhos de navegação, pré-busca. Não é o feed TikTok completo com snap/virtualização de sete slides.
- /p/:id: leitor de conteúdo leve, textos longos em parágrafos, ajuste de fonte e leitura em voz alta (se suportada), compartilhar. Título e tempo calculados para exibição; não persistidos. Imagem OG padrão e sitemap estático, sem preview individual gerada no servidor.
- Compartilhamento direto via WhatsApp, cards e lista, estrelas com média pública exibida no card a partir de 5 votos, navegação inferior mobile, seletores nativos estilizados, skeletons e mensagens de erro.
- Manifest, robots, sitemap inicial, CSP Report-Only, HSTS e COOP para Vercel. Revisar relatórios CSP antes de aplicar enforcement.
- Versão sincronizada no health e no OpenAPI (script valida), verificação recursiva da sintaxe e 35 testes unitários/HTTP com Supabase simulado.

## Pendências por fase
| Fase | Estado |
|---|---|
| 0 | Parcial: faltam cursor e índices, RPC consolidado, remaining/reset, consolidação integral de CSS, fontes auto-hospedadas, lint/formatter e SEO individual; metas de desempenho sem medição. |
| 1 | Não implementada: opt-in e idade server-side, escopo dark por chave, flags e checklist. O filtro de intensidade preexistente não é uma verificação etária. Não anunciar o Modo Dark nem promover esta alpha para produção. |
| 2 | Parcial: leitor e apresentação longa. Faltam compositor unificado, rascunho, dedupe durante digitação, título persistido, tags e IA opcional. |
| 3 | Parcial: maratona simplificada, carregamento incremental, filtros URL e navegação mobile. Faltam cursor, feed personalizado, stories, scroll-snap, ranking por seed, restauração de scroll e virtualização. |
| 4 | Não implementada: perfis públicos, comentários, seguir/bloquear, notificações persistentes, selos/duelos/desafios e coleções públicas. |
| 5 | Não implementada: métricas por chave, webhook, widget, status, alertas e gráfico. O guia API e chaves existentes continuam disponíveis. |
| 6 | Não implementada: novas filas, auditoria visual, catalogação, agendamento, contestações, restrições de conta, MFA recente e feature flags. Admin 3.3.1 mantido. |
| 7 | Parcial: testes node, novas rotas e segurança report-only. Browser bloqueado pela política administrativa deste ambiente. Sem Lighthouse, axe, carga, staging, offline ou revisão jurídica. |

## Aceite manual antes de publicar
- [ ] Home carrega destaques e sorteio; /v1/health retorna 4.0.0-alpha.1.
- [ ] Login, MFA, sessão, edição e importação continuam funcionando.
- [ ] Explorar filtra, carrega mais, alterna lista/cards, curte e salva.
- [ ] Em celular, barra inferior não cobre conteúdo, dropdowns abrem, sem scroll horizontal.
- [ ] Maratona avança/volta e leitor abre link individual; copiar/WhatsApp.
- [ ] Rotas diretas e 404 em Vercel Preview; verificar cache, origem e logs.
- [ ] Não lançar humor pesado ao público antes de autorização server-side e revisão legal.
- [ ] Testes browser/axe/Lighthouse e staging concluídos.

## Arquivos
Novos: `public/routes/{home,explorar,contribuir,docs,legal,maratona,leitor}.js`, `public/route-context.js`, `public/tokens.css`, `public/experience.css`, `public/{robots.txt,sitemap.xml,manifest.webmanifest,og.png}`, `scripts/check.mjs`, `docs/RELEASE-4.md`, `docs/design-system.md`, `CHANGELOG.md`.
Alterados: `public/{app.js,index.html,admin.html,404.html,style.css,interactions.js,social.js,openapi.yaml}`, `lib/api.mjs`, `server.mjs`, `vercel.json`, `package.json`, `tests/api.test.mjs`, `README.md`.
