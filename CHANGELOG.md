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

## 4.0.0-alpha.5
- New mascot "Ada" (`public/watcher.js`): hop with squash and stretch, a tuft that lags the body, cheeks, eye glints, wink, smirk in Dark mode, sleep after a long quiet, a ground shadow, and a typed speech bubble in Portuguese. Still built on Bencho's MIT Eye tracker projection (attribution kept in the file).
- Mascot reacts to the site: like and copy make her laugh or wink, navigation makes her blink (`apiada:react` event).
- New motion layer (`public/motion.js`, original code): cards arrive in a quick cascade, headings rise word by word, the main navigation pill travels between links, every button springs back after a press. All off for reduced motion and Save-Data.
- Long stories: rule-based title now cuts on a word and never mid-word (`public/story.js`), shared by the cards and the reader.
- Explorar filters show their default option while the catalogue loads instead of two empty boxes.
- Tokens `--ease-spring` and `--font-ui` added; Bencho's `--card`, `--fill-slab` and `--fill-on` are mapped on the mascot root only.
## 4.0.0-alpha.1
Fundação modular, bootstrap, cache de leituras públicas, navegação mobile, feed incremental, Maratona simplificada, leitor de histórias, compartilhamento direto e cabeçalhos de segurança report-only. 35 testes automatizados. Veja docs/RELEASE-4.md para limites e critérios. Não é a versão 4.0 final.

## 4.0.0-alpha.2
Central da conta, microinterações, modo Dark autenticado, perfis públicos, seguir e comentários moderados. Ver docs/RELEASE-4.0-alpha.2.md.
