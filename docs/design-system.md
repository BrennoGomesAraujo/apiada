# Design system — Apiada alpha

`public/tokens.css` define as cores off-white, manteiga e walnut, texto, superfície, contorno, acentos e raio. `experience.css` complementa os componentes legados; a migração total de CSS e tipografia é pendente.

- Botões primário/secundário e pill: 44 px mínimos, foco visível, desabilitado durante operações.
- Dropdown: select nativo com seta SVG, cores por tema, foco e rótulo; preserva teclado e seletor mobile do sistema.
- Cards: título serifado para história, corpo de leitura, resumo de cinco linhas, revelar resposta, ações e avaliação. Lista mantém densidade compacta.
- Navegação: header persistente no desktop, cinco destinos no celular, tema independente. Movimento 220 ms; respeita redução de movimento e Save-Data.
- Feedback: central de notificações existente, skeleton, vazio e mensagens de erro; não confundir avisos locais com notificações persistentes de comunidade.
- Leitor: fonte ajustável, parágrafos e leitura por voz do dispositivo.
