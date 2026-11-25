# CLAUDE.md — Sistema de Ponto por Geolocalização

Trabalho final de Engenharia de Software (Eng. da Computação, UFC Sobral, 2026.2).
**Fonte da verdade:** [docs/CONTEXTO.md](docs/CONTEXTO.md). Decisões fora dele: [docs/decisoes.md](docs/decisoes.md).
Prazos: apresentação **02/12/2026**, entrega do código **04/12/2026**.

## Partes do repositório
| Pasta | O que é | Estado |
|---|---|---|
| `backend/` | API Node 20 + Express 5 (ESM), MySQL 8 | Fase 0: health, migrations, seed |
| `mobile/` | App Flutter do Funcionário (Android) | Pronto em modo mock (`lib/app_config.dart`) |
| `web/` | Módulo Gestor/RH, React + Vite + TS + Tailwind | Fase 4 |
| `docs/` | CONTEXTO, decisões, referência do Figma, Postman (Fase 2) | |

## Comandos
```bash
cp .env.example .env                              # uma vez; troque as senhas
docker compose up --build                         # db + migrate (migrations + seed) + api :3000
curl http://localhost:3000/api/health
docker compose --profile test run --rm test       # Jest no banco ponto_geo_test
docker compose run --rm migrate npm run db:reset  # apaga e recria bancos + seed (datas relativas a hoje)
docker compose logs -f api
docker compose down          # para; `down -v` apaga também o volume do MySQL
```
Mudou `package.json`? `docker compose up --build -V` (renova o volume anônimo de `node_modules`).

MySQL no host: `localhost:${DB_PORT_HOST}` (padrão 3306). Root só para migrations/seed/testes;
a API usa `ponto_app`.

Acessos do seed (senha `demo1234`): `rh@demo.com` (Gestor/RH, web), `ana@demo.com` (só Sede),
`bruno@demo.com` (Sede + Casa).

## Regras que o código nunca pode quebrar
- Validação da localização **só no back-end** (Haversine, `distância <= raio` do local vinculado mais próximo).
- Horário do registro = **relógio do servidor** (`NOW()` do MySQL). O app nunca envia horário.
- `registro_ponto` **nunca** recebe UPDATE/DELETE (o usuário MySQL nem tem permissão; há teste para isso).
- Batida recusada **é gravada** (`RECUSADO`) e responde **201**.
- bcrypt, JWT com expiração, tudo filtrado por `empresa_id` do token, funcionário só vê os próprios dados.
- Funcionário só no app (`canal: "app"`), Gestor/RH só no web → senão 403 `PERFIL_CANAL_INCOMPATIVEL`.
- Exclusões lógicas (`ativo = false`). Local com funcionário vinculado não pode ser desativado (`LOCAL_EM_USO`).
- **Escopo MVP**: nada de foto, offline, justificativa, PDF/CSV, alertas, iOS, polígonos.

## Convenções
- Código, tabelas, campos e mensagens em **português** (`registro_ponto`, `raio_metros`).
- Erros: `{ erro, mensagem }` via `AppError` (`src/utils/erros.js`) + `middlewares/erros.js`.
  Validação de entrada com **zod** (ZodError vira 400 `VALIDACAO`).
- Datas: guardadas em horário de Fortaleza (UTC−3 fixo). Na API, ISO com `-03:00`
  (`utils/datas.js → paraIsoComFuso`). Intervalos `inicio`/`fim` são **`[inicio, fim)`**.
- O pool MySQL usa `dateStrings` e `decimalNumbers`: DATETIME volta como texto, DECIMAL como number.
- Contrato da API: o app em `mobile/lib/services/http_api_service.dart` é a referência dos nomes de rotas e campos.
- Módulos em `backend/src/modules/<modulo>/` (`*.routes.js`, `*.service.js`), registrados em `src/app.js`.
- Mudança de esquema = **nova** migration `NNN_descricao.sql` (nunca editar uma já aplicada).
- Commits pequenos, `feat(fase-N): ...`, `fix: ...`, `docs: ...`. Nunca commitar `.env`.
- **Sem atribuição ao Claude** em commits e PRs (nada de `Co-Authored-By: Claude` nem "Generated with Claude Code").

## Estrutura do back-end
```
backend/
├── src/
│   ├── app.js, server.js
│   ├── config/{env,db}.js
│   ├── middlewares/erros.js        (Fase 1: autenticar, exigirPerfil, escopoEmpresa)
│   ├── modules/health/             (Fase 1+: auth, ponto, empresa, funcionarios, locais, jornadas)
│   └── utils/{erros,datas,geo}.js
├── db/{migrate.js, seed.js, conexao-admin.js, migrations/*.sql}
└── tests/                          (Jest + Supertest; helpers/db.js limpa o banco de teste)
```

## Fases
- [x] Fase 0 — Fundação (compose, migrations, usuário restrito, seed, health)
- [ ] Fase 1 — auth + ponto (Haversine) + testes
- [ ] Fase 2 — cadastros, registros, painel, jornadas, Postman
- [ ] Fase 3 — app integrado (usarMock = false, secure storage, 401 → login)
- [ ] Fase 4 — módulo web
- [ ] Fase 5 — testes de sistema, demo, relatório

## Pendências conhecidas
- Coordenadas da Sede no seed são **aproximadas**: confirmar no Google Maps e ajustar `SEDE_LAT/SEDE_LNG` no `.env`.
- `mobile/` ainda não tem `android/` (rodar `flutter create --project-name ponto_geo_app --platforms android .`).
  Flutter não está no PATH da máquina onde a Fase 0 foi feita.
