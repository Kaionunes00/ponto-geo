# Contexto para desenvolvimento — Sistema de Ponto por Geolocalização

> Documento de referência para construir o app (MVP). Reúne tudo o que foi decidido nos documentos do projeto (RFP, Estudo de Viabilidade, Termo de Abertura, Plano de Projeto, Especificação de Requisitos e Lista 1 – Personas) e acrescenta **sugestões de implementação** (marcadas com 💡) onde os documentos não descem a esse nível — API, estrutura de pastas, telas e SQL.
> Pode ser colado como contexto em ferramentas de IA (Claude Code, Cursor etc.) ou salvo na raiz do repositório como `CONTEXT.md` / `CLAUDE.md`.

---

## 1. Resumo do produto

**O que é:** sistema de controle de ponto eletrônico em que a **localização do celular faz parte da validação do registro**. Na hora da batida, o app captura as coordenadas GPS e o **servidor** só aceita o registro se o funcionário estiver dentro do raio de uma área autorizada pela empresa (geofencing).

**Problema que resolve:** o ponto tradicional pressupõe um equipamento fixo em um único endereço. Com unidades diferentes, trabalho externo ou home office, o controle vira planilha e mensagem, e a empresa não consegue comprovar **onde** a batida foi feita.

**Objetivo oficial (RFP):**
> "Desenvolver um sistema de controle de ponto eletrônico que permita aos funcionários registrar suas jornadas de trabalho utilizando a localização do dispositivo, validando a posição no momento da batida para garantir que o registro seja realizado dentro de uma área previamente autorizada pela empresa."

**Cada registro nasce com dados de auditoria:** data, horário (do servidor), tipo de marcação, coordenadas, precisão, local validado, distância e situação (aceito/recusado).

**Contexto:** projeto acadêmico — Engenharia de Software, Engenharia da Computação UFC Sobral, 2026.2. Custo zero.

---

## 2. Equipe

| Pessoa | Papel | Foco técnico |
|---|---|---|
| Gerard Tércio Linhares de Sousa | Gerente do Projeto, PO, Gerente de Configuração, Analista de Requisitos | Prioridades, cronograma, GitHub Projects |
| Guilherme Agapito Lima | Líder técnico Mobile, Dev Flutter, UI/UX | Arquitetura do app, protótipos, PoC do GPS |
| Gustavo Paiva Aragão | Dev Flutter, Testador | Telas de ponto, histórico e painel |
| Luis Felipe Pereira Furtado | Líder técnico Back-End, Dev Node/Express, DevOps | API, validação de coordenadas, Docker, deploy |
| Kaio Vieira Nunes | Dev Node/Express, DBA MySQL, Testador | Modelo de dados, persistência, apoio à API |
| Vitória Emilly Santos Melo | Analista de Qualidade e Testes, Documentação | Plano/relatório de testes, manual de uso |

---

## 3. Prazos que importam agora (calendário da disciplina)

| Data | Entrega |
|---|---|
| **25/11/2026** | Entrega 6 – Projeto do Sistema (arquitetura, modelo de dados, UML) |
| **27/11/2026** | Plano de Teste |
| **02/12/2026** | Apresentação do projeto (MVP rodando) |
| **04/12/2026** | **Código da aplicação** + documentos revisados |

Cronograma do Plano de Projeto (v1.1): implementação mobile e back-end de 03/11 a 27/11; integração de 23/11 a 01/12; testes de sistema de 23/11 a 04/12; implantação, treinamento e apresentação de 30/11 a 04/12.

---

## 4. Escopo

### 4.1 Dentro do MVP
- **App móvel (Funcionário):** login, registro de ponto com GPS, tipo de marcação, histórico de batidas e painel de horas.
- **Módulo web (Gestor/RH):** cadastro de empresa, funcionários e locais autorizados; vínculo funcionário ↔ locais; batidas da equipe; horas extras, faltas e inconsistências.
- **Back-end:** autenticação, validação de geolocalização, registro com auditoria, cálculos de jornada.
- **Trabalho remoto (alternativa A do Estudo de Viabilidade):** um funcionário pode ter **vários locais autorizados** (ex.: sede + residência), cada um com seu raio. A regra de validação não muda, só passa a testar a lista de locais.

