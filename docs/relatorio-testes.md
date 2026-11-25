# Relatório de Testes — Sistema de Ponto por Geolocalização

Base para o Relatório de Testes da disciplina (Engenharia de Software, UFC Sobral, 2026.2).
Casos derivados do [CONTEXTO](CONTEXTO.md), seção 17, e dos requisitos RF/RNF.

| Item | Valor |
|---|---|
| Versão testada | `main`, commit da Fase 4 (`cb4c117`) + este relatório |
| Data da execução | 25/11/2026 |
| Responsável pela execução | _a preencher_ |
| Situação geral | Back-end e módulo web **aprovados**; testes de sistema com celular **pendentes** (seção 7) |

## 1. Ambiente

| Componente | Versão / configuração |
|---|---|
| Sistema operacional | Windows 11, Docker Desktop (Compose v5) |
| Banco | MySQL 8.4 em contêiner, fuso fixo −03:00 (America/Fortaleza) |
| API | Node.js 20 (contêiner), Express 5 |
| Testes automatizados | Jest 30 + Supertest 7, banco separado `ponto_geo_test` |
| Módulo web | React 19 + Vite 8, navegador Chromium (painel do app de desenvolvimento) |
| Dados | Seed de demonstração (`backend/db/seed.js`): 1 empresa, 1 Gestor/RH, 2 funcionários, 2 locais, 3 semanas de batidas |
| Ambiente subido do zero | `docker compose down -v` + `docker compose up --build` (volume novo): migrations e seed aplicados sem erro |

## 2. Resumo

| Nível | Casos | Passaram | Falharam | Pendentes | Evidência |
|---|---|---|---|---|---|
| Unitário (regras puras) | 51 | 51 | 0 | 0 | [jest-2026-11-25.txt](evidencias/jest-2026-11-25.txt) |
| Integração / API (Jest + Supertest) | 122 | 122 | 0 | 0 | [jest-2026-11-25.txt](evidencias/jest-2026-11-25.txt) |
| Módulo web (manual, navegador) | 12 | 12 | 0 | 0 | Seção 5 |
| Desempenho do servidor | 1 | 1 | 0 | 0 | Seção 6 |
| Sistema com celular real | 6 | — | — | **6** | Seção 7 (protocolo pronto) |
| **Total** | **192** | **186** | **0** | **6** | |

Suítes automatizadas: 9 suítes, 173 testes, 173 passando, tempo total de 14,7 s.

| Suíte | Testes | O que cobre |
|---|---|---|
| `utils.test.js` | 9 | Haversine com pontos conhecidos, datas no fuso de Fortaleza |
| `ponto.regras.test.js` | 15 | Dentro/fora/borda do raio, 2 locais, raios sobrepostos, próximo tipo |
| `jornadas.regras.test.js` | 27 | Horas com e sem intervalo, dia em andamento, extra, falta, inconsistência, CNPJ |
| `health.test.js` | 4 | Saúde da API, relógio do servidor, formato de erro |
| `imutabilidade.test.js` | 6 | Usuário MySQL da aplicação sem UPDATE/DELETE em `registro_ponto` |
| `auth.test.js` | 21 | Login por perfil e canal, senha errada, inativo, token expirado/falso, logout |
| `ponto.test.js` | 29 | Batida aceita/recusada, horário do servidor, validações, próximo tipo, histórico, locais |
| `cadastros.test.js` | 46 | Empresa, locais e funcionários: CRUD, duplicidade, `LOCAL_EM_USO`, isolamento, 403 |
| `consultas.test.js` | 16 | Registros da equipe, histórico individual, painel do app, quadro de jornadas |

## 3. Testes unitários (Jest)

