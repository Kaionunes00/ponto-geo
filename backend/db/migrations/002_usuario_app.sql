-- 002 — Usuário MySQL da aplicação, com o mínimo de permissões.
-- {{APP_USER}}, {{APP_PASSWORD}} e {{DB}} são trocados pelo db/migrate.js (valores escapados).
--
-- RNF003: registro_ponto só aceita SELECT e INSERT. Nenhum UPDATE, nenhum DELETE.
-- Exclusões de empresa, funcionário e local são lógicas (UPDATE ... ativo = false).
-- funcionario_local tem DELETE porque editar os locais de um funcionário remove vínculos.

CREATE USER IF NOT EXISTS {{APP_USER}}@'%' IDENTIFIED BY {{APP_PASSWORD}};
ALTER USER {{APP_USER}}@'%' IDENTIFIED BY {{APP_PASSWORD}};

GRANT SELECT, INSERT, UPDATE         ON {{DB}}.empresa           TO {{APP_USER}}@'%';
GRANT SELECT, INSERT, UPDATE         ON {{DB}}.usuario           TO {{APP_USER}}@'%';
GRANT SELECT, INSERT, UPDATE         ON {{DB}}.funcionario       TO {{APP_USER}}@'%';
GRANT SELECT, INSERT, UPDATE         ON {{DB}}.local_autorizado  TO {{APP_USER}}@'%';
GRANT SELECT, INSERT, DELETE         ON {{DB}}.funcionario_local TO {{APP_USER}}@'%';
GRANT SELECT, INSERT                 ON {{DB}}.registro_ponto    TO {{APP_USER}}@'%';