### 4.2 Fora do MVP (Versão 2) — não implementar agora
- Validação por foto ou reconhecimento facial.
- Funcionamento offline com sincronização.
- Justificativa de ponto fora do local com aprovação do gestor (alternativa C).
- Perfil "remoto sem restrição geográfica" (alternativa B). Só faz sentido junto com a foto.
- Exportação de relatórios PDF/CSV e integração com folha.
- Alertas automáticos.
- iOS e separação de permissões entre gestor e RH.
- Área por polígono (alternativa D, descartada).

> A arquitetura deve **permitir** incorporar a V2 sem reescrever o MVP (RNF011).

---

## 5. Stack (definida nos documentos)

| Camada | Tecnologia |
|---|---|
| App móvel | **Flutter + Dart**, validado no **Android** |
| Módulo web Gestor/RH | Acessado pelo navegador (Chrome e Firefox). A tecnologia do front web **não foi fixada** nos documentos 💡 sugestão: Flutter Web, para reaproveitar código e equipe |
| Back-end | **Node.js + Express**, API REST, JSON |
| Banco | **MySQL** (Community Edition) |
| Autenticação | **JWT** |
| Containers | **Docker + Docker Compose** (back-end + banco) |
| Testes | **Jest** (back-end), **Postman** (API), testes unitários Flutter |
| Versionamento | Git + GitHub, quadro Kanban no **GitHub Projects** |
| Documentação | Google Docs |

**Processo:** incremental com práticas ágeis (ciclos semanais, reunião semanal, quadro Kanban com colunas A Fazer / Em Andamento / Em Revisão / Concluído). Todo código entra na `main` por **pull request revisado** por alguém da mesma frente.

**Hospedagem:** ainda não decidida (servidor, domínio, publicação na loja ficam "a definir"). No desenvolvimento, tudo roda local em contêineres.

---

## 6. Arquitetura

```
┌──────────── Clientes ─────────────┐
│ GPS do dispositivo                │
│        │ coordenadas              │
│        ▼                          │
│ App móvel (Flutter/Android)       │      Módulo web (navegador)
│ Perfil: Funcionário               │      Perfil: Gestor/RH
└────────────┬──────────────────────┘             │
             │ HTTPS / JSON                       │ HTTPS / JSON
             ▼                                    ▼
┌──────────────── Back-end (Docker) ────────────────────────┐
│                API REST (Node.js + Express)               │
│   ├── Autenticação (JWT)                                  │
│   ├── Cadastros (empresa, funcionários, locais, vínculos) │
│   ├── Registro de Ponto ──► Validação por Geolocalização  │
│   └── Jornadas e Consultas                                │
│                        │                                  │
│                  MySQL (Docker)                           │
└───────────────────────────────────────────────────────────┘
```

**Regras de ouro da arquitetura:**
1. **Os clientes nunca decidem o aceite.** O app só envia coordenadas; a regra do raio fica no servidor (RNF001).
2. **O horário da batida vem do relógio do servidor**, nunca do celular (RNF002).
3. **Registro de ponto é imutável**: nenhum perfil edita nem apaga (RNF003). Exclusão de empresa, funcionário ou local é **lógica** (`ativo = false`).
4. Os clientes não acessam o banco diretamente.
5. O módulo **Jornadas e Consultas** só lê; quem escreve são Cadastros e Registro de Ponto.

---

## 7. Perfis e atores

| Ator | Canal | Pode fazer |
|---|---|---|
| **Funcionário** | Só app móvel | Bater ponto, ver **apenas os próprios** registros e horas |
| **Gestor/RH** | Só módulo web | Cadastros, ver toda a equipe, jornadas. Gestor e RH têm **as mesmas permissões** no MVP |
| **GPS do dispositivo** | — | Ator secundário: fornece coordenadas e precisão |

- O primeiro usuário Gestor/RH e a empresa são criados **na implantação** (seed/script).
- Perfil incompatível com o canal é **bloqueado**: Gestor/RH no app ou Funcionário na web recebe "acesso negado".

---

## 8. Requisitos funcionais (Especificação v1.0)

