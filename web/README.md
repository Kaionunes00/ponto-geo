# PontoFlex — Módulo web do Gestor/RH

React 19 + Vite + TypeScript + Tailwind 4, com as cores e fontes do Figma (Outfit/Inter, azul `#1A6EFF`, verde `#00C896`).
Só o perfil **Gestor/RH** entra aqui (login com `canal: "web"`); funcionários usam o app.

## Como rodar

Pré-requisito: a API no ar (`docker compose up` na raiz do repositório) e Node 20.19+.

```bash
cd web
npm install
npm run dev        # http://localhost:5173
```

Entre com `rh@demo.com` / `demo1234` (seed de demonstração).

O Vite repassa `/api` para a API (proxy), então não há problema de CORS. A porta da API vem do `API_PORT`
do `.env` da raiz; para outro endereço, use `VITE_API_PROXY=http://host:porta npm run dev`.

| Comando | Para quê |
|---|---|
| `npm run dev` | Servidor de desenvolvimento |
| `npm run typecheck` | Checagem de tipos |
| `npm run build` | Typecheck + build de produção em `dist/` |
| `npm run preview` | Serve o `dist/` (também com o proxy da API) |

## Telas

| Tela | Rota | Requisitos |
|---|---|---|
| Login (só Gestor/RH) | `/login` | RF001, RF002 |
| Registros da equipe (inicial): dia ou período, situação, funcionário | `/` | RF016 |
| Detalhe do funcionário: histórico com coordenadas, precisão e distância + resumo da jornada | `/funcionarios/:id` | RF017 |
| Jornadas: horas, extras, faltas, inconsistências, "só pendências", dias por funcionário | `/jornadas` | RF018, RF019 |
| Funcionários: busca, cadastro com vários locais, edição, desativação | `/funcionarios` | RF004, RF006 |
| Locais autorizados: cadastro com mapa (clique escolhe o ponto, círculo mostra o raio) | `/locais` | RF005, RNF009 |
| Empresa: nome, CNPJ (com validação), endereço; desativação | `/empresa` | RF003 |

Todas as telas têm os estados de carregando, vazio ("Nenhum registro no período.") e erro
("Não foi possível conectar ao servidor." com "Tentar de novo").

## Decisões
- **Sessão em `sessionStorage`**: fecha a aba, sai. Qualquer 401 (token expirado, usuário ou empresa desativados) volta ao login com o motivo.
- **Horários sempre em America/Fortaleza**, independente do fuso do computador.
- **Datas "até" inclusivas na tela**; a API recebe `fim` exclusivo (dia seguinte), como em `docs/decisoes.md` (D-003).
- **Mapa com Leaflet + OpenStreetMap** (sem chave de API). É só uma ajuda visual: quem valida a batida é o servidor.
- Filtros da tela de Registros ficam na URL, para dar para compartilhar e voltar.

## Estrutura
```
src/
├── api/          cliente.ts (fetch + token + 401), tipos.ts, useCarregar.ts
├── auth/         AuthContext.tsx (login, logout, sessão)
├── componentes/  ui.tsx (botão, campo, cartão, tabela, modal, estados), Layout, TabelaRegistros, MapaLocal, Confirmar
├── paginas/      Login, Registros, FuncionarioDetalhe, Jornadas, Funcionarios, Locais, Empresa
└── util/         formatar.ts (datas, durações, CNPJ, rótulos)
```
