# Sistema de Ponto por Geolocalização

Ponto eletrônico em que a **localização do celular faz parte da validação**: na hora da batida, o app
envia a coordenada GPS e o **servidor** só aceita se o funcionário estiver dentro do raio de um dos locais
autorizados vinculados a ele. Cada registro, aceito ou recusado, guarda os dados de auditoria.

Trabalho final de Engenharia de Software — Engenharia da Computação, UFC Sobral, 2026.2.

| Parte | Tecnologia | Pasta |
|---|---|---|
| API REST | Node.js 20 + Express, MySQL 8, JWT | [`backend/`](backend) |
| App do Funcionário | Flutter (Android) | [`mobile/`](mobile) |
| Módulo Gestor/RH | React + Vite + TypeScript + Tailwind | [`web/`](web) |
| Documentação | Contexto, decisões, referência visual | [`docs/`](docs) |

## Rodando do zero

**Requisitos:** Docker Desktop (com Docker Compose) e Git. Para o módulo web: Node.js 20.19+.
Para o app: Flutter 3.24+ e o Android SDK (Android Studio), com um celular Android ou emulador.

```bash
# 1. Clonar e entrar na pasta
git clone <url-do-repositorio> ponto-geo
cd ponto-geo

# 2. Criar o arquivo de configuração e trocar as senhas
cp .env.example .env            # no PowerShell: Copy-Item .env.example .env

# 3. Subir banco + migrations + seed + API
docker compose up --build
```

Quando aparecer `API do Ponto por Geolocalização ouvindo na porta 3000`:

```bash
curl http://localhost:3000/api/health
# {"status":"ok","db":"ok","hora_servidor":"2026-11-25T10:15:02-03:00"}
```

> **Porta ocupada?** Se o `docker compose up` disser que a porta 3306 ou 3000 já está em uso (um MySQL ou outro
> servidor local), troque `DB_PORT_HOST` e/ou `API_PORT` no `.env` (ex.: 3307 e 3001) e suba de novo.
> O web lê a mesma `API_PORT`; no app, use essa porta no `API_URL`.

### Usuários de demonstração (senha `demo1234`)
| E-mail | Perfil | Onde entra | Locais |
|---|---|---|---|
| `rh@demo.com` | Gestor/RH | Módulo web | — |
| `ana@demo.com` | Funcionária | App | Sede |
| `bruno@demo.com` | Funcionário | App | Sede + Casa (home office) |

O seed cria 3 semanas de batidas **anteriores ao dia em que roda**, com 1 falta, 1 dia incompleto e
1 tentativa recusada. Para recriar os dados (por exemplo, na manhã da apresentação):

```bash
docker compose run --rm migrate npm run db:reset
```

> As coordenadas da Sede no `.env.example` são **aproximadas**. Antes de testar com o celular, pegue a
> coordenada real no Google Maps (clique com o botão direito no local → copiar coordenadas), ajuste
> `SEDE_LAT` e `SEDE_LNG` no `.env` e rode o `db:reset`.

## Módulo web (Gestor/RH)

Com a API no ar, em outro terminal (requer Node 20.19+):

```bash
cd web
npm install
npm run dev
```

Abra http://localhost:5173 e entre com `rh@demo.com` / `demo1234`. Detalhes em [web/README.md](web/README.md).

## App do Funcionário

Veja [mobile/README.md](mobile/README.md) (Flutter + Android).

## Testes

```bash
docker compose --profile test run --rm test
```

Os testes usam o banco `ponto_geo_test` e não mexem nos dados da demonstração.

## Comandos úteis
| Comando | Para quê |
|---|---|
| `docker compose up -d` | Subir em segundo plano |
| `docker compose logs -f api` | Acompanhar a API |
| `docker compose down` | Parar (`down -v` apaga também o banco) |
| `docker compose up --build -V` | Depois de mudar dependências do `package.json` |

## Documentação
- **[docs/PENDENCIAS.md](docs/PENDENCIAS.md) — o que falta fazer, com passo a passo e responsáveis. Comece por aqui.**
- [docs/CONTEXTO.md](docs/CONTEXTO.md) — escopo, requisitos, regras de negócio, modelo de dados, API.
- [docs/decisoes.md](docs/decisoes.md) — decisões técnicas tomadas durante o desenvolvimento.
- [docs/relatorio-testes.md](docs/relatorio-testes.md) — casos de teste, resultados, evidências e rastreabilidade.
- [docs/testes-individuais/](docs/testes-individuais) — testes unitários individuais de cada membro (código e passo a passo).
- [docs/demo.md](docs/demo.md) — roteiro da apresentação de 5 minutos, checklist e plano B.
- [docs/postman/](docs/postman) — coleção Postman com todas as rotas.
- [mobile/README.md](mobile/README.md) e [web/README.md](web/README.md) — como rodar o app e o módulo web.
- [docs/GUIA-DEV.md](docs/GUIA-DEV.md) — guia rápido para quem vai continuar o código: comandos, regras e convenções.
