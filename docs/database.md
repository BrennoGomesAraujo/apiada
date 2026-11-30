# Banco apiada-db

Tabelas públicas (acesso exclusivo server-side): content_types, categories, intensity_levels, tags, contents, content_tags, daily_features. Schema interno apiada_private: admins, reports, reactions, moderation_logs, submission_receipts, settings, api_metrics_daily, rate_limits. Todas com RLS e sem grants para anon/authenticated. View published_contents filtra aprovados e tipos/categorias ativos; security_invoker.

RPCs públicas no schema public, mas EXECUTE restrito a service_role: random_contents, daily_content, submit_content, submission_status, moderate_content, is_apiada_admin, report_content, react_content, consume_rate_limit, apiada_stats. Assinaturas no código lib/api.mjs. O banco já está criado e populado no projeto indicado. Controle de duplicidade global no índice contents_global_text_hash_uq; trigger contents_prepare.

A seleção diária é lazy, com lock transacional por data/tipo para consistência. A API usa HMAC de IP para limitar abuso; apenas o hash do protocolo é armazenado. O rate limit é fixo por minuto/hora e dados antigos são limpos probabilisticamente. Em produção, monitore volume e políticas de retenção.