| ID | Caso | Entrada | Resultado esperado | Resultado |
|---|---|---|---|---|
| CT-U01 | Haversine com pontos conhecidos | 1° de latitude; Sobral → Fortaleza | ≈ 111.195 m; ≈ 204 km | ✅ Passou |
| CT-U02 | Dentro do raio | Ponto a 30 m da Sede (raio 100 m) | ACEITO, distância ≈ 30 m | ✅ Passou |
| CT-U03 | Fora do raio | Ponto a 450 m da Sede | RECUSADO, distância ≈ 450 m | ✅ Passou |
| CT-U04 | Borda exata | `distância == raio` | ACEITO | ✅ Passou |
| CT-U05 | 1 cm além da borda | `distância == raio + 0,01 m` | RECUSADO | ✅ Passou |
| CT-U06 | Funcionário com 2 locais, dentro de um só | Ponto na Casa | ACEITO, local = Casa | ✅ Passou |
| CT-U07 | Fora dos 2 locais | 300 m da Casa | RECUSADO, local = mais próximo | ✅ Passou |
| CT-U08 | Raios sobrepostos (RF010) | Fora do raio pequeno do mais próximo, dentro do raio grande de outro | ACEITO no local que contém o ponto | ✅ Passou |
| CT-U09 | Próximo tipo em cada estado do dia | Última aceita: nenhuma, ENTRADA, … SAIDA | ENTRADA → INICIO_INT. → FIM_INT. → SAIDA → ENTRADA | ✅ Passou |
| CT-U10 | Horas com intervalo | 08–12 e 13–17 | 8h | ✅ Passou |
| CT-U11 | Horas sem intervalo | 08:00–14:30 | 6h30 | ✅ Passou |
| CT-U12 | Dia em andamento | ENTRADA 08:00, agora 10:15 | 2h15, EM_ANDAMENTO | ✅ Passou |
| CT-U13 | Hora extra | 9h30 com carga de 8h | Extra de 1h30 | ✅ Passou |
| CT-U14 | Sem carga cadastrada | 12h trabalhadas, carga nula | Sem hora extra | ✅ Passou |
| CT-U15 | Falta | Dia útil passado sem batida aceita | FALTA | ✅ Passou |
| CT-U16 | Inconsistência: sequência incompleta | ENTRADA sem SAIDA | INCOMPLETO, inconsistente | ✅ Passou |
| CT-U17 | Inconsistência: fora de ordem | SAIDA antes da ENTRADA | INCOMPLETO | ✅ Passou |
| CT-U18 | Inconsistência: tentativa recusada | Recusa + dia completo | OK, mas inconsistente | ✅ Passou |
| CT-U19 | Falta só a partir do início do funcionário | Período antes do cadastro | Sem falta | ✅ Passou |
| CT-U20 | Validação de CNPJ | Com/sem máscara; dígitos errados; repetidos | Válido / inválido | ✅ Passou |

## 4. Testes de API (Jest + Supertest, banco de teste)

