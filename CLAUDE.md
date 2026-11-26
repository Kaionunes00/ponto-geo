# CLAUDE.md — Sistema de Ponto por Geolocalização

Trabalho final de Engenharia de Software (Eng. da Computação, UFC Sobral, 2026.2).
**Fonte da verdade:** [docs/CONTEXTO.md](docs/CONTEXTO.md). Decisões fora dele: [docs/decisoes.md](docs/decisoes.md).
Prazos: apresentação **02/12/2026**, entrega do código **04/12/2026**.

## Partes do repositório
| Pasta | O que é | Estado |
|---|---|---|
| `backend/` | API Node 20 + Express 5 (ESM), MySQL 8 | Fases 0–2: todas as rotas do MVP |
| `mobile/` | App Flutter do Funcionário (Android) | API real por padrão; `flutter analyze` limpo; falta rodar no celular |
| `web/` | Módulo Gestor/RH, React 19 + Vite + TS + Tailwind 4 | Fase 4: todas as telas (ver `web/README.md`) |
| `docs/` | CONTEXTO, decisões, referência do Figma, coleção Postman (`docs/postman/`) | |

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
Web (dentro de `web/`): `npm install`, `npm run dev` (http://localhost:5173, proxy de `/api` para a porta `API_PORT`
do `.env`), `npm run build` (typecheck + build). Login `rh@demo.com` / `demo1234`.

App (dentro de `mobile/`): `flutter pub get`, `flutter analyze`, e
`flutter run --dart-define=API_URL=http://10.0.2.2:3001/api` (emulador; celular físico usa o IP do PC).
`--dart-define=USAR_MOCK=true` roda sem back-end. Detalhes em `mobile/README.md`.

Hot reload: `nodemon --legacy-watch` (polling; o `node --watch` não funciona com bind mount no Windows).
Mudou `package.json`? `docker compose up --build -V` (renova o volume anônimo de `node_modules`).

MySQL no host: `localhost:${DB_PORT_HOST}` (padrão 3306). Root só para migrations/seed/testes;
a API usa `ponto_app`.
Nesta máquina de desenvolvimento o `.env` usa API na **3001** e MySQL na **3307** (3000/3306 ocupadas).

Acessos do seed (senha `demo1234`): `rh@demo.com` (Gestor/RH, web), `ana@demo.com` (só Sede),
`bruno@demo.com` (Sede + Casa).

## Agentes e skills do projeto (`.claude/`)
| Nome | Tipo | Quando usar |
|---|---|---|
| `/verificar` | Skill | Antes de commitar ou abrir/aprovar PR: roda Jest (Docker), build do web, `flutter analyze` e `flutter test`. Aceita `backend`, `web` ou `mobile` |
| `revisor-regras` | Agente (só leitura) | Revisar uma branch/PR contra as regras abaixo (localização e horário no servidor, `registro_ponto` imutável, `empresa_id`, MVP, migrations) |
| `analista-testes` | Agente | Fase 5: transformar as medições com celular (CT-S01–S06) em médias, raio recomendado e tabelas do `docs/relatorio-testes.md` |

Agentes novos só aparecem depois de reiniciar a sessão do Claude Code (`/agents` lista os disponíveis).

## Rotas (base /api)
- Público: `POST /auth/login` · Todos: `POST /auth/logout`, `GET /auth/me`, `GET /health`
- Funcionário (app): `GET /ponto/proximo-tipo`, `POST /ponto`, `GET /ponto/historico`, `GET /ponto/painel`, `GET /ponto/locais`
- Gestor/RH (web): `/empresa` (GET/PUT/DELETE), `/locais` e `/funcionarios` (CRUD), `GET /funcionarios/:id/registros`,
  `GET /registros`, `GET /jornadas`
- Coleção Postman: `docs/postman/ponto-geo.postman_collection.json` (a pasta 8 desativa a empresa: não rode na demo)
- Validação de localização com raios sobrepostos: aceita se estiver dentro de **ao menos um** local (D-013).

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
- Rotas autenticadas: `router.use(autenticar, exigirPerfil(...), escopoEmpresa)`; serviços recebem `req.usuario`/`req.empresaId` e filtram por eles.
- Regras puras (sem banco) ficam em `*.regras.js` e têm teste unitário.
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
│   ├── middlewares/erros.js, autenticacao.js (autenticar, exigirPerfil, escopoEmpresa)
│   ├── modules/
│   │   ├── health/
│   │   ├── auth/      token.js, auth.service.js, auth.routes.js
│   │   ├── ponto/         ponto.regras.js (Haversine/raio, próximo tipo — puro), service, routes (+ /painel)
│   │   ├── jornadas/      jornadas.regras.js (horas, extra, falta, inconsistência — puro), service (painel, quadro)
│   │   ├── empresa/  locais/  funcionarios/   CRUD do Gestor/RH (exclusão lógica)
│   │   └── registros/     batidas da equipe e histórico individual (só leitura)
│   └── utils/{erros,datas,geo,validacao,cnpj}.js   (validacao: intervaloDatas [inicio, fim))
├── db/{migrate.js, seed.js, conexao-admin.js, migrations/*.sql}
└── tests/                          (Jest + Supertest; helpers/db.js limpa o banco de teste)
```

## Fases
- [x] Fase 0 — Fundação (compose, migrations, usuário restrito, seed, health)
- [x] Fase 1 — auth + ponto (Haversine) + testes (84 testes)
- [x] Fase 2 — cadastros, registros, painel, jornadas, Postman (173 testes)
- [ ] Fase 3 — app integrado: código pronto (API real, secure storage, 401 → login), `android/` gerado com
      permissões, `flutter analyze` sem problemas e `flutter test` passando; falta o Android SDK e o teste no celular
- [x] Fase 4 — módulo web (testado no navegador contra a API e o seed)
- [ ] Fase 5 — `docs/relatorio-testes.md` e `docs/demo.md` prontos; faltam os testes com celular (CT-S01–S06:
      calibração do raio, tempo ≤ 3 s, toques ≤ 2, ponta a ponta) e o ensaio da demo

## Pendências conhecidas
Lista completa para a equipe, com passo a passo e responsáveis: [docs/PENDENCIAS.md](docs/PENDENCIAS.md).
- Coordenadas da Sede no seed são **aproximadas**: confirmar no Google Maps e ajustar `SEDE_LAT/SEDE_LNG` no `.env`.
- Nesta máquina o Flutter 3.50.1 está em `C:\Users\kaion\Downloads\flutter_windows_3.50.1-stable\flutter\bin`
  (fora do PATH) e o Android SDK ainda não está instalado.
- O caminho do projeto tem acento (`C:\ponto eletrônico`): o Gradle pode recusar; há `android.overridePathCheck=true`,
  e o plano B é clonar numa pasta sem acento.