| ID | Requisito |
|---|---|
| RF001 | Autenticar por e-mail e senha, direcionando cada perfil ao seu módulo (Funcionário → app; Gestor/RH → web) |
| RF002 | Encerrar a sessão |
| RF003 | Manter empresa (CRUD): nome/razão social, CNPJ, endereço da sede |
| RF004 | Manter funcionários (CRUD): nome, matrícula, e-mail e senha inicial, cargo, carga horária diária, dias de trabalho na semana |
| RF005 | Manter locais autorizados (CRUD): nome, tipo (SEDE / UNIDADE / HOME_OFFICE), endereço, latitude, longitude, raio em metros |
| RF006 | Vincular **um ou mais** locais a cada funcionário |
| RF007 | Verificar permissão de localização e GPS ativo antes do registro, pedindo para habilitar |
| RF008 | Registrar o ponto capturando coordenadas e **precisão** da leitura |
| RF009 | Tipo de marcação: ENTRADA, INICIO_INTERVALO, FIM_INTERVALO, SAIDA. O app **sugere o próximo** pela sequência do dia |
| RF010 | Validar no back-end: distância até cada local vinculado; aceita se estiver dentro do raio de **ao menos um** |
| RF011 | Recusar fora de todas as áreas, informando o motivo e a **distância até o local mais próximo** |
| RF012 | Guardar em todo registro, **aceito ou recusado**: data/hora do servidor, tipo, coordenadas, precisão, local considerado, distância e situação |
| RF013 | Histórico do funcionário em ordem cronológica, com filtro por período |
| RF014 | Painel do funcionário: horas trabalhadas no dia, na semana e no mês |
| RF015 | Horas extras e possíveis faltas para o funcionário |
| RF016 | Gestor/RH vê as batidas de todos, com filtro por data/período e situação |
| RF017 | Gestor/RH consulta o histórico individual de um funcionário por período |
| RF018 | Calcular horas trabalhadas e horas extras em relação à carga contratada |
| RF019 | Identificar faltas (dia de trabalho sem batida aceita) e inconsistências (sequência incompleta ou tentativas recusadas) |

### 8.1 Requisitos propostos na Lista 1 (Personas) — ainda **não aprovados**
Entram só se a equipe aprovar pelo controle de mudanças. São baratos e melhoram a segurança.

| ID | Proposta | Versão sugerida |
|---|---|---|
| RF020 | Gestor/RH redefine a senha de um funcionário (gera senha provisória) | MVP |
| RF021 | Troca obrigatória da senha provisória no primeiro acesso | MVP |
| RF022 | Bloqueio temporário após 5 tentativas de login sem sucesso | MVP |
| RF023 | Aviso de privacidade no primeiro acesso (quando a localização é coletada e quem vê) | MVP |
| RF024 | Invalidar sessões ativas quando o funcionário é desativado | MVP |
| RF025 | Endereço de local HOME_OFFICE visível só para Gestor/RH | MVP |
| RF026 | Recuperação de senha por e-mail | V2 |

---

## 9. Requisitos não funcionais

| ID | Requisito | Categoria |
|---|---|---|
| RNF001 | Validação da localização **só no back-end** | Segurança |
| RNF002 | Horário do registro = relógio do servidor | Integridade |
| RNF003 | Registros de ponto não podem ser alterados nem excluídos | Auditabilidade |
| RNF004 | JWT com expiração, senha com **hash**, HTTPS | Segurança |
| RNF005 | Localização capturada **só no momento da batida**, sem rastreamento contínuo; cada funcionário vê só os próprios dados (LGPD) | Privacidade |
| RNF006 | App Android; web em Chrome e Firefox | Compatibilidade |
| RNF007 | Registro completo (envio + validação) em **até 3 s** com conexão estável | Desempenho |
| RNF008 | Bater o ponto com **no máximo 2 toques** após o login | Usabilidade |
| RNF009 | Raio configurável por local | Confiabilidade |
| RNF010 | Back-end e banco em Docker | Portabilidade |
| RNF011 | Arquitetura modular, pronta para a V2 | Manutenibilidade |

---

## 10. Regras de negócio detalhadas