| ID | Caso (CONTEXTO §17) | Resultado esperado | Resultado |
|---|---|---|---|
| CT-A01 | Funcionário entra pelo app | 200 com token e usuário (sem `senha_hash`) | ✅ Passou |
| CT-A02 | Gestor/RH entra pelo web | 200 | ✅ Passou |
| CT-A03 | Funcionário no web | 403 `PERFIL_CANAL_INCOMPATIVEL` | ✅ Passou |
| CT-A04 | Gestor/RH no app | 403 `PERFIL_CANAL_INCOMPATIVEL` | ✅ Passou |
| CT-A05 | Senha errada / e-mail inexistente | 401 `CREDENCIAIS_INVALIDAS` (mesma resposta nos dois) | ✅ Passou |
| CT-A06 | Usuário desativado | Login 403 `USUARIO_INATIVO`; token antigo 401 na hora | ✅ Passou |
| CT-A07 | Token expirado | 401, mensagem "sessão expirou" | ✅ Passou |
| CT-A08 | Token assinado com outro segredo | 401 | ✅ Passou |
| CT-A09 | Batida dentro do raio | 201 ACEITO, gravada, horário do servidor (±10 s), fuso −03:00 | ✅ Passou |
| CT-A10 | Batida fora do raio | 201 RECUSADO, **gravada**, distância ≈ 450 m | ✅ Passou |
| CT-A11 | Cliente envia horário | Horário ignorado; vale o do servidor (RNF002) | ✅ Passou |
| CT-A12 | Coordenadas inválidas (lat 91, lng −181, texto) | 400 `VALIDACAO`, nada gravado | ✅ Passou |
| CT-A13 | Sem local ativo vinculado | 422 `SEM_LOCAL_VINCULADO`, nada gravado | ✅ Passou |
| CT-A14 | Sem token | 401, nada gravado | ✅ Passou |
| CT-A15 | Banco impede UPDATE/DELETE/TRUNCATE em `registro_ponto` | Erro de permissão do MySQL | ✅ Passou |
| CT-A16 | Funcionário tentando ver dados de outro | 403 `ACESSO_NEGADO` | ✅ Passou |
| CT-A17 | Gestor de outra empresa | 404 (não enxerga dados de outra empresa) | ✅ Passou |
| CT-A18 | E-mail duplicado | 409 `DUPLICADO` no campo `email` | ✅ Passou |
| CT-A19 | Matrícula duplicada | 409 `DUPLICADO` no campo `matricula`, sem usuário órfão | ✅ Passou |
| CT-A20 | Excluir local com vínculo | 409 `LOCAL_EM_USO` listando os funcionários | ✅ Passou |
| CT-A21 | Excluir local livre | 204, `ativo = false` (exclusão lógica) | ✅ Passou |
| CT-A22 | Desativar funcionário | 204, perde o acesso, registros ficam | ✅ Passou |
| CT-A23 | Desativar empresa | Todos da empresa perdem o acesso; outra empresa não é afetada | ✅ Passou |
| CT-A24 | Histórico `[inicio, fim)` | `fim` exclusivo, mais recente primeiro, só os próprios | ✅ Passou |
| CT-A25 | Painel de outubro/2026 (dados fixos) | 29h30 no mês, 1h30 extra, 18 faltas, 2 inconsistências | ✅ Passou |
| CT-A26 | Quadro de jornadas e "só pendências" | Totais por funcionário; filtra quem está em dia | ✅ Passou |

Lista completa, com o nome de cada teste: [evidencias/jest-2026-11-25.txt](evidencias/jest-2026-11-25.txt).
Coleção Postman com as 25 rotas: [postman/ponto-geo.postman_collection.json](postman/ponto-geo.postman_collection.json).

## 5. Módulo web (manual, navegador, contra a API e o seed)

| ID | Caso | Resultado esperado | Resultado |
|---|---|---|---|
| CT-W01 | Funcionária (`ana@demo.com`) tenta entrar no web | Mensagem "Funcionários registram o ponto pelo aplicativo no celular." | ✅ Passou |
| CT-W02 | Gestor/RH entra | Vai para "Batidas de hoje" | ✅ Passou |
| CT-W03 | Registros do dia | Aceitas e recusadas, recusa destacada com a distância | ✅ Passou |
| CT-W04 | Jornadas → "Ver dias" | Falta (19/11), incompleto (16/11), recusa (23/11) e extras visíveis | ✅ Passou |
| CT-W05 | Novo local vazio | Erros por campo (nome, endereço, latitude, longitude) | ✅ Passou |
| CT-W06 | Novo local com mapa | Ponto e círculo do raio no mapa; local salvo e listado | ✅ Passou |
| CT-W07 | Novo funcionário com matrícula repetida | Erro no campo matrícula | ✅ Passou |
| CT-W08 | Novo funcionário vinculado ao local novo | Salvo, aparece com o local | ✅ Passou |
| CT-W09 | Batida do funcionário novo (API, como o app faz) | 201 ACEITO a 40 m; aparece em "Batidas de hoje" | ✅ Passou |
| CT-W10 | Excluir local em uso | Bloqueado, lista quem desvincular com link | ✅ Passou |
| CT-W11 | Detalhe do funcionário | Histórico com coordenadas, precisão, distância e resumo | ✅ Passou |
| CT-W12 | Empresa | CNPJ com máscara; dados salvos | ✅ Passou |

