## 4.0.0-alpha.12

- Rolê no Modo Dark não trava mais: com poucas piadas (o feed acabava), o carregamento entrava num laço infinito que congelava a página. Agora para quando o feed termina.
- Modo Dark mostra todas as intensidades (leve, moderada e dark), não só as 3 piadas dark do banco.
- Comentários no estilo Instagram: avatar pequeno, nome e tempo relativo ("7 h"), ações discretas, emojis rápidos e campo em pílula com "Publicar" pequeno. Abre como folha de baixo no celular (arraste para fechar) e painel centralizado no desktop.
- Minha Conta: navegação com ícones; no celular vira uma faixa de pílulas deslizável e fixa no topo, no desktop uma lista lateral. Biblioteca e Moderação entram como atalhos; botão Sair com ícone.

## 4.0.0-alpha.11

- Rolê: card compacto com uma barra de ícones (curtir, salvar, comentar, zap, abrir), estrelas ocultas, controles redondos menores com contador, e altura do baralho medida na tela, então card e controles sempre cabem (corrige a barra cortada no iPhone).
- Explorar em mural estilo Pinterest/Instagram: colunas em alvenaria (2 no celular, até 5 no desktop), tiles coloridos, textos curtos em destaque, longos com prévia; abas e filtros em pílulas roláveis; tentativas automáticas e fallback do Dark para leve.
- Humoristas: tiles de perfil; o seu aparece como "Você" (antes o botão Seguir em si mesmo gerava "Dados inválidos ou não permitidos").
- Perfil público em /u/:usuario no estilo Pinterest: avatar grande, @, piadas · seguidores · seguindo, bio, Seguir e Compartilhar, mural das piadas criadas com rolagem infinita.
- API: `GET /v1/community/u/:username` (e `/v1/account/community/u/:username`).
- Migração 202612030001_public_profiles (já aplicada no Supabase).

## 4.0.0-alpha.10

- Maratona agora é **Rolê** (a rota continua /maratona). Carregamento robusto: timeout, novas tentativas, fallback para o feed normal quando o Dark é recusado e cache da última página para abrir na hora.
- Corrigido card em branco no Rolê (o texto era espremido a zero quando os botões ocupavam o card).
- Textos longos mostram só uma prévia com "Ver tudo" / "Mostrar menos" (feed, início, biblioteca e Rolê).
- Página da piada (/p/:id) refeita no estilo X/Twitter: barra com voltar, autor com avatar, texto grande, ações, caixa de resposta e respostas em linha com avatar.

## 4.0.0-alpha.9

- Leitor (/p/:id) corrigido: não falha mais fora do Modo Dark, sem caixas duplicadas, com mensagens de erro claras; comentários aparecem abaixo da piada.
- Piadas e comentários publicados já nascem aprovados; só voltam para moderação quando denunciados (novo botão "Denunciar" nos comentários).
- Salvar agora alterna: primeiro clique salva (escolhe pasta), segundo remove (`unsave`).
- Explorar e Maratona carregam piadas aleatórias a cada visita.
- Menos notificações: só eventos relevantes.
- Modo Dark em cache local (`apiada-mode`): toda página já abre escura, reconciliando em segundo plano.
- Ícone do site (favicon, PWA, apple-touch) trocado pelo sorriso.
- Maratona: texto se ajusta ao card, deck cabe na tela com os botões visíveis.
- Migrações: 202612020002_auto_approve_reports, 202612020003_unsave_action.

## 4.0.0-alpha.4
- Rebuilt shared 3D mascot with a single spring loop, projected mouth, interactive welcome mascot and responsive sizing.
- Fixed workspace metric and shortcut layout, contrast and navigation at narrow widths.
- Whole-document palette reveal with reduced-motion fallback; Dark authorization remains server-side.

## 4.0.0-alpha.3
- Mascote SVG com projeção esférica e boca integrada.
- Reações de comentários persistidas no Supabase.
- Código MFA em seis células, integrado à verificação real.
- Morphicons 1.7.1 no build, fallback local.

# Changelog