### 10.1 Validação da localização (UC06) — o coração do sistema
1. Receber `{tipo, latitude, longitude, precisao_metros}` com token válido.
2. Identificar o funcionário pelo token e buscar os locais **ativos** vinculados a ele.
3. Para cada local, calcular a distância pela **fórmula de Haversine**.
4. Escolher o local de **menor distância**.
5. Se `distancia <= raio_metros` desse local → **ACEITO**. Senão → **RECUSADO**.
6. Gravar o registro **nos dois casos**, com `data_hora_servidor = NOW()` do servidor, `local_id` do mais próximo e `distancia_metros`.
7. Responder ao app com situação, local, distância e horário.

Erros: token inválido ou expirado → 401, sem gravar. Coordenadas inválidas (lat fora de −90..90, lng fora de −180..180) → 400, sem gravar. Funcionário sem local vinculado → erro de negócio, sem gravar.

```js
// Haversine — distância em metros
function haversine(lat1, lon1, lat2, lon2) {
  const R = 6371000; // raio da Terra em metros
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 +
            Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}
```

> A precisão do GPS é **guardada** para auditoria, mas **não entra** na regra de aceite no MVP. Se quiserem, é uma melhoria a discutir.

### 10.2 Sequência do tipo de marcação (RF009)
Sequência esperada no dia: `ENTRADA → INICIO_INTERVALO → FIM_INTERVALO → SAIDA`.
- O app sugere o próximo tipo com base na **última batida aceita do dia**. Sem batidas no dia, sugere ENTRADA.
- O funcionário pode **trocar** o tipo sugerido antes de confirmar.
- Uma sequência fora da ordem **não é bloqueada**: ela vira **inconsistência** no painel do Gestor/RH.

### 10.3 Cálculo de horas (RF014, RF018)
- Considera **só batidas ACEITAS**.
- Horas do dia = `(INICIO_INTERVALO − ENTRADA) + (SAIDA − FIM_INTERVALO)`. Sem intervalo: `SAIDA − ENTRADA`.
- Dia em andamento (sem SAIDA): mostrar como **parcial** (até agora).
- **Hora extra** = horas do dia − `carga_horaria_diaria`, quando o resultado for positivo.
- Funcionário sem carga horária cadastrada: não calcula hora extra e sinaliza "cadastro incompleto".

### 10.4 Falta e inconsistência (RF019)
- **Falta:** dia que está em `dias_trabalho` do funcionário, já passado, **sem nenhuma batida aceita**.
- **Inconsistência:** sequência incompleta (ex.: ENTRADA sem SAIDA, intervalo aberto), ordem fora da sequência, ou **tentativas recusadas** no dia.

### 10.5 Cadastros
- E-mail e matrícula **únicos**.
- Funcionário precisa de **pelo menos um local** vinculado, senão não salva.
- Um local **vinculado a funcionários não pode ser excluído**: o sistema lista quem precisa ser desvinculado antes.
- Mudar o raio vale **só para os registros seguintes**.
- Todas as exclusões são lógicas (`ativo = false`). Funcionário desativado perde o acesso, mas os registros ficam.
- CNPJ com validação de formato.

---

## 11. Modelo de dados (MySQL)

Tabelas: `empresa`, `usuario`, `funcionario`, `local_autorizado`, `funcionario_local`, `registro_ponto`.

💡 DDL sugerida, fiel ao modelo lógico da Especificação:

```sql
CREATE TABLE empresa (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  nome          VARCHAR(150) NOT NULL,
  cnpj          CHAR(14)     NOT NULL UNIQUE,
  endereco_sede VARCHAR(255) NOT NULL,
  ativo         BOOLEAN      NOT NULL DEFAULT TRUE,
  criado_em     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE usuario (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  empresa_id  INT          NOT NULL,
  nome        VARCHAR(150) NOT NULL,
  email       VARCHAR(150) NOT NULL UNIQUE,
  senha_hash  VARCHAR(255) NOT NULL,
  perfil      ENUM('FUNCIONARIO','GESTOR_RH') NOT NULL,
  ativo       BOOLEAN      NOT NULL DEFAULT TRUE,
  criado_em   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (empresa_id) REFERENCES empresa(id)
);

CREATE TABLE funcionario (
  id                    INT AUTO_INCREMENT PRIMARY KEY,
  usuario_id            INT          NOT NULL UNIQUE,
  matricula             VARCHAR(30)  NOT NULL UNIQUE,
  cargo                 VARCHAR(100) NOT NULL,
  carga_horaria_diaria  DECIMAL(4,2) NOT NULL,          -- ex.: 8.00
  dias_trabalho         VARCHAR(20)  NOT NULL,          -- ex.: 'SEG,TER,QUA,QUI,SEX'
  FOREIGN KEY (usuario_id) REFERENCES usuario(id)
);

CREATE TABLE local_autorizado (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  empresa_id   INT           NOT NULL,
  nome         VARCHAR(100)  NOT NULL,
  tipo         ENUM('SEDE','UNIDADE','HOME_OFFICE') NOT NULL,
  endereco     VARCHAR(255)  NOT NULL,
  latitude     DECIMAL(10,7) NOT NULL,
  longitude    DECIMAL(10,7) NOT NULL,
  raio_metros  INT           NOT NULL CHECK (raio_metros > 0),
  ativo        BOOLEAN       NOT NULL DEFAULT TRUE,
  FOREIGN KEY (empresa_id) REFERENCES empresa(id)
);

CREATE TABLE funcionario_local (
  funcionario_id INT NOT NULL,
  local_id       INT NOT NULL,
  PRIMARY KEY (funcionario_id, local_id),
  FOREIGN KEY (funcionario_id) REFERENCES funcionario(id),
  FOREIGN KEY (local_id)       REFERENCES local_autorizado(id)
);

CREATE TABLE registro_ponto (
  id                  BIGINT AUTO_INCREMENT PRIMARY KEY,
  funcionario_id      INT           NOT NULL,
  tipo                ENUM('ENTRADA','INICIO_INTERVALO','FIM_INTERVALO','SAIDA') NOT NULL,
  data_hora_servidor  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  latitude            DECIMAL(10,7) NOT NULL,
  longitude           DECIMAL(10,7) NOT NULL,
  precisao_metros     DECIMAL(8,2)  NULL,
  local_id            INT           NULL,      -- local mais próximo considerado
  distancia_metros    DECIMAL(10,2) NULL,
  situacao            ENUM('ACEITO','RECUSADO') NOT NULL,
  FOREIGN KEY (funcionario_id) REFERENCES funcionario(id),
  FOREIGN KEY (local_id)       REFERENCES local_autorizado(id),
  INDEX idx_func_data (funcionario_id, data_hora_servidor)
);
```

💡 Para garantir a imutabilidade (RNF003) também no banco, o usuário MySQL da aplicação pode ter só `SELECT, INSERT` em `registro_ponto`, sem `UPDATE` e sem `DELETE`.

💡 Fixe o fuso: o servidor e o MySQL em `America/Fortaleza` (UTC−3), ou guarde em UTC e converta na exibição. Decidam um e documentem.

---

## 12. API REST 💡 (proposta — os documentos não detalham as rotas)

Base: `/api`. JSON. Autenticação: `Authorization: Bearer <jwt>`. O token carrega `usuario_id`, `perfil` e `empresa_id`.

### Autenticação
| Método | Rota | Perfil | Uso |
|---|---|---|---|
| POST | `/auth/login` | público | `{email, senha, canal: "app"|"web"}` → `{token, usuario}`. Rejeita perfil incompatível com o canal |
| POST | `/auth/logout` | todos | Encerra a sessão |
| GET | `/auth/me` | todos | Dados do usuário logado |

### Funcionário (app)
| Método | Rota | Uso |
|---|---|---|
| GET | `/ponto/proximo-tipo` | Tipo sugerido para a próxima batida |
| POST | `/ponto` | `{tipo, latitude, longitude, precisao_metros}` → `{situacao, local, distancia_metros, data_hora_servidor}` |
| GET | `/ponto/historico?inicio=&fim=` | Batidas próprias, agrupadas por dia |
| GET | `/ponto/painel?mes=YYYY-MM` | Horas dia/semana/mês, extras, faltas |

### Gestor/RH (web)
| Método | Rota | Uso |
|---|---|---|
| GET/PUT/DELETE | `/empresa` | Dados da empresa (DELETE = exclusão lógica) |
| GET/POST | `/funcionarios` | Listar (busca `?q=`) / criar (com `locais: [ids]`) |
| GET/PUT/DELETE | `/funcionarios/:id` | Detalhe / editar dados e locais / desativar |
| GET/POST | `/locais` | Listar / criar |
| GET/PUT/DELETE | `/locais/:id` | Detalhe (com funcionários vinculados) / editar / desativar (bloqueia se houver vínculo) |
| GET | `/registros?data=&inicio=&fim=&situacao=&funcionario_id=` | Batidas da equipe |
| GET | `/funcionarios/:id/registros?inicio=&fim=` | Histórico individual com coordenadas e distância |
| GET | `/jornadas?inicio=&fim=&so_pendencias=true` | Resumo: horas, extras, faltas e inconsistências por funcionário |