CT-W09 cobre o fluxo principal da Fase 4 (cadastrar local → vincular funcionário → bater ponto → ver no web), com a
batida feita pela API porque o app ainda não estava instalado num aparelho. Repetir com o app na Seção 7 (CT-S06).

## 6. Desempenho do servidor (RNF007, parte do servidor)

30 chamadas seguidas a `POST /api/ponto` (validação Haversine + gravação), na mesma máquina da API:

| Medida | Valor |
|---|---|
| Respostas | 30 × HTTP 201 |
| Mínimo | 12 ms |
| Mediana (p50) | 16 ms |
| p95 | 43 ms |
| Máximo | 62 ms |

O servidor usa menos de 2% da meta de 3 s. O tempo total no celular (leitura do GPS + rede) é medido no CT-S04.

## 7. Testes de sistema com celular real (PENDENTES)

Pré-requisitos: app instalado em um Android (Fase 3), API acessível pelo IP do PC, Sede com a coordenada real.
Registre em cada linha a data, o aparelho e o resultado. Anexe capturas de tela em `docs/evidencias/`.

### CT-S01 a CT-S03 — Calibração do raio (maior risco técnico do projeto)

Para cada raio, bata o ponto 5 vezes em cada posição e anote a precisão informada (`± m`) e a distância calculada.
Ajuste o raio da Sede na tela **Locais** entre uma rodada e outra.

| ID | Raio | Posição | Batidas aceitas / 5 | Precisão média (m) | Distância média (m) | Observação |
|---|---|---|---|---|---|---|
| CT-S01 | 50 m | Dentro do prédio (sala de aula) | | | | |
| CT-S01 | 50 m | Ao ar livre, na frente do prédio | | | | |
| CT-S02 | 100 m | Dentro do prédio | | | | |
| CT-S02 | 100 m | Ao ar livre | | | | |
| CT-S02 | 100 m | Fora, a ~200 m (deve recusar) | | | | |
| CT-S03 | 200 m | Dentro do prédio | | | | |
| CT-S03 | 200 m | Fora, a ~400 m (deve recusar) | | | | |

**Critério:** o raio padrão recomendado é o menor que aceita 5/5 dentro do prédio e ainda recusa 5/5 a 2× o raio.
Raio escolhido: _____ m.

### CT-S04 — Tempo do registro (meta ≤ 3 s, RNF007)

Cronometre do toque em "Confirmar" até aparecer o comprovante. 10 medições, Wi-Fi estável.

| Medição | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | Média | Máx. |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Tempo (s) | | | | | | | | | | | | |

Resultado: ☐ Passou (máximo ≤ 3 s) ☐ Falhou

### CT-S05 — Toques até a batida (meta ≤ 2, RNF008)

Com o app aberto e logado: toque 1 = "Registrar …" na tela inicial; toque 2 = "Confirmar". Contar os toques reais.

| Situação | Toques | Resultado |
|---|---|---|
| Tipo sugerido correto | | |
| Trocar o tipo antes de bater (fora da meta, por definição) | | |

### CT-S06 — Fluxo completo de ponta a ponta

| Passo | Esperado | Resultado |
|---|---|---|
| Gestor cadastra local e funcionário no web | Salvos | |
| Funcionário entra no app (1ª vez pede permissão de localização) | Aceita a permissão, vai para o início | |
| Bate o ponto dentro do raio | Comprovante com o horário do servidor e o local | |
| Bate o ponto fora do raio | Tela de recusa com a distância e o raio | |
| Histórico e Painel do app | Mostram as 2 batidas e as horas | |
| Gestor atualiza "Registros" no web | Vê a aceita e a recusada | |
| Gestor desativa o funcionário; ele tenta usar o app | Volta ao login com "Seu acesso está desativado" | |

## 8. Rastreabilidade (requisito → casos)