## 4.0.0-alpha.8
- **Why the desktop looked broken:** Windows was reporting "reduce motion" (power saving, remote sessions, animations off). That one flag turned off the fire transition, the mascot and the deck, and a stylesheet rule for it (`transform:none` on every mascot child) also stripped the SVG transform of the eyes, which then jumped to the tile corner.
- One switch for all animation: `public/motion-pref.js` (`html[data-motion]`), **on by default**, with an "Animações: ligadas/desligadas" control in the footer. The OS flag no longer disables the site silently; Data Saver still does.
- Mascot eyes are drawn as stroked paths (same primitive as the ring and mouth), with absolute coordinates and no transform attribute, so no stylesheet can move them. Removed the old alpha.4 3D rules.
- Maratona loads faster: pages of 10, the first page is requested on hover/touch of the link, the deck shows the first card as soon as it arrives and keeps fetching ahead.

## 4.0.0-alpha.7
- Mascot works the same on desktop and touch: thicker eyes and ring on the small tile (they were 2 px at header size), no hover-only transforms, a fixed SVG origin, and the Dark-mode cream tile no longer turns coral on a coral panel.
- Maratona is a deck: drag a card sideways with spring physics (tilt, release velocity, the cards below rise). Right or → advances, left or ← goes back. Cards are fetched a page ahead and the next two are already rendered.
- New SVG icons in the bottom navigation, including a new Maratona icon.
- No click delay: `touch-action: manipulation`, instant press feedback, shorter page fade, route modules fetched on hover/touch/idle, and `/p/:id` navigates inside the app.
- The flame starts on the same frame: session and mode status are warmed in the background and the server write runs in parallel (rolled back if refused).
- Opening a text (`/p/:id`) no longer fails: it is fetched by id without the feed filters; Dark texts outside Dark mode show a clear notice.
- "Central de moderação" shortened to "Moderação".

## 4.0.0-alpha.6
- Back to the old identity. The mascot is now the smile from the home ticket — a ring, two short eyes and one curve — on the old butter tile in the header; the eyes and mouth turn with the pointer on a sphere (Bencho's MIT Eye tracker projection, attribution kept in `public/watcher.js`). The home ticket's smile follows the pointer too. The 3D blob, the navigation pill and the word-by-word headings from alpha.5 are gone.
- Fixed the show-password button jumping out of place while pressed (a global `button:active{transform}` replaced its centring transform).
- Login accepts an e-mail or a username (`@usuario` or `usuario`). The username is resolved to its e-mail on the server (new service-role function `account_login_email`, migration `202612020001_login_by_username.sql`); an unknown username gets the same error and about the same response time as a wrong password.
- Dark mode now ignites: a wall of fire sweeps the whole page from the flame button, with embers and a short shake; leaving Dark mode is a golden dawn. The quiet circular reveal stays for the sun/moon theme button. Reduced motion and Save-Data skip the effect.

## 4.0.0-alpha.5
- New mascot "Ada" (`public/watcher.js`): hop with squash and stretch, a tuft that lags the body, cheeks, eye glints, wink, smirk in Dark mode, sleep after a long quiet, a ground shadow, and a typed speech bubble in Portuguese. Still built on Bencho's MIT Eye tracker projection (attribution kept in the file).
- Mascot reacts to the site: like and copy make her laugh or wink, navigation makes her blink (`apiada:react` event).
- New motion layer (`public/motion.js`, original code): cards arrive in a quick cascade, headings rise word by word, the main navigation pill travels between links, every button springs back after a press. All off for reduced motion and Save-Data.
- Long stories: rule-based title now cuts on a word and never mid-word (`public/story.js`), shared by the cards and the reader.
- Explorar filters show their default option while the catalogue loads instead of two empty boxes.
- Tokens `--ease-spring` and `--font-ui` added; Bencho's `--card`, `--fill-slab` and `--fill-on` are mapped on the mascot root only.
## 4.0.0-alpha.1
Fundação modular, bootstrap, cache de leituras públicas, navegação mobile, feed incremental, Maratona simplificada, leitor de histórias, compartilhamento direto e cabeçalhos de segurança report-only. 35 testes automatizados. Veja docs/releases/RELEASE-4.0.md para limites e critérios. Não é a versão 4.0 final.

## 4.0.0-alpha.2
Central da conta, microinterações, modo Dark autenticado, perfis públicos, seguir e comentários moderados. Ver docs/releases/RELEASE-4.0-alpha.2.md.