**Middlewares:** `autenticar` (valida o JWT), `exigirPerfil('GESTOR_RH' | 'FUNCIONARIO')` e `escopoEmpresa`, que filtra tudo por `empresa_id` do token.

**Formato de erro:** `{ "erro": "codigo", "mensagem": "texto para o usuário" }`. Códigos úteis: `FORA_DA_AREA`, `SEM_LOCAL_VINCULADO`, `CREDENCIAIS_INVALIDAS`, `PERFIL_CANAL_INCOMPATIVEL`, `USUARIO_INATIVO`, `DUPLICADO`, `LOCAL_EM_USO`.

> Uma batida recusada **não é erro HTTP**: responda 201 com `situacao: "RECUSADO"`, porque o registro foi gravado.

---

## 13. Telas

### App móvel (Funcionário)
1. **Login:** e-mail, senha, botão "Entrar", mensagens de erro.
2. **Início / Registrar ponto:** botão grande "Registrar ponto", tipo sugerido (trocável), data e hora atuais, última batida do dia. **No máximo 2 toques** para bater.
3. **Comprovante:** data, hora do servidor, tipo e local validado.
4. **Recusa:** motivo e distância até o local mais próximo, com "Tentar novamente".
5. **Permissão / GPS:** pede permissão ou ativação. Se a permissão foi negada de vez, orienta a abrir as configurações.
6. **Histórico:** batidas agrupadas por dia, seletor de período e recusadas destacadas.
7. **Meu painel:** cartões de horas do dia, da semana e do mês; indicadores de extras e faltas; lista de dias, com toque abrindo o dia.
8. 💡 (se RF023 for aprovado) **Aviso de privacidade** no primeiro acesso.

### Módulo web (Gestor/RH)
1. **Login.**
2. **Registros (inicial):** batidas do dia da equipe e filtros de data, período, funcionário e situação.
3. **Detalhe do funcionário:** histórico com coordenadas, precisão e distância.
4. **Jornadas:** quadro-resumo por funcionário (horas, extras, faltas, inconsistências) e filtro "só pendências".
5. **Funcionários:** lista com busca; formulário com seleção múltipla de locais; desativar.
6. **Locais autorizados:** lista; formulário (nome, tipo, endereço, latitude, longitude, raio em metros); excluir bloqueado se houver vínculo.
7. **Empresa:** formulário com nome, CNPJ e endereço.

Mensagens de falha de conexão em todas as telas: "Não foi possível conectar ao servidor". Estados vazios: "Nenhum registro no período".

---

## 14. Casos de uso (resumo)

| ID | Caso de uso | Ator | Requisitos |
|---|---|---|---|
| UC01 | Autenticar no sistema | Funcionário, Gestor/RH | RF001, RF002 |
| UC02 | Manter dados da empresa | Gestor/RH | RF003 |
| UC03 | Manter funcionários | Gestor/RH | RF004, RF006 |
| UC04 | Manter locais autorizados | Gestor/RH | RF005, RF006 |
| UC05 | Registrar ponto (inclui UC06) | Funcionário, GPS | RF007–RF012 |
| UC06 | Validar localização | back-end | RF010–RF012 |
| UC07 | Consultar histórico de batidas | Funcionário | RF013 |
| UC08 | Acompanhar painel de horas | Funcionário | RF014, RF015, RF018, RF019 |
| UC09 | Consultar batidas da equipe | Gestor/RH | RF016, RF017 |
| UC10 | Acompanhar jornadas e inconsistências | Gestor/RH | RF018, RF019 |

**Fluxo-chave UC05 (Registrar ponto):**
1. O funcionário toca em "Registrar ponto".
2. O app checa a permissão e o GPS (A1: se faltar, pede e volta).
3. O app sugere o tipo e o funcionário confirma ou troca.
4. O app lê a coordenada e a precisão.
5. O app envia ao back-end.
6. O back-end valida (UC06).
7. O app mostra o comprovante.