| Requisito | Casos |
|---|---|
| RF001 Autenticar por perfil e canal | CT-A01–A05, CT-W01, CT-W02 |
| RF002 Encerrar sessão | `auth.test.js` (logout 204) |
| RF003 Manter empresa | `cadastros.test.js` (/api/empresa), CT-A23, CT-W12 |
| RF004 / RF006 Funcionários e vínculo de locais | CT-A18, CT-A19, CT-A22, CT-W07, CT-W08 |
| RF005 Locais autorizados | CT-A20, CT-A21, CT-W05, CT-W06, CT-W10 |
| RF007 / RF008 Permissão, GPS e precisão | CT-S06 (pendente) |
| RF009 Tipo de marcação e sugestão | CT-U09, `ponto.test.js` (próximo tipo) |
| RF010 / RF011 Validação e recusa com distância | CT-U02–U08, CT-A09, CT-A10 |
| RF012 Auditoria em todo registro | CT-A09, CT-A10, CT-A24, CT-W03, CT-W11 |
| RF013 Histórico do funcionário | CT-A24 |
| RF014 / RF015 Painel, extras e faltas | CT-A25 |
| RF016 / RF017 Batidas da equipe e histórico individual | `consultas.test.js`, CT-W03, CT-W11 |
| RF018 / RF019 Horas, extras, faltas, inconsistências | CT-U10–U19, CT-A25, CT-A26, CT-W04 |
| RNF001 Validação só no back-end | CT-A09–A12 (o app só envia coordenadas) |
| RNF002 Horário do servidor | CT-A09, CT-A11 |
| RNF003 Registro imutável | CT-A15 |
| RNF004 Hash, JWT com expiração | CT-A01 (bcrypt no cadastro), CT-A07, CT-A08 |
| RNF005 Privacidade (só os próprios dados) | CT-A16, CT-A17, CT-A24 |
| RNF007 Registro em até 3 s | Seção 6 (servidor), CT-S04 (pendente) |
| RNF008 No máximo 2 toques | CT-S05 (pendente) |
| RNF009 Raio configurável | CT-W06, CT-S01–S03 (pendente) |
| RNF010 Docker | Seção 1 (ambiente subido do zero) |

## 9. Defeitos encontrados e corrigidos durante o desenvolvimento

| # | Onde | Defeito | Correção |
|---|---|---|---|
| D1 | App (`http_api_service.dart`) | Senha errada aparecia como "Sua sessão expirou" (todo 401 era tratado como sessão expirada) | O 401 do login mostra a mensagem do servidor ("E-mail ou senha incorretos.") |
| D2 | Back-end (`utils/geo.js`) | Função de deslocamento usada no seed e nos testes tinha 0,1% de diferença em relação ao Haversine | Mesmo raio da Terra nas duas funções |
| D3 | Ambiente | Recarga automática da API não funcionava no Docker do Windows | `nodemon --legacy-watch` |
| D4 | Web (formulários) | Mensagem "Dados inválidos." ficava na tela depois de corrigir os campos | Limpa ao editar |
| D5 | Web (mapa) | Erro no console ao fechar o diálogo do mapa | Cancela o temporizador ao desmontar |
| D6 | Web (Registros) | "Atualizado às" usava o fuso do computador | Sempre America/Fortaleza |

## 10. Limitações conhecidas

- **GPS falso (mock location)**: aceito no MVP, conforme o CONTEXTO §16. A mitigação real (foto) é da Versão 2.
- **Feriados** não são tratados: um feriado em dia útil conta como falta.
- **Precisão do GPS** é guardada para auditoria, mas não entra na regra de aceite (CONTEXTO §10.1).
- A coleção Postman não foi executada pelo newman neste ambiente; as mesmas rotas estão cobertas pelos testes da Seção 4.

## 11. Como reproduzir

```bash
docker compose up --build                       # banco + seed + API
docker compose --profile test run --rm test     # 173 testes automatizados
cd web && npm install && npm run dev            # módulo web em http://localhost:5173
```
