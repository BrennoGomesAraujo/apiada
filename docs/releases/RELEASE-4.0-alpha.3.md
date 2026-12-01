# Alpha.3 — Microinterações

Base: 4.0.0-alpha.2. Mantém JS nativo e as funcionalidades anteriores. As referências Bencho fornecidas foram adaptadas (Eye tracker, Emoji reactions, One-time code, licença informada MIT: https://bencho.dev/licence); não são cópias integrais de componentes React. Morphicons 1.7.1, MIT, https://www.morphicons.com/docs, é dependência de build, usada para mudanças de ícones com SVG local. A animação de curtidas existente foi preservada.

## Instalação
1. Copiar `.env.local` privadamente da versão anterior.
2. `npm.cmd install` (gera lockfile; revisar e versionar). `npm.cmd run build` copia os assets locais. `npm.cmd run check`, `npm.cmd test`, `npm.cmd run dev`.
3. Banco atual: migração `community_comment_reactions` já aplicada. Outros ambientes: aplicar `supabase/migrations/202612010002_comment_reactions.sql` após as migrações da comunidade.
4. Publicar em Preview Vercel antes de produção. Não enviar .env.local ou node_modules.

## Verificar no navegador
- Tema claro/escuro: ícone deve morfar; se o módulo falhar, SVG local continua funcional. Abrir Network para confirmar /vendor/morphicons/entry.js 200.
- Mascote: mover cursor em direções diferentes, piscar, acompanhar a boca. Redução de movimento e aba oculta interrompem a animação. Profundidade é SVG/CSS, não WebGL.
- Comentário aprovado: abrir diálogo, tocar no ícone de reação, escolher emoji, verificar contador e remoção; recarregar e verificar persistência. Visitante lê contagens; só sessão autenticada grava. Comentários pendentes não recebem reações. Seleção por toque/clique/teclado; não há gesto de pressionar e deslizar.
- MFA: colar seis dígitos, verificar; somente retorno real do Supabase aciona confirmação. Código inválido mantém acesso bloqueado. Não registrar códigos ou segredos em logs.
- Conferir mobile, desktop e modo de movimento reduzido.

Limitações da execução: o npm não resolveu registry.npmjs.org, portanto não foi possível baixar ou executar Morphicons nesta sessão nem gerar lockfile verificado. A versão está fixada. Não há certificação visual ou testes ponta a ponta de navegador. Os efeitos de OTP/reação são adaptações CSS/WAAPI, não uma reprodução idêntica do filtro goo ou da física do React original. Não houve deploy.