Exceções:
- E1: fora da área → grava como recusado e mostra a distância.
- E2: GPS não respondeu a tempo → nada é enviado.
- E3: sem internet → informa que **não registrou**. Não existe modo offline no MVP.
- E4: permissão negada de vez → orienta abrir as configurações.

---

## 15. Estrutura de repositório 💡

```
ponto-geo/
├── backend/
│   ├── src/
│   │   ├── app.js / server.js
│   │   ├── config/            # env, conexão MySQL
│   │   ├── middlewares/       # autenticar, exigirPerfil, escopoEmpresa, erros
│   │   ├── modules/
│   │   │   ├── auth/          # routes, controller, service
│   │   │   ├── empresa/
│   │   │   ├── funcionarios/
│   │   │   ├── locais/
│   │   │   ├── ponto/         # registro + validacao (haversine)
│   │   │   └── jornadas/      # cálculos de horas, faltas, inconsistências
│   │   └── utils/
│   ├── db/
│   │   ├── migrations/        # DDL da seção 11
│   │   └── seeds/             # empresa + 1º Gestor/RH + locais de teste
│   ├── tests/                 # Jest
│   ├── Dockerfile
│   └── .env.example
├── mobile/                    # Flutter (app do Funcionário)
│   └── lib/
│       ├── core/              # api client, auth storage, tema
│       ├── features/
│       │   ├── auth/
│       │   ├── ponto/         # tela inicial, comprovante, recusa, permissão
│       │   ├── historico/
│       │   └── painel/
│       └── main.dart
├── web/                       # módulo Gestor/RH
├── docker-compose.yml
└── README.md
```

### docker-compose 💡
```yaml
services:
  db:
    image: mysql:8
    environment:
      MYSQL_DATABASE: ponto_geo
      MYSQL_USER: ponto
      MYSQL_PASSWORD: ${DB_PASSWORD}
      MYSQL_ROOT_PASSWORD: ${DB_ROOT_PASSWORD}
      TZ: America/Fortaleza
    ports: ["3306:3306"]
    volumes: [db_data:/var/lib/mysql]
  api:
    build: ./backend
    environment:
      DB_HOST: db
      DB_NAME: ponto_geo
      DB_USER: ponto
      DB_PASSWORD: ${DB_PASSWORD}
      JWT_SECRET: ${JWT_SECRET}
      JWT_EXPIRES_IN: 12h
      TZ: America/Fortaleza
    ports: ["3000:3000"]
    depends_on: [db]
volumes:
  db_data:
```

### Pacotes úteis 💡
- **Back-end:** `express`, `mysql2`, `jsonwebtoken`, `bcrypt`, `cors`, `helmet`, `dotenv`, `express-validator` (ou `zod`), `jest`, `supertest`.
- **Flutter:** `geolocator` (posição, precisão, checagem de permissão e GPS), `permission_handler`, `dio` ou `http`, `flutter_secure_storage` (token), `provider` ou `riverpod`, `intl`.

**Android:** declare `ACCESS_FINE_LOCATION` e `ACCESS_COARSE_LOCATION` no `AndroidManifest.xml`. **Não** peça `ACCESS_BACKGROUND_LOCATION`: o app só lê a localização em primeiro plano, na hora da batida (RNF005).

---

## 16. Segurança e privacidade — checklist
- [ ] Senha com `bcrypt` (nunca texto puro).
- [ ] JWT com expiração. Longa o bastante para não pedir login a cada batida, mas que expire.
- [ ] Token no app em `flutter_secure_storage`.
- [ ] Toda rota filtra por `empresa_id` do token. O funcionário só acessa os próprios dados.
- [ ] O app **não** envia horário; o servidor usa `NOW()`.
- [ ] Sem rotas de UPDATE/DELETE para `registro_ponto`.
- [ ] Localização só no clique de "Registrar ponto". Nada em segundo plano.
- [ ] HTTPS em produção.
- [ ] Risco conhecido e **aceito no MVP**: *mock location* (GPS falso). A mitigação real é a foto da V2. 💡 O `geolocator` informa `isMocked` no Android; dá para **guardar** essa flag no registro como evidência extra, sem bloquear, se a equipe aprovar.

---

## 17. Testes (base para o Plano de Teste de 27/11)

**Unitários (Jest):**
- Haversine com pontos conhecidos.
- Dentro do raio, fora do raio e exatamente na borda (`distancia == raio` → aceito).
- Funcionário com 2 locais: dentro de um só → aceito, e o local registrado é o mais próximo.
- Sugestão de próximo tipo em cada estado do dia.
- Cálculo de horas com intervalo, sem intervalo e com dia em andamento.
- Hora extra, falta e inconsistência.

**API (Postman/supertest):**
- Login de cada perfil em cada canal (incompatível → 403).
- Token expirado → 401.
- Funcionário tentando ver dados de outro → 403.
- Batida recusada grava `RECUSADO`.
- Excluir local com vínculo → bloqueado.
- E-mail ou matrícula duplicados → bloqueado.

**Sistema (com celular real):**
- Testar raios diferentes (ex.: 50 m, 100 m, 200 m) dentro de prédio e ao ar livre, para calibrar o raio padrão. É o maior risco técnico do projeto.
- Medir o tempo de resposta do registro (meta ≤ 3 s).
- Contar os toques até a batida (meta ≤ 2).

---

## 18. Riscos que afetam o código

| Risco | O que fazer no código |
|---|---|
| Pouca experiência com GPS no Flutter | Fazer a PoC com `geolocator` primeiro: permissão, leitura, precisão |
| Precisão ruim dentro de prédios | Raio configurável por local; guardar a precisão; testar valores |
| GPS falso (mock location) | Aceito no MVP; guardar a evidência; foto na V2 |
| Escopo crescer com trabalho remoto | Só múltiplos locais no MVP; a justificativa fica na V2 |
| Notebooks pessoais | Commits frequentes no GitHub |
| Hospedagem indefinida | Decidir logo onde rodar para a apresentação de 02/12 (pode ser local com o celular na mesma rede, ou um serviço gratuito) |

---

## 19. Dados de seed para demo 💡
- Empresa: "Empresa Demo", CNPJ fictício válido em formato.
- Gestor/RH: `rh@demo.com`.
- Locais:
  - "Sede" (SEDE), raio de 100 m, nas coordenadas de onde será a apresentação (ex.: campus da UFC Sobral). Confirmem as coordenadas no Google Maps.
  - "Casa – Fulano" (HOME_OFFICE), raio de 80 m.
- Funcionários:
  - Um vinculado só à Sede.
  - Um vinculado à Sede e à Casa, para demonstrar o home office.
  - Carga de 8 h, de segunda a sexta.
- Algumas batidas aceitas e recusadas em dias passados, para popular histórico, painel e jornadas.

---

## 20. Glossário rápido
- **Batida:** um registro de ponto (entrada, início ou fim do intervalo, saída).
- **Local autorizado:** endereço, coordenada e raio onde o funcionário pode bater o ponto.
- **Raio de tolerância:** distância máxima, a partir do local, para aceitar a batida.
- **Geofencing:** perímetro virtual em volta de uma coordenada.
- **Haversine:** fórmula de distância entre duas coordenadas.
- **Mock location:** GPS falso.
- **Exclusão lógica:** desativar (`ativo = false`) sem apagar do banco.
- **MVP:** versão mínima utilizável, que é a entregue em 04/12.

---

## 21. Prompt inicial sugerido para uma IA de código

```
Você vai me ajudar a construir o "Sistema de Ponto por Geolocalização" descrito no arquivo CONTEXT.md
deste repositório. Respeite estritamente:
- Stack: Flutter (app Android do Funcionário), Node.js + Express (API REST), MySQL, JWT, Docker Compose.
- A validação de localização (Haversine contra os locais vinculados ao funcionário) acontece SÓ no back-end.
- O horário do registro é sempre o do servidor. Registros de ponto nunca são editados nem apagados.
- Batidas recusadas também são gravadas (situacao = RECUSADO).
- Escopo = MVP da seção 4.1. Não implemente nada da Versão 2.
Comece pelo back-end: docker-compose, migrations da seção 11, seed da seção 19,
módulo auth e módulo ponto (POST /api/ponto) com testes Jest da validação.
```
